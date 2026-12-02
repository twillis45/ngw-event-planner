// ─── THE DEMO BAR CLEARS THE PHONE'S TABS (flip triage, #417, 12/2/2026) ─────
// The demo tools (?demo=1) open on a tab's first arrival, fixed at the bottom
// left. The owner's 11/16/2026 ruling was that the bar never hides real buttons;
// on the old shell the phone's door was the ☰ at the top, so nothing it needed
// sat under the bar. The new shell (the default since 12/1/2026) puts its four
// tabs at the bottom, and the open bar sat on "Your plan": a tap there landed on
// the bar's Remove. Measured as a tap would land: the middle of every tab hits
// that tab, with the bar open.
import { test, expect, settled } from './fixtures.mjs';

test('with the demo bar open, every tab on the phone takes its own tap', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    localStorage.setItem('ngw-hostv2-last-event', 'test-day-before-vendors');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  });
  await page.goto('?elegant=1&demo=1');
  await settled(page);
  await expect(page.locator('[data-demo-bar="open"]')).toBeVisible();
  const tabs = page.locator('[data-shell-tabs] button');
  expect(await tabs.count(), 'premise: the phone has its tabs').toBeGreaterThan(1);
  const hits = await tabs.evaluateAll((els) => els.map((el) => {
    const r = el.getBoundingClientRect();
    const at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return { tab: (el.innerText || '').trim(), hit: !!at && el.contains(at) };
  }));
  expect(hits.filter((h) => !h.hit).map((h) => h.tab), 'tabs under the demo bar').toEqual([]);
  // And the walk a host takes works with the bar open.
  await tabs.filter({ hasText: 'Your plan' }).first().click({ timeout: 5000 });
  await expect(page.locator('[data-your-plan]')).toBeVisible();
});
