// The BEFORE/AFTER crops for the lit key (owner 12/16/2026). Skipped unless KN_SHOTS=<dir> (then it writes <dir>/<KN_TAG>-<name>.png).
// Run once against the old build (KN_TAG=before) and once against the new (KN_TAG=after). Made-up plan only.
import { test, settled } from './fixtures.mjs';
import { TRIP_SEEDS } from './tripWorkflowsSeeds.mjs';

const DIR = process.env.KN_SHOTS; const TAG = process.env.KN_TAG || 'after';
const EV = { ...TRIP_SEEDS['Team Retreat'], id: 'e2e-kn-retreat', vendors: [{ id: 'v1', name: 'Blue Ridge Catering', category: 'Caterer', status: 'Booked', cost: 2400, depositAmt: 600, depositPaid: true, email: 'hello@example.com' }] };
test.skip(!DIR, 'set KN_SHOTS to capture');
test.describe.configure({ mode: 'serial' });
for (const [name, w, h, sel] of [['hero-390', 390, 844, null], ['food-390', 390, 844, '[data-yp-section="food"]'], ['plan-1440', 1440, 900, '[data-yp-section="food"]']]) {
  test('crop ' + name, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.route('**/*', (r) => (r.request().method() !== 'GET' ? r.abort() : r.fallback()));
    await page.addInitScript((e) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, EV);
    await page.goto('?elegant=1&neu=1'); await settled(page);
    const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
    await page.waitForTimeout(500);
    if (sel) {
      await page.locator('[data-shell-place="plan"]:visible, [data-shell-tab="plan"]:visible').first().click(); await page.waitForTimeout(500);
      await page.locator('.board[data-shell-view="plan"] ' + sel).first().click(); await page.waitForTimeout(900);
      if (w === 390) { const dp = page.locator('[data-dp-key]:visible').first(); if (await dp.count()) { await dp.click(); await page.waitForTimeout(900); } }
    }
    await page.screenshot({ path: `${DIR}/${TAG}-${name}.png` });
  });
}
