// ─── A DOCKED PART PAGE HAS ONE ACTION, AND ESCAPE GOES INWARD (live check of
// #393 on a0956a4e, 12/1/2026) ───────────────────────────────────────────────
// Behind ?parts=new, from 1440 a part page can dock a card beside it (People
// you're hiring, Calls to make, Your checklist).
//   1. One action per screen: on the sample's Your checklist, "Check it off"
//      showed twice at once, in the page's top bar and in the docked step card.
//      While a step card is docked, the card owns the step's action and the
//      page does not repeat it. A label counts only where it can be seen
//      (hit-tested), so nothing covered by the page is counted.
//   2. Escape closes the innermost thing first: the docked card, then the page
//      on a second Escape. One Escape used to close both and go back a history
//      step. At 390 (nothing docks) one Escape still closes the page.
// The sample plan is made-up (eventPool test-day-before-vendors).
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const DOCKED = [['vendors', PART_NAME.vendors], ['calls', 'Calls to make'], ['checklist', 'Your checklist']];
const boot = async (page, w, h) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-last-event', 'test-day-before-vendors');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  });
  await page.goto('?elegant=1&parts=new');
  await settled(page);
};
// Every button or link label the host can actually see (its center is on top).
const seenLabels = (page) => page.evaluate(() => {
  const seen = (el) => {
    const b = el.getBoundingClientRect();
    if (!(b.width > 0 && b.height > 0) || getComputedStyle(el).visibility === 'hidden') return false;
    if (b.bottom < 0 || b.top > innerHeight || b.right < 0 || b.left > innerWidth) return false;
    const hit = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, b.left + b.width / 2)), Math.min(innerHeight - 1, Math.max(0, b.top + b.height / 2)));
    return !!hit && (el === hit || el.contains(hit));
  };
  return [...document.querySelectorAll('button, a')].filter(seen).map((b) => b.textContent.trim()).filter(Boolean);
});
const docked = async (page, part, door) => {
  await openSectionByName(page, door, { settle: 1200 });
  await expect(page.locator(`[data-parts-kit="${part}"][data-beside]`)).toBeVisible();
  await expect(page.locator('.sheet[role="dialog"]')).toBeVisible();
};

for (const [w, h] of [[1440, 900], [1920, 1080]]) {
  test(`${w}: Your checklist with a step docked shows "Check it off" once`, async ({ page }) => {
    await boot(page, w, h);
    await docked(page, 'checklist', 'Your checklist');
    await page.waitForTimeout(400);
    const labels = await seenLabels(page);
    expect(labels.filter((t) => t === 'Check it off')).toHaveLength(1);
  });

  test(`${w}: no docked part page shows its action twice`, async ({ page }) => {
    await boot(page, w, h);
    for (const [part, door] of DOCKED) {
      await docked(page, part, door);
      await page.waitForTimeout(400);
      const act = page.locator(`[data-parts-kit="${part}"] [data-part-action]`);
      if (await act.count() && await act.isVisible()) {
        const label = (await act.textContent()).trim();
        const labels = await seenLabels(page);
        expect(labels.filter((t) => t === label), `${part}: "${label}"`).toHaveLength(1);
      }
      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');
      await expect(page.locator('[data-parts-kit]')).toHaveCount(0);
    }
  });
}

test('1440: Escape closes the docked card first, then the page', async ({ page }) => {
  await boot(page, 1440, 900);
  for (const [part, door] of DOCKED) {
    await docked(page, part, door);
    const depth = await page.evaluate(() => history.length);
    await page.evaluate(() => { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); });
    await page.keyboard.press('Escape');
    // The card is gone and the page is still here, on its own, and stays so.
    await expect(page.locator('.sheet[role="dialog"]')).toHaveCount(0);
    await expect(page.locator(`[data-parts-kit="${part}"]`)).toBeVisible();
    await expect(page.locator(`[data-parts-kit="${part}"]`)).not.toHaveAttribute('data-beside', '');
    await page.waitForTimeout(600);
    await expect(page.locator('.sheet[role="dialog"]'), `${part}: the lead card does not come back by itself`).toHaveCount(0);
    expect(await page.evaluate(() => history.length)).toBe(depth);
    // A second Escape closes the page.
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-parts-kit]')).toHaveCount(0);
  }
});

test('1440: a row tapped after closing the lead docks its card again', async ({ page }) => {
  await boot(page, 1440, 900);
  await docked(page, 'vendors', PART_NAME.vendors);
  await page.keyboard.press('Escape');
  await expect(page.locator('.sheet[role="dialog"]')).toHaveCount(0);
  await page.locator('[data-parts-kit="vendors"] [data-part-rows="vendors"] [data-row]').first().click();
  await expect(page.locator('[data-parts-kit="vendors"][data-beside]')).toBeVisible();
  await expect(page.locator('.sheet[role="dialog"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.sheet[role="dialog"]')).toHaveCount(0);
  await expect(page.locator('[data-parts-kit="vendors"]')).toBeVisible();
});

test('390: nothing docks, and one Escape still closes the page', async ({ page }) => {
  await boot(page, 390, 844);
  await openSectionByName(page, 'Your checklist', { settle: 900 });
  await expect(page.locator('[data-parts-kit="checklist"]')).toBeVisible();
  await expect(page.locator('.sheet[role="dialog"]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-parts-kit]')).toHaveCount(0);
});
