// ─── THE CALENDAR OPENS ON TODAY (owner, 11/29/2026: the calendar renders
// approved, gap 1) ──────────────────────────────────────────────────────────
// "Today" only moved Week or Month back to today's date, so she read a whole
// week to find today's few things. Now Today is a view of its own, and the one
// the calendar opens on: what's late, what's due today, and the rest of this
// week (lib/planCalendar calendarToday). On the event day it is the day's run
// by time. Week and Month are as they were. Made-up plan.
import { test, expect, settled, openSectionByName, dateIn } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

const plan = (over) => ({
  id: 'cust-today-view', name: 'Pie night at ours', type: 'Dinner Party', createdAt: new Date(Date.now() - 40 * 864e5).toISOString(),
  date: dateIn(18), guestMode: 'count', guestEstimate: 10, guestCountSource: 'host', guests: [], vendors: [], budget: [],
  timeline: [
    { id: 't0', task: 'Decide on the menu', leadDays: -21 },     // 3 days ago: late
    { id: 't1', task: 'Order the pies', leadDays: -18 },         // today
    { id: 't2', task: 'Borrow the folding chairs', leadDays: -16 }, // in 2 days: this week
    { id: 't3', task: 'Already handled', leadDays: -18, done: true },
  ],
  ...over,
});

const boot = async (page, ev, w = 390, h = 844) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, 'Calendar');
  const cal = page.locator('[data-calendar]');
  await expect(cal).toBeVisible();
  return cal;
};

for (const [w, h] of [[390, 844], [1194, 834]])
test(`Today first: late, today, the rest of this week — ${w}x${h}`, async ({ page }) => {
  const cal = await boot(page, plan(), w, h);
  await expect(cal.getByRole('button', { name: 'Today', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const t = cal.locator('[data-cal-today]');
  await expect(t.locator('[data-today-head]')).toContainText('18 days to go');
  const late = t.locator('[data-today-group="late"]');
  await expect(late.locator('.cal-item', { hasText: 'Decide on the menu' })).toContainText('Was due');
  await expect(t.locator('[data-today-group="today"] .cal-item', { hasText: 'Order the pies' })).toHaveCount(1);
  await expect(t.locator('[data-today-group="week"] .cal-item', { hasText: 'Borrow the folding chairs' })).toHaveCount(1);
  await expect(t.locator('.cal-item', { hasText: 'Already handled' })).toHaveCount(0);          // done is nowhere
  await expect(t.locator('.cal-item', { hasText: 'Pie night at ours' })).toHaveCount(0);        // the event day is not this week
  // The Week/Month "Past due" list is Today's Late group, not shown twice.
  await expect(cal.locator('[data-cal-late]')).toHaveCount(0);
  // Week is one tap away, on this week.
  await cal.getByRole('button', { name: 'Week', exact: true }).click();
  await expect(cal.locator(`[data-cal-week] [data-date="${dateIn(0)}"]`)).toContainText('Today');
});

test('the choice is remembered: a host who left it on Week comes back to Week', async ({ page }) => {
  const cal = await boot(page, plan());
  await cal.getByRole('button', { name: 'Week', exact: true }).click();
  await page.reload();
  await settled(page);
  await openSectionByName(page, 'Calendar');
  await expect(page.locator('[data-calendar] [data-cal-week]')).toBeVisible();
});

test('on the event day, Today is the run by time', async ({ page }) => {
  const ten = new Date(); ten.setHours(10, 0, 0, 0);
  await page.clock.setFixedTime(ten);                     // what has passed drops off the run: hold the morning
  const cal = await boot(page, plan({
    date: dateIn(0), startTime: '15:00', startTimeSource: 'host', timeline: [],
    vendors: [{ id: 'v1', name: 'Pie Co', category: 'Bakery', status: 'Booked', bookingStatus: 'Booked', arrivalTime: '12:30' }],
  }));
  const t = cal.locator('[data-cal-today]');
  await expect(t.locator('[data-today-head]')).toContainText('The day');
  const run = t.locator('[data-today-group="run"] .cal-item');
  await expect(run.filter({ hasText: 'Pie Co due' })).toContainText('12:30 PM');
  await expect(run.filter({ hasText: /Guests arrive/ })).toContainText('3:00 PM');
});

test('a quiet week says so', async ({ page }) => {
  const cal = await boot(page, plan({ date: dateIn(120), timeline: [{ id: 't9', task: 'Far off', leadDays: -2 }] }));   // the type's own steps fall months out too
  await expect(cal.locator('[data-cal-today] [data-today-empty]')).toHaveText('Nothing due this week.');
});
