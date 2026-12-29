// The faults the 12/29/2026 browser check found, measured where the host reads them: a refusal is on top of everything
// (not on the page behind a sheet's cover), and Who sits where states a size on a wide screen before anyone is named.
import { test, expect, openSectionByName } from './fixtures.mjs';
import { bootSpace, openGear, PLAN } from './spaceSheetFixture.mjs';

const VPS = [{ width: 390, height: 844 }, { width: 1440, height: 900 }];
// true when the middle of the line, and both its ends, belong to the line itself: nothing is painted over it
const uncovered = (loc) => loc.evaluate((el) => {
  el.scrollIntoView({ block: 'nearest' });
  const r = el.getBoundingClientRect();
  return r.width > 0 && [r.left + 4, r.left + r.width / 2, r.right - 4].every((x) => { const hit = document.elementFromPoint(x, r.top + r.height / 2); return hit === el || el.contains(hit); });
});

for (const vp of VPS) for (const theme of ['light', 'dark']) {
  test(`empty "Add it" answers in the sheet, uncovered · ${vp.width} ${theme}`, async ({ page }) => {
    await bootSpace(page, { vp, theme });
    await openGear(page);
    await page.locator('[data-borrowed-add]').click();
    await page.locator('[data-borrowed-add-save]').click();
    const why = page.locator('[data-borrowed-form] [data-add-why]');
    await expect(why).toHaveText('What was borrowed? Add it first.');
    await page.waitForTimeout(500);
    expect(await uncovered(why)).toBe(true);
  });

  test(`a game already on the list answers beside the field, uncovered · ${vp.width} ${theme}`, async ({ page }) => {
    await bootSpace(page, { vp, theme, plan: PLAN({ id: 'e2e-gn', type: 'Game Night', name: 'Game night', gameLineup: [{ id: 'gm1', name: 'Codenames' }] }) });
    const gear = await openGear(page);
    await gear.locator('[data-gear]', { hasText: /game library/i }).first().click();
    const box = page.getByLabel('Add a game you have');
    await box.fill('codenames');
    await box.press('Enter');
    const why = page.locator('[data-add-why]');
    await expect(why).toHaveText('That one’s already on your games.');
    await page.waitForTimeout(500);
    expect(await uncovered(why)).toBe(true);
  });

  test(`Who sits where states a size before anyone is named · ${vp.width} ${theme}`, async ({ page }) => {
    await bootSpace(page, { vp, theme });
    await openSectionByName(page, 'Seats');
    await expect(page.locator('[data-seat-result]').first()).toHaveText('25 guests · tables of 8 · 4 tables · our estimate');
    await expect(page.locator('[data-seat-result]').first()).toBeVisible();
  });
}
