// ─── A KIT SHEET TAKES THE FOCUS, KEEPS IT, AND GIVES IT BACK ───────────────
// Seen live 11/28/2026 on 006820cb by the live-check session (keyboard at
// 1440): opening More left focus on ⋯, 9 of 12 Tab presses landed on the page
// behind the sheet, and Done sent focus to the page body. Add names did the
// same. Every kit sheet is now one Sheet (src/guestsKit/Sheet.jsx): a modal
// dialog that takes the focus when it opens, keeps Tab inside, and returns the
// focus to what opened it. Measured, not looked at. Made-up names only.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

const EV = {
  id: 'gk-focus', name: 'Thanksgiving at ours', type: 'Thanksgiving', createdAt: '2026-11-20',
  date: dateIn(20), guestMode: 'list', guestEstimate: 14, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(10),
  vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com' }],
};

const boot = async (page) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1&guests=kit');
  await settled(page);
  await openSectionByName(page, 'Guests', { settle: 700 });
  const kit = page.locator('[data-guests-kit]');
  await expect(kit).toBeVisible();
  return kit;
};
const inSheet = (page) => page.evaluate(() => { const s = document.querySelector('.gk-sheet'); return !!s && s.contains(document.activeElement); });

for (const [name, open] of [
  ['More', (kit) => kit.getByRole('button', { name: 'More' })],
  ['Add names', (kit) => kit.locator('[data-add-names], button[aria-label="Add names"]').first()],
]) {
  test(`${name}: a modal sheet that takes the focus, keeps Tab inside, and gives it back`, async ({ page }) => {
    const kit = await boot(page);
    const opener = open(kit);
    await opener.focus();
    await page.keyboard.press('Enter');
    const sheet = page.locator('.gk-sheet[role="dialog"]');
    await expect(sheet).toBeVisible();
    await expect(sheet).toHaveAttribute('aria-modal', 'true');
    expect(await inSheet(page)).toBe(true);
    let outside = 0;
    for (let i = 0; i < 12; i++) { await page.keyboard.press(i % 3 === 2 ? 'Shift+Tab' : 'Tab'); if (!(await inSheet(page))) outside++; }
    expect(outside).toBe(0);
    // From a field she has typed in, the first Escape leaves the field and keeps
    // the sheet (her words stay); from an empty one it closes, below.
    const field = sheet.locator('input:not([type="file"]):not([type="checkbox"]), textarea').first();
    if (await field.count()) {
      await field.focus();
      await page.keyboard.type('Jo');
      await page.keyboard.press('Escape');
      await expect(sheet).toBeVisible();
      expect(await field.evaluate((f) => f === document.activeElement)).toBe(false);
      expect(await inSheet(page)).toBe(true);
      await field.fill('');
    }
    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);
    await expect(kit).toBeVisible();
    expect(await opener.evaluate((b) => b === document.activeElement)).toBe(true);
  });
}

test('Add names opens in its empty box, and one Escape closes it', async ({ page }) => {
  const kit = await boot(page);
  const opener = kit.locator('button[aria-label="Add names"]').first();
  await opener.focus();
  await page.keyboard.press('Enter');
  const sheet = page.locator('.gk-sheet[role="dialog"]');
  await expect(sheet).toBeVisible();
  await sheet.locator('#addname').focus();
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  expect(await opener.evaluate((b) => b === document.activeElement)).toBe(true);
});
