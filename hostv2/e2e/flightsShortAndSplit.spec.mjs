// ─── SHORT SCREENS, A SPLIT VIEW, AND A FOCUS BUG (independent iPad score, coordinator 12/13/2026, items 4 and 5) ───
// Written FIRST and watched fail on the build as it was. 4: at 1180x640 and 820x640 the Filters popover's Done stays on screen (the popover scrolls inside itself) and
// "Type another total" / "See the other N pasted options" can be reached, not cut off; at a 507px split-view width the traveler chip 6 can be brought fully on screen and the page
// does not scroll sideways. 5: a filter chip keeps focus after it is pressed (the Chip component used to be declared inside the render and remounted on every press).
import { test, expect } from '@playwright/test';
import { boot, pasteDrafts, rows, withOptions, KEPT4, NOCOUNT, REAL } from './flightsBuildKit.mjs';

const toBottom = (page) => page.evaluate(() => { let e = document.querySelector('[data-neu-flights]'); while (e) { const cs = getComputedStyle(e); if (/(auto|scroll)/.test(cs.overflowY) && e.scrollHeight > e.clientHeight) e.scrollTop = e.scrollHeight; e = e.parentElement; } window.scrollTo(0, document.documentElement.scrollHeight); });
test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
test.use({ timezoneId: 'America/New_York', locale: 'en-US' });
const onScreen = (loc) => loc.evaluate((el) => { el.scrollIntoView({ block: 'nearest' }); const r = el.getBoundingClientRect(); const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && !!t && (t === el || el.contains(t)); });

for (const v of [{ w: 1180, h: 640 }, { w: 820, h: 640 }]) {
  test(`${v.w}x${v.h}: the popover's Done stays on screen and the popover scrolls inside itself`, async ({ page }) => {
    const fl = await boot(page, v); await pasteDrafts(page, fl);
    await fl.locator('[data-filters-toggle]').click(); const pop = fl.locator('[data-filters-panel]'); await expect(pop).toBeVisible();
    const g = await pop.evaluate((el) => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, h: r.height }; });
    expect(g.bottom, 'popover bottom inside the screen').toBeLessThanOrEqual(v.h); expect(g.top).toBeGreaterThanOrEqual(0);
    expect(await onScreen(pop.getByRole('button', { name: 'Done' })), 'Done on screen and not covered').toBe(true);
    // Clear filters is disabled while no filter is on (a disabled control is not hit-testable), so its box is what is checked
    const cl = await pop.locator('[data-filters-clear-all]').boundingBox(); expect(cl.y >= 0 && cl.y + cl.height <= v.h && cl.x >= 0 && cl.x + cl.width <= v.w, 'Clear filters inside the screen').toBe(true);
  });
  test(`${v.w}x${v.h}: Type another total and See the other N pasted options are reachable, not covered by the panel or bar`, async ({ page }) => {
    const fl = await boot(page, v); await pasteDrafts(page, fl);
    await rows(fl).locator('input[type="checkbox"]').first().check(); await fl.locator('[data-keep-bar]').getByRole('button', { name: 'Keep 1 fare' }).click();
    await fl.locator('[data-see-kept]').click(); await expect(fl).toHaveAttribute('data-flights-stage', 'compare');
    for (const name of ['Type another total', 'See the other 9 pasted options']) { await toBottom(page); expect(await onScreen(fl.getByRole('button', { name })), name).toBe(true); }
  });
}

test('507px split view: every traveler chip is inside the screen on first paint, with no scrolling', async ({ page }) => {
  const fl = await boot(page, { w: 507, h: 1024 }); await pasteDrafts(page, fl, NOCOUNT);
  const out = await fl.locator('[data-paste-travelers] [data-travelers]').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { n: e.getAttribute('data-travelers'), left: r.left, right: r.right }; }).filter((r) => r.left < -0.5 || r.right > innerWidth + 0.5));
  expect(out, 'chips past the edge of a 507px screen on first paint').toEqual([]);
});

test('507px split view: the traveler chip 6 comes fully on screen, the page does not scroll sideways', async ({ page }) => {
  const fl = await boot(page, { w: 507, h: 900 }); await pasteDrafts(page, fl, NOCOUNT);
  const six = fl.locator('[data-travelers="6"]'); expect(await onScreen(six), 'chip 6 reachable').toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

for (const [tag, v] of [['phone 390', { w: 390, h: 844 }], ['desktop 1440', { w: 1440, h: 900 }]]) {
  test(`${tag}: a filter chip keeps focus (same node) after it is pressed`, async ({ page }) => {
    const fl = await boot(page, v); await pasteDrafts(page, fl, REAL);
    await fl.locator('[data-filters-toggle]').click();
    const chip = fl.locator('[data-filters-panel] [data-filter-nolong]'); await chip.scrollIntoViewIfNeeded(); await chip.focus();
    await chip.evaluate((el) => { el.__mark = 'chip'; });
    await page.keyboard.press('Enter');
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => document.activeElement && document.activeElement.__mark), 'focus is still on the very same chip after Enter').toBe('chip');
    await page.keyboard.press('Space'); await expect(chip).toHaveAttribute('aria-pressed', 'false');
    expect(await page.evaluate(() => document.activeElement && document.activeElement.__mark)).toBe('chip');
  });
}
