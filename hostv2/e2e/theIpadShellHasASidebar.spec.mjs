// ─── THE IPAD SHELL, LANDSCAPE: A SIDEBAR AND THREE PANES (owner, 11/29/2026) ──
// Shell S2 (UX_12 "hostv2's shell and home"; UX_13 §1–§2, which wins on
// tablets). Behind ?shell=new. At 1024 and up the sidebar replaces the tab bar:
// the plan's name, search, the four places (Next step, Your plan, The Day,
// After), then the plan's parts with their one-glance state. Next step WAS three
// panes; the owner ruled it out on 12/1/2026 ("The three columns looks bizarre",
// option B approved): under 1280 Next step is the sidebar and the question, with
// what comes next under it; from 1280 a panel beside it
// (nextStepIsTheQuestionAndAPanel). The pane's action sits at the right of its top bar.
// Approved renders: https://claude.ai/artifact/2txZ675EydzRP4v2jFH7Ey.
// The last test is the negative control: without the switch the rail is today's.
// Made-up plan; no real names, addresses or numbers.
import { test, expect, settled, dateIn } from './fixtures.mjs';

const EV = {
  id: 'cust-ipad-l', name: 'Thanksgiving at ours', type: 'Thanksgiving', createdAt: '2026-11-20', date: dateIn(18),
  startTime: '15:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 14, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only',
  rsvpDeadline: dateIn(8), totalBudget: 900, vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Ada Pine', rsvp: 'Yes', email: 'ada@example.com' }, { id: 'g1', name: 'Bo Reed', phone: '555-0101' }],
};

const boot = async (page, { w = 1194, h = 834, q = '?elegant=1&shell=new', ev = EV } = {}) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto(q);
  await settled(page);
};
const side = (page) => page.locator('[data-shell-side]');
const place = (page, id) => side(page).locator(`[data-shell-place="${id}"]`);
const box = (l) => l.boundingBox();

test('the sidebar replaces the tab bar: the four places, and none of them is an action', async ({ page }) => {
  await boot(page);
  await expect(side(page)).toBeVisible();
  await expect(side(page).locator('[data-shell-place]')).toHaveText(['Next step', 'Your plan', 'The Day', 'After']);
  // No tab bar, no docked bar, no Create among the places.
  await expect(page.locator('[data-shell-tabs]')).toHaveCount(0);
  await expect(page.locator('[data-tt-bar]')).toHaveCount(0);
  await expect(side(page).locator('[data-rail-stage]')).toHaveCount(0);
  await expect(place(page, 'next')).toHaveAttribute('aria-current', 'page');
  // UX_13 §1: sidebar 260.
  const sb = await box(side(page));
  expect(Math.round(sb.width)).toBe(260);
  // Only the selected place takes the tint.
  const bgs = await side(page).locator('[data-shell-place]').evaluateAll((bs) => bs.map((b) => getComputedStyle(b).backgroundColor));
  expect(new Set(bgs.slice(1)).size).toBe(1);
  expect(bgs[0]).not.toBe(bgs[1]);
  // Every place is a 44px target.
  for (const id of ['next', 'plan', 'day', 'after']) {
    const b = await box(place(page, id));
    expect(b.height, id).toBeGreaterThanOrEqual(44);
  }
});

test('Next step is the sidebar and the question, with what comes next under it', async ({ page }) => {
  await boot(page);
  // No list pane (owner, 12/1/2026); the detail runs from the sidebar to the window's edge.
  await expect(page.locator('[data-shell-pane="list"]')).toBeHidden();
  await expect(page.locator('[data-shell-panebar="list"]')).toBeHidden();
  const detail = page.locator('[data-shell-pane="detail"]');
  await expect(detail).toBeVisible();
  const sb = await box(side(page)); const db = await box(detail);
  expect(db.x).toBeGreaterThanOrEqual(sb.x + sb.width - 1);
  expect(Math.round(db.x + db.width)).toBeGreaterThanOrEqual(1194 - 1);
  const inside = (b, p) => b.x >= p.x - 1 && b.x + b.width <= p.x + p.width + 1;
  await expect(page.locator('.hero .ask')).toBeVisible();
  const ask = await box(page.locator('.hero .ask'));
  expect(inside(ask, db)).toBe(true);
  expect(inside(await box(page.locator('[data-shell-panebar="detail"]')), db)).toBe(true);
  // What comes after the question, in order, is under it in the same column.
  await expect(page.locator('.then-fold')).toBeVisible();
  const then = await box(page.locator('.then-fold'));
  expect(then.y).toBeGreaterThan(ask.y + ask.height);
  expect(inside(then, db)).toBe(true);
  // The question reads from the top of its pane, under the bar.
  expect(ask.y).toBeLessThan(400);
  // Your plan's board is not on Next step.
  await expect(page.locator('[data-who-confirmed]')).toBeHidden();
});

test('the pane\'s action sits at the right of its own top bar, and it is the one lit button', async ({ page }) => {
  await boot(page);
  const bar = page.locator('[data-shell-panebar="detail"]');
  const btn = bar.locator('[data-pick-go]');
  await expect(btn).toBeVisible();
  await expect(btn).toHaveText(/^Go with /);
  await expect(bar.locator('.cta')).toHaveCount(1);
  const b = await box(btn); const pb = await box(bar);
  // At the top of the pane, not pinned to the bottom.
  expect(b.y).toBeLessThan(120);
  // Its right edge is the bar's right edge, less the bar's padding.
  expect(pb.x + pb.width - (b.x + b.width)).toBeLessThanOrEqual(40);
  expect(b.height).toBeGreaterThanOrEqual(44);
  // It is lit, not the board's soft tier.
  const bg = await btn.evaluate((e) => getComputedStyle(e).backgroundImage);
  expect(bg).toMatch(/gradient/);
  // No other button on the page wears the lit tier.
  const lit = await page.locator('.cta:visible').evaluateAll((bs) => bs.filter((e) => /gradient/.test(getComputedStyle(e).backgroundImage)).length);
  expect(lit).toBe(1);
  // Deciding works from there: the decided line says so.
  await btn.click();
  await expect(page.getByText(/Undo/).first()).toBeVisible();
});

test('the sidebar holds the plan: its name opens your plans with + New plan, and search opens the palette', async ({ page }) => {
  await boot(page);
  const head = side(page).locator('[data-shell-plan]');
  await expect(head).toContainText('Thanksgiving at ours');
  await head.click();
  await expect(page.locator('[data-new-plan]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-new-plan]')).toHaveCount(0);
  const search = side(page).locator('[data-shell-search]');
  await expect(search).toContainText('⌘K');
  await search.click();
  await expect(page.locator('.palette input, [role="dialog"] input').first()).toBeFocused();
});

test('the sidebar lists the plan\'s parts with their state, and each opens its section', async ({ page }) => {
  await boot(page);
  const parts = side(page).locator('[data-side-section]');
  expect(await parts.count()).toBeGreaterThan(6);
  // The progress ledger's states, the same reader Your plan uses.
  await expect(side(page).locator('[data-yp-state]').first()).toBeVisible();
  // The ribbon's own count (owner, 12/6/2026), no longer a count of sections.
  await expect(side(page).locator('[data-side-prog]')).toHaveText(/^Your plan · (\d+ of \d+ handled|All \d+ handled)$/);
  await side(page).locator('[data-side-section="budget"]').click();
  await expect(side(page).locator('[data-side-section="budget"]')).toHaveAttribute('aria-current', 'page');
});

test('Your plan, The Day and After are places in the sidebar', async ({ page }) => {
  await boot(page);
  await place(page, 'plan').click();
  await expect(place(page, 'plan')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('[data-your-plan]')).toBeVisible();
  await expect(page.locator('[data-who-confirmed]')).toBeVisible();
  await expect(page.locator('.hero .ask')).toBeHidden();
  await place(page, 'day').click();
  await expect(place(page, 'day')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('[data-shell-pane="list"]')).toHaveCount(0);
  await place(page, 'after').click();
  await expect(place(page, 'after')).toHaveAttribute('aria-current', 'page');
  await place(page, 'next').click();
  await expect(page.locator('.hero .ask')).toBeVisible();
});

for (const [w, h] of [[1024, 768], [1180, 820], [1366, 1024]]) {
  test(`at ${w}x${h}: the sidebar, the question's pane, and no sideways scroll`, async ({ page }) => {
    await boot(page, { w, h });
    await expect(side(page)).toBeVisible();
    await expect(page.locator('[data-shell-pane="detail"]')).toBeVisible();
    await expect(page.locator('[data-shell-pane="list"]')).toBeHidden();
    await expect(page.locator('[data-shell-panebar="detail"] .cta')).toBeVisible();
    const sx = await page.evaluate(() => [document.documentElement.scrollWidth - innerWidth,
      ...[...document.querySelectorAll('.app, .board')].map((e) => e.scrollWidth - e.clientWidth)]);
    for (const d of sx) expect(d).toBeLessThanOrEqual(1);
  });
}

// The board fills its space (the new shell's half of aTallIPadGetsItsOwnBoard,
// 12/2/2026): from 1024 wide, held either way, the sidebar starts at the screen's
// edge, the question's pane starts where it ends and runs to the other edge, and
// the page fills the screen's height. Nothing is left over and nothing overlaps.
// An iPad is a touch screen (with a mouse, from 1280 the app sits in its frame).
test.describe('touch', () => {
  test.use({ hasTouch: true });
for (const [w, h] of [[1024, 1366], [1366, 1024], [1194, 834], [1024, 768]]) {
  test(`at ${w}x${h}: the sidebar and the question's pane fill the screen between them`, async ({ page }) => {
    await boot(page, { w, h });
    const s = await box(side(page));
    const d = await box(page.locator('[data-shell-pane="detail"]'));
    const app = await box(page.locator('.app').first());
    expect(s.x, 'the sidebar starts at the screen edge').toBeLessThanOrEqual(1);
    expect(Math.abs(d.x - (s.x + s.width)), 'the pane starts where the sidebar ends').toBeLessThanOrEqual(1);
    expect(d.x + d.width, 'the pane runs to the other edge').toBeGreaterThanOrEqual(w - 1);
    expect(app.y, 'the page starts at the top').toBeLessThanOrEqual(1);
    expect(app.y + app.height, 'the page fills the height').toBeGreaterThanOrEqual(h - 1);
  });
}
// Held upright, the question sits centered in the pane (owner via coordinator,
// 12/2/2026: on the 13" it read 40 / 122). Equal gutters, as the upright pane.
test('at 1024x1366: the question sits centered in the pane, equal gutters', async ({ page }) => {
  await boot(page, { w: 1024, h: 1366 });
  const d = await box(page.locator('[data-shell-pane="detail"]'));
  const q = await box(page.locator('.hero .ask').first());
  const left = q.x - d.x, right = d.x + d.width - q.x - q.width;
  expect(Math.abs(left - right), `gutters ${Math.round(left)} / ${Math.round(right)}`).toBeLessThanOrEqual(1);
});
});

// The flip (12/1/2026): the old rail is the old view, ?shell=old for one release.
test('negative control: with ?shell=old the 1194 rail is the old one', async ({ page }) => {
  await boot(page, { q: '?elegant=1&shell=old' });
  await expect(page.locator('.srail')).toBeVisible();
  await expect(page.locator('[data-shell-side]')).toHaveCount(0);
  await expect(page.locator('.srail [data-rail-stage]')).toHaveText(['Create', 'Plan', 'The Day', 'After']);
  await expect(page.locator('[data-shell-pane]')).toHaveCount(0);
});
