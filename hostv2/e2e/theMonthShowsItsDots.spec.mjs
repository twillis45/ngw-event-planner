// ─── THE MONTH SHOWS ITS DOTS (owner, 11/29/2026: the calendar renders
// approved, "what the dots mean") ──────────────────────────────────────────
// A day in Month shows one dot per thing due, up to three, then "+N"; amber is
// late and is never the one hidden in +N (lib/planCalendar monthDayMarks). No
// day names its items, on a phone or an iPad: tap a day to see its items in
// full below the month (owner, 12/6/2026, option C; theMonthListsThePickedDay).
// Made-up plan.
import { test, expect, settled, openSectionByName, dateIn } from './fixtures.mjs';

const EV = {
  id: 'cust-month-dots', name: 'Pie night at ours', type: 'Dinner Party', createdAt: new Date(Date.now() - 40 * 864e5).toISOString(),
  date: dateIn(30), guestMode: 'count', guestEstimate: 10, guestCountSource: 'host', guests: [], vendors: [], budget: [],
  timeline: [
    { id: 'a', task: 'Borrow the chairs', leadDays: -28 },   // all four on day +2
    { id: 'b', task: 'Buy the candles', leadDays: -28 },
    { id: 'c', task: 'Iron the tablecloth', leadDays: -28 },
    { id: 'd', task: 'Polish the silver', leadDays: -28 },
    { id: 'l', task: 'Decide on the menu', leadDays: -33 },  // day −3: late
  ],
};

const boot = async (page, w, h) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-calendar-view', 'month');
  }, EV);
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, 'Calendar');
  const cal = page.locator('[data-calendar]');
  await expect(cal.locator('[data-cal-month]')).toBeVisible();
  return cal;
};
// A day may sit in the next month: step forward until its cell is in view.
const cellFor = async (cal, iso) => {
  for (let i = 0; i < 2 && !(await cal.locator(`.cal-cell[data-date="${iso}"]:not(.is-out)`).count()); i += 1) {
    await cal.getByRole('button', { name: 'Next month' }).click();
  }
  return cal.locator(`.cal-cell[data-date="${iso}"]:not(.is-out)`);
};

test('three dots then +N; late is amber; a phone names nothing — 390x844', async ({ page }) => {
  const cal = await boot(page, 390, 844);
  // Late first: three days ago may sit in last month.
  const lateSel = `.cal-cell[data-date="${dateIn(-3)}"]:not(.is-out)`;
  if (!(await cal.locator(lateSel).count())) await cal.getByRole('button', { name: 'Previous month' }).click();
  await expect(cal.locator(`${lateSel} .cal-mlate`).first()).toBeVisible();   // late is a ring now, not only amber
  await expect(cal.locator(lateSel)).toHaveAttribute('aria-label', / late$/);   // and the cell says so
  await page.reload();
  await settled(page);
  await openSectionByName(page, 'Calendar');
  const busy = await cellFor(cal, dateIn(2));
  // The type's own checklist can add steps that day too, so the count is at least ours.
  const n = Number(await busy.locator('[data-cal-dots]').getAttribute('data-cal-dots'));
  expect(n).toBeGreaterThanOrEqual(4);
  await expect(busy.locator('.cal-mdot')).toHaveCount(3);
  await expect(busy.locator('.cal-more')).toHaveText(`+${n - 3}`);
  await expect(busy.locator('.cal-names')).toHaveCount(0);
});

test('on an iPad each day shows dots; tap it to see its items in full below the month — 1194x834', async ({ page }) => {
  const cal = await boot(page, 1194, 834);
  const busy = await cellFor(cal, dateIn(2));
  await expect(busy.locator('.cal-mdot')).toHaveCount(3);
  await expect(busy.locator('.cal-names')).toHaveCount(0);
  for (const t of ['Borrow the chairs', 'Buy the candles']) await expect(busy).not.toContainText(t);
  await busy.click();
  for (const t of ['Borrow the chairs', 'Buy the candles', 'Iron the tablecloth', 'Polish the silver']) {
    await expect(cal.locator('[data-cal-picked]')).toContainText(t);
  }
});
