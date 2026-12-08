// ─── THE PAST-DUE STEPS ARE LISTED, NOT ONLY COUNTED ────────────────────────
//
// Owner, 11/18/2026: "this screenshot shows 8 overdue but no list below."
// Reproduced on a Friendsgiving three days out: the month view put red counts
// on Nov 7, 14, 16 and 17 (8 late steps in all) while the list under the month
// was today's, and the week view never shows earlier weeks. A "Past due" list
// now names every open late step, with its date, in both views.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';

const boot = async (page, view) => {
  await page.addInitScript(([e, v]) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-calendar-view', v);
  }, [{
    id: 'e2e-late-cal', name: 'My Friendsgiving', type: 'Friendsgiving', date: dateIn(3), startTime: '16:00',
    createdAt: new Date(Date.now() - 20 * 864e5).toISOString(),
    venue: "Vida's", venueCity: 'Baltimore', venueState: 'MD', guestEstimate: 15, guestCountSource: 'host',
    guests: [], vendors: [], budget: [],
    timeline: [
      { id: 'late-1', task: 'Send the invitation', leadDays: 21, week: '3 weeks out', done: false },
      { id: 'late-2', task: 'Assign each friend a dish by name', leadDays: 14, week: '2 weeks out', done: false },
      { id: 'done-1', task: 'Pick the date', leadDays: 30, week: '4 weeks out', done: true },
    ],
  }, view]);
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, 'Calendar');
  await settled(page);
};

// Week lists them under its own head; Month folds them to one line under the grid ("5 past due",
// owner 12/8/2026) that opens in place. Either way: every late step, most overdue first, each saying
// how late and the date it was due, and Catch up in reach.
const checks = async (page, late, n) => {
  await expect(late.locator('.cal-item')).toHaveCount(n);
  for (const t of ['Send the invitation', 'Assign each friend a dish by name']) {
    await expect(late.locator('.cal-item', { hasText: t }).first()).toBeVisible();
  }
  await expect(late.locator('.cal-item', { hasText: 'Pick the date' })).toHaveCount(0);   // done is not late
  await expect(late.locator('.cal-item .cal-tag').first()).toHaveText(/^\d+ days? late$/);
  const days = (await late.locator('.cal-item .cal-tag').allInnerTexts()).map((t) => Number(t.match(/^\d+/)[0]));
  expect(days, 'most overdue first').toEqual([...days].sort((a, b) => b - a));
  await expect(late.locator('.cal-item .cal-late-sub').first()).toHaveText(/^Was due \w+day, \w{3} \d{1,2}$/);
  // Late is a clock beside the words, not only amber (glyph audit W1): one on every row.
  await expect(late.locator('.cal-item .cal-tag [data-glyph="clock"]')).toHaveCount(n);
};

test('week view: every late step is listed, most overdue first, with how late', async ({ page }) => {
  await boot(page, 'week');
  const late = page.locator('[data-cal-late]');
  await expect(late).toBeVisible();
  await expect(late.locator('.cal-group-label')).toHaveText('Past due');
  const n = await late.locator('.cal-item').count();
  expect(n).toBeGreaterThanOrEqual(2);                 // ours, plus the playbook's own late steps
  await checks(page, late, n);
  await expect(late.locator('[data-cal-catchup]')).toHaveText('Catch up in the checklist');
});

test('month view: the grid first, past due is one line that opens in place, Catch up in reach', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await boot(page, 'month');
  const late = page.locator('[data-cal-late]');
  const sum = late.locator('[data-cal-late-sum]');
  await expect(sum).toHaveText(/^\d+ past due$/);
  const n = Number((await sum.innerText()).match(/^\d+/)[0]);
  expect(n).toBeGreaterThanOrEqual(2);
  const grid = await page.locator('[data-cal-month]').boundingBox();
  const line = await sum.boundingBox();
  expect(grid.y, 'the grid comes first').toBeLessThan(line.y);
  await expect(late.locator('.cal-item')).toHaveCount(0);                                     // folded
  await expect(sum).toHaveAttribute('aria-expanded', 'false');
  expect((await sum.boundingBox()).height, 'a 44px line').toBeGreaterThanOrEqual(43.5);
  await expect(late.locator('[data-cal-catchup]')).toBeVisible();                              // reachable while folded
  await sum.click();
  await expect(sum).toHaveAttribute('aria-expanded', 'true');
  await checks(page, late, n);
});
