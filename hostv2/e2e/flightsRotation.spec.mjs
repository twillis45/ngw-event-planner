// ─── THE iPAD TURNS (canvas FD8-FD11): 820x1180 <-> 1180x820 in the middle of a session ───
// Written FIRST and watched fail (12/13/2026). The boards assumed these all survive a turn; nothing in the built app checked it.
// Each scenario marks the live DOM nodes (a property no re-render can restore), turns the screen with setViewportSize, and asserts the SAME nodes
// are still there (no remount) with the same state: the focused fare, the ticked drafts, the traveler pick, the sort tab, an open popover and
// where focus was in it, a typed total, and where the list was scrolled. The Keep bar and the commit action must stay reachable at 820px high.
import { test, expect } from '@playwright/test';
import { boot, pasteDrafts, rows, saved, geometry, KEPT4, REAL, NOCOUNT, TRIP, withOptions, IPAD_P, IPAD_L } from './flightsBuildKit.mjs';

const toBottom = (page) => page.evaluate(() => { let e = document.querySelector('[data-neu-flights]'); while (e) { const cs = getComputedStyle(e); if (/(auto|scroll)/.test(cs.overflowY) && e.scrollHeight > e.clientHeight) e.scrollTop = e.scrollHeight; e = e.parentElement; } window.scrollTo(0, document.documentElement.scrollHeight); });
test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
test.use({ timezoneId: 'America/New_York', locale: 'en-US', hasTouch: true });

const turn = async (page, v) => { await page.setViewportSize({ width: v.w, height: v.h }); await page.waitForTimeout(450); };
const mark = (page, sel) => page.evaluate((s) => document.querySelectorAll(s).forEach((e, i) => { e.__mark = s + '#' + i; }), sel);
// every node now on the page carries the mark put on it BEFORE the turn (a remounted node is new, so it has none); sorting reorders rows, so the index is not compared
const marksKept = (page, sel) => page.evaluate((s) => { const all = [...document.querySelectorAll(s)]; return all.length > 0 && all.every((e) => typeof e.__mark === 'string' && e.__mark.startsWith(s + '#')); }, sel);
// is this control the one on top at its own center, inside the screen? (a covered or clipped commit action is not reachable)
const reachable = async (page, loc) => { await loc.scrollIntoViewIfNeeded(); return loc.evaluate((el) => { const r = el.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && !!top && (top === el || el.contains(top)); }); };
// who is ticked, by the row's own text (the order changes with the sort tab, so an index would name a different fare)
const checkedIds = (fl) => rows(fl).evaluateAll((els) => els.filter((li) => li.querySelector('input[type="checkbox"]').checked).map((li) => li.innerText.replace(/\s+/g, ' ').slice(0, 60)).sort());
const inView = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });

test('drafts keep their ticks, sort tab, open popover with focus in it, and scroll position through a turn, with no remount', async ({ page }) => {
  const fl = await boot(page, { ...IPAD_L }); await pasteDrafts(page, fl);
  await mark(page, '[data-neu-flights]'); await mark(page, '[data-paste-draft]'); await mark(page, '[data-filters-toggle]'); await mark(page, '[data-draft-sort] [data-sort]');
  const boxes = rows(fl).locator('input[type="checkbox"]'); await boxes.nth(1).check(); await boxes.nth(3).check(); await boxes.nth(8).check();
  await fl.locator('[data-draft-sort] [data-sort="fastest"]').click();
  // scroll so the eighth row is at the top, remember who it is
  const tickedAtStart = await checkedIds(fl); expect(tickedAtStart).toHaveLength(3);
  const anchor = rows(fl).nth(7); const anchorText = (await anchor.innerText()).slice(0, 40);
  await anchor.evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await page.waitForTimeout(150);
  for (const v of [IPAD_P, IPAD_L, IPAD_P]) {
    await turn(page, v);
    expect(await marksKept(page, '[data-neu-flights]') && await marksKept(page, '[data-paste-draft]') && await marksKept(page, '[data-filters-toggle]'), 'no node was remounted turning to ' + v.w + 'x' + v.h).toBe(true);
    expect(await checkedIds(fl), 'ticked drafts at ' + v.w).toEqual(tickedAtStart);
    await expect(fl.locator('[data-draft-sort] [data-sort="fastest"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(fl.locator('[data-keep-bar]')).toContainText('3 checked');
    expect(await inView(rows(fl).nth(7)), 'the row that was at the top (' + anchorText + ') is still on screen at ' + v.w).toBe(true);
  }
  // open the popover, put focus on a control inside it, turn, and it is still open with focus on the same control
  await fl.locator('[data-filters-toggle]').click(); const pop = fl.locator('[data-filters-panel]'); await expect(pop).toBeVisible();
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
  const focusId = () => page.evaluate(() => { const a = document.activeElement; return a ? (a.getAttribute('aria-label') || a.textContent || a.tagName).trim().slice(0, 40) : ''; });
  const was = await focusId(); expect(was.length).toBeGreaterThan(0);
  for (const v of [IPAD_L, IPAD_P]) {
    await turn(page, v);
    await expect(pop, 'popover still open at ' + v.w).toBeVisible(); expect(await focusId(), 'focus stays on the same control at ' + v.w).toBe(was);
    expect(await page.evaluate(() => document.querySelector('[data-filters-panel]').contains(document.activeElement))).toBe(true);
    // it is re-anchored to the pill and fully on screen (Done reachable)
    const pg = await geometry(pop); const pl = await geometry(fl.locator('[data-filters-toggle]'));
    expect(Math.abs(pg.x - pl.x), 're-anchored at the pill').toBeLessThan(40); expect(pg.y + pg.h, 'inside the screen at ' + v.h + ' high').toBeLessThanOrEqual(v.h); expect(pg.y).toBeGreaterThanOrEqual(0);
    expect(await reachable(page, pop.getByRole('button', { name: 'Done' })), 'Done reachable at ' + v.h + ' high').toBe(true);
  }
  await page.keyboard.press('Escape'); await expect(pop).toBeHidden();
  expect(await page.evaluate(() => document.activeElement === document.querySelector('[data-filters-toggle]'))).toBe(true);
});

test('the Keep bar stays reachable and clear of the last row at 820px high and at 1180px high', async ({ page }) => {
  const fl = await boot(page, { ...IPAD_L }); await pasteDrafts(page, fl);
  await rows(fl).locator('input[type="checkbox"]').nth(0).check();
  for (const v of [IPAD_L, IPAD_P, IPAD_L]) {
    await turn(page, v);
    const keep = fl.locator('[data-keep-bar]').getByRole('button', { name: 'Keep 1 fare' });
    expect(await reachable(page, keep), 'Keep 1 fare reachable at ' + v.w + 'x' + v.h).toBe(true);
    await toBottom(page); await page.waitForTimeout(150);
    const last = await geometry(rows(fl).last()); const bar = await geometry(fl.locator('[data-keep-bar]'));
    expect(last.y + last.h, 'the last row is not hidden under the bar at ' + v.w).toBeLessThanOrEqual(bar.y + 1);
    expect(bar.y + bar.h, 'the bar sits inside the screen').toBeLessThanOrEqual(v.h + 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  }
  // nothing is sized to the screen's height: no element of the cockpit is exactly the viewport tall with its overflow hidden
  expect(await fl.evaluate((root) => [...root.querySelectorAll('*')].filter((e) => { const cs = getComputedStyle(e); return Math.round(e.getBoundingClientRect().height) === innerHeight && /hidden|clip/.test(cs.overflowY); }).length)).toBe(0);
});

test('the traveler pick survives a turn (no remount) and the blocked rows stay unblocked', async ({ page }) => {
  const fl = await boot(page, { ...IPAD_P }); await pasteDrafts(page, fl, NOCOUNT);
  await mark(page, '[data-neu-flights]'); await mark(page, '[data-paste-draft]');
  await fl.locator('[data-paste-travelers] [data-travelers="2"]').tap();
  const price = rows(fl).first().locator('[data-row-price]'); await expect(price).toContainText('listed $556 for 2 travelers');
  await rows(fl).first().locator('input[type="checkbox"]').check();
  for (const v of [IPAD_L, IPAD_P]) {
    await turn(page, v);
    expect(await marksKept(page, '[data-paste-draft]') && await marksKept(page, '[data-neu-flights]')).toBe(true);
    await expect(price).toContainText('listed $556 for 2 travelers'); await expect(rows(fl).first().locator('input[type="checkbox"]')).toBeChecked();
    await expect(fl.locator('[data-keep-bar]')).toContainText('1 checked'); await expect(fl.locator('[data-keep-bar]')).not.toContainText('blocked');
  }
});

test('compare keeps the focused fare, the sort tab and the panel through a turn; the commit action is reachable; the bottom sheet never covers the last row', async ({ page }) => {
  const fl = await boot(page, { ...IPAD_P, trip: withOptions(KEPT4) });
  const fare = fl.locator('[data-fare-row]');
  await mark(page, '[data-neu-flights]'); await mark(page, '[data-fare-row]'); await mark(page, '[data-flights-panel]');
  await fl.locator('[data-compare-sort-key="fastest"]').tap();
  await fare.nth(2).locator('.neu-fl-air').tap();
  const air = (await fare.nth(2).locator('.neu-fl-air').innerText()).trim();
  for (const v of [IPAD_L, IPAD_P, IPAD_L]) {
    await turn(page, v);
    expect(await marksKept(page, '[data-neu-flights]') && await marksKept(page, '[data-fare-row]') && await marksKept(page, '[data-flights-panel]'), 'no remount at ' + v.w).toBe(true);
    await expect(fl.locator('[data-compare-sort-key="fastest"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(fare.nth(2)).toHaveAttribute('data-focused', ''); await expect(fl.locator('[data-flights-panel] [data-panel-airline]')).toHaveText(air);
    expect(await reachable(page, fare.nth(2).locator('[data-row-action]')), 'the focused fare\'s commit action reachable at ' + v.h + ' high').toBe(true);
    await expect(fl.locator('[data-flights-panel]')).toBeVisible();
    await toBottom(page); await page.waitForTimeout(150);
    expect(await reachable(page, fare.last().locator('[data-row-action]')), 'the last row is not under the panel at ' + v.w).toBe(true);
  }
});

test('a typed total, the airline picked for it, and focus in the field survive a turn', async ({ page }) => {
  const fl = await boot(page, { ...IPAD_P, trip: withOptions(KEPT4) });
  await fl.getByRole('button', { name: 'Type another total' }).click(); await expect(fl).toHaveAttribute('data-flights-stage', 'link');
  await mark(page, '[data-neu-flights]'); await mark(page, '[data-flight-options] input');
  await fl.getByLabel('Airline for this fare').selectOption('Frontier');
  const field = fl.getByLabel('Total for this fare'); await field.tap(); await page.keyboard.type('650');
  for (const v of [IPAD_L, IPAD_P]) {
    await turn(page, v);
    expect(await marksKept(page, '[data-neu-flights]') && await marksKept(page, '[data-flight-options] input')).toBe(true);
    await expect(field).toHaveValue('650'); await expect(fl.getByLabel('Airline for this fare')).toHaveValue('Frontier');
    expect(await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('aria-label')), 'focus stays in the field').toBe('Total for this fare');
    expect(await reachable(page, fl.getByRole('button', { name: 'Add to my fares' }))).toBe(true);
  }
  await fl.getByRole('button', { name: 'Add to my fares' }).click();
  expect((await saved(page)).flights.options.at(-1)).toMatchObject({ airline: 'Frontier', total: 650 });
});
