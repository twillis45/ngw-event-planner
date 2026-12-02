// ─── ESCAPE CLOSES WHAT IT OPENED, AND NOTHING AFTER IT (12/1/2026) ──────────
// Two older bugs found while #404 was under load:
//  1. Escape closes a sheet, and its overlay Back (history.back(), which lands a
//     moment later) closed the Search that ⌘K had opened in between. A host who
//     presses Esc then ⌘K saw Search flash and vanish.
//  2. Ask opens with its question field focused, and Escape in a text field
//     belongs to that field, so Escape never closed Ask. Its field has nothing
//     to cancel: Escape closes the sheet there.
// Made-up plan; no real names.
import { test, expect, settled, dateIn } from './fixtures.mjs';

const PLAN = { id: 'cust-esc1', name: 'Book club dinner', type: 'Dinner Party', date: dateIn(4), venueKind: 'home', venue: 'Home',
  guestEstimate: 8, guests: [], budget: [], vendors: [], timeline: [], createdAt: '2026-11-01' };

const boot = async (page, { w = 390, h = 844, shell = false } = {}) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((plan) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([plan])); localStorage.setItem('ngw-hostv2-last-event', plan.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1' + (shell ? '&shell=new' : ''));
  await settled(page);
};
const openPlans = async (page) => {
  const side = page.locator('[data-shell-plan]');
  if (await side.count() && await side.first().isVisible()) await side.first().click();
  else await page.locator('[data-tt-title]').first().click();
  await expect(page.locator('#sheet-title')).toHaveText('Your plans', { timeout: 8000 });
};
// Esc then ⌘K in one breath: both keys land before the Back that Esc started.
const escThenSearch = (page) => page.evaluate(async () => {
  const key = (k, ctrl) => (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', { key: k, ctrlKey: !!ctrl, bubbles: true, cancelable: true }));
  key('Escape');
  await new Promise((r) => requestAnimationFrame(() => r()));
  key('k', true);
});

for (const shell of [false, true]) {
  const tag = shell ? '?shell=new' : 'default shell';
  for (const [w, h] of [[390, 844], [1194, 834]]) {
    test(`Esc then ⌘K: Search stays open (${tag}, ${w})`, async ({ page }) => {
      await boot(page, { w, h, shell });
      await openPlans(page);
      await escThenSearch(page);
      const pal = page.locator('.palette');
      await expect(page.locator('.sheet')).toHaveCount(0);
      await expect(pal).toBeVisible();
      // Long enough for the Back that Esc started to land.
      await page.waitForTimeout(600);
      await expect(pal).toBeVisible();
      await expect(pal.locator('.palette-input')).toBeFocused();
      // And it still closes as it should, leaving no stray entry behind.
      await page.keyboard.press('Escape');
      await expect(pal).toHaveCount(0);
      await page.waitForFunction(() => !(window.history.state && window.history.state.ngwOverlay));
    });

    test(`Esc closes Ask while its question field has focus (${tag}, ${w})`, async ({ page }) => {
      await boot(page, { w, h, shell });
      await page.keyboard.press('Control+k');
      const pal = page.locator('.palette');
      await expect(pal.locator('.palette-input')).toBeFocused();
      await page.keyboard.type('ask');
      await page.keyboard.press('Enter');
      await expect(page.locator('#sheet-title')).toHaveText('Ask No Guesswork', { timeout: 8000 });
      const field = page.locator('.sheet input.field').first();
      await expect(field).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(page.locator('.sheet')).toHaveCount(0);
      // With words typed too: the question is one line, Esc still closes.
      await page.waitForFunction(() => !(window.history.state && window.history.state.ngwOverlay));
      await page.keyboard.press('Control+k');
      await expect(pal.locator('.palette-input')).toBeFocused();
      await page.keyboard.type('ask');
      await page.keyboard.press('Enter');
      await expect(field).toBeFocused();
      await page.keyboard.type('will $500 cover it');
      await page.keyboard.press('Escape');
      await expect(page.locator('.sheet')).toHaveCount(0);
    });
  }
}
