// ─── THE CALENDAR OPENS ON TODAY (owner, 11/29/2026: the calendar renders
// approved, gap 1) ──────────────────────────────────────────────────────────
// "Today" only moved Week or Month back to today's date, so she read a whole
// week to find today's few things. Now Today is a view of its own, and the one
// the calendar opens on: what's late, what's due today, and the rest of this
// week (lib/planCalendar calendarToday). On the event day it is the day's run
// by time. Week and Month are as they were. Made-up plan.
import { test, expect, settled, openSectionByName, dateIn } from './fixtures.mjs';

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

const boot = async (page, ev, w = 390, h = 844, theme = '') => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript(([e, th]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    if (th) localStorage.setItem('ngw-theme', th);
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [ev, theme]);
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
  await expect(late.locator('.cal-item', { hasText: 'Decide on the menu' })).toContainText('3 days late');   // how late, from the real due date
  await expect(late.locator('.cal-item', { hasText: 'Decide on the menu' })).toContainText('Was due');      // and the date it was due stays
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
  // Nothing late and nothing today: the all-clear, with the real days to go (owner, 12/8/2026).
  await expect(cal.locator('[data-cal-today] [data-today-allclear]')).toHaveText('Nothing late. 120 days to go.');
});

// ─── THE LATE GROUP SITS BELOW TODAY (owner, 12/8/2026, the seven calendar changes) ──
// Today's own items lead; the late group follows with the two most overdue rows
// and "N more late"; the amber chip is a real button to that group; Catch up is
// the group's head. The words say how late, from the real due date.
const late5 = () => plan({
  date: dateIn(30),
  timeline: [
    { id: 'a', task: 'Ask about the punch bowl', leadDays: -34 },      // 4 days ago
    { id: 'b', task: 'Decide on the menu', leadDays: -33 },            // 3
    { id: 'c', task: 'Get a DJ quote', leadDays: -32 },                // 2
    { id: 'd', task: 'Reserve the outlets', leadDays: -32 },           // 2
    { id: 'e', task: 'Request parking passes', leadDays: -31 },        // 1
    { id: 't', task: 'Order the pies', leadDays: -30 },                // today
  ],
});
const lateRows = (cal) => cal.locator('[data-today-group="late"] .cal-trow:not(.cal-more-late)');
const daysOf = async (rows) => (await rows.locator('small').allInnerTexts()).map((t) => Number((t.match(/^(\d+) days? late/) || [])[1]));

test('today first, the late group below it, and its heading carries no count', async ({ page }) => {
  const cal = await boot(page, late5());
  const t = cal.locator('[data-cal-today]');
  const today = await t.locator('[data-today-group="today"]').boundingBox();
  const lateG = await t.locator('[data-today-group="late"]').boundingBox();
  expect(today.y, 'today is above late').toBeLessThan(lateG.y);
  await expect(t.locator('[data-today-group="late"] h3')).toHaveText('Late');
});

test('two most overdue rows, then "N more late", which opens the rest in place', async ({ page }) => {
  const cal = await boot(page, late5());
  const rows = lateRows(cal);
  await expect(rows).toHaveCount(2);
  const more = cal.locator('[data-cal-more-late]');
  const total = (await more.innerText()).match(/^(\d+) more late$/);
  expect(total, 'the fold row says "N more late"').toBeTruthy();
  const n = Number(total[1]);
  expect(n).toBeGreaterThanOrEqual(3);
  const first2 = await daysOf(rows);
  await expect(more).toHaveAttribute('aria-expanded', 'false');
  await more.click();
  await expect(rows).toHaveCount(2 + n);
  await expect(more).toHaveAttribute('aria-expanded', 'true');
  const all = await daysOf(rows);
  expect(all, 'most overdue first').toEqual([...all].sort((x, y) => y - x));
  expect(all.slice(0, 2)).toEqual(first2);
  // Singular and plural, from the real dates: 4 days, ..., 1 day.
  await expect(rows.filter({ hasText: 'Ask about the punch bowl' })).toContainText('4 days late');
  await expect(rows.filter({ hasText: 'Request parking passes' })).toContainText('1 day late');
  await expect(rows.filter({ hasText: 'Request parking passes' })).not.toContainText('1 days late');
  // The date stays, in the line under the name.
  await expect(rows.filter({ hasText: 'Ask about the punch bowl' })).toContainText(/Was due \w+day, \w{3} \d{1,2}/);
  // The open state is this visit's: leave the page and come back, it is folded.
  await page.keyboard.press('Escape');
  await openSectionByName(page, 'Calendar');
  await expect(lateRows(page.locator('[data-calendar]'))).toHaveCount(2);
});

test('the amber chip is a real 44px button that opens and lands on the late group', async ({ page }) => {
  const cal = await boot(page, late5());
  const chip = cal.locator('[data-cal-late-chip]');
  expect(await chip.evaluate((n) => n.tagName)).toBe('BUTTON');
  const b = await chip.boundingBox();
  expect(b.height, 'a 44px target').toBeGreaterThanOrEqual(43.5);
  await expect(chip).toHaveAccessibleName(/^\d+ late · 30 days to go\. Show what is late$/);
  expect(await chip.evaluate((n) => getComputedStyle(n).borderTopWidth + ' ' + getComputedStyle(n).borderTopStyle)).toBe('2px solid');   // the amber ring, as it was
  await chip.click();
  await expect(cal.locator('[data-cal-more-late]')).toHaveAttribute('aria-expanded', 'true');
  const head = cal.locator('[data-today-group="late"] h3');
  await expect(head).toBeFocused();
  await expect(head).toBeInViewport();
});

test('Catch up heads the late group and opens the checklist, the same action as Month', async ({ page }) => {
  const cal = await boot(page, late5());
  const btn = cal.locator('[data-today-group="late"] [data-cal-catchup]');
  await expect(btn).toHaveText('Catch up in the checklist');
  await btn.click();
  await expect(page.locator('[data-calendar]')).toHaveCount(0);
  await expect(page.locator('[data-parts-kit="checklist"]')).toHaveCount(1);
});

test('with nothing set for today, a quiet line sits above the late group', async ({ page }) => {
  const cal = await boot(page, plan({ date: dateIn(30), timeline: [{ id: 'a', task: 'Ask about the punch bowl', leadDays: -34 }] }));
  const none = cal.locator('[data-today-none]');
  await expect(none).toHaveText('Nothing set for today.');
  const n = await none.boundingBox(); const g = await cal.locator('[data-today-group="late"]').boundingBox();
  expect(n.y).toBeLessThan(g.y);
  await expect(cal.locator('[data-today-allclear]')).toHaveCount(0);
});

test('all clear: "Nothing late." with the real days to go, and no days when the plan has no date', async ({ page }) => {
  const cal = await boot(page, plan({ date: dateIn(46), timeline: [{ id: 'f', task: 'Far off', leadDays: -2 }] }));
  await expect(cal.locator('[data-today-allclear]')).toHaveText('Nothing late. 46 days to go.');
  await expect(cal.locator('[data-today-none]')).toHaveCount(0);
});

test('all clear, no date: only "Nothing late."', async ({ page }) => {
  const cal = await boot(page, plan({ date: '', timeline: [] }));
  await expect(cal.locator('[data-today-allclear]')).toHaveText('Nothing late.');
});

// The "N days late · Was due …" line is brown/amber ink (--warn) on the row's own ground.
// Measured on the rendered row: the ground is the first opaque background up the tree.
for (const theme of ['light', 'dark'])
test(`the late line reads at 4.5:1 or better on its row — ${theme}`, async ({ page }) => {
  const cal = await boot(page, late5(), 390, 844, theme);
  const r = await cal.locator('[data-today-group="late"] .cal-trow small').first().evaluate((el) => {
    const px = (c) => c.match(/[\d.]+/g).map(Number);
    const lum = ([r, g, b]) => { const f = [r, g, b].map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
    let n = el, bg = null;
    while (n && !bg) { const c = px(getComputedStyle(n).backgroundColor); if (c.length >= 3 && (c[3] === undefined || c[3] === 1)) bg = c; n = n.parentElement; }
    const fg = px(getComputedStyle(el).color);
    const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
    return { ratio: (a + 0.05) / (b + 0.05), fg: getComputedStyle(el).color, bg: 'rgb(' + bg.slice(0, 3).join(', ') + ')' };
  });
  process.stdout.write(`[late line contrast] ${theme}: ${r.fg} on ${r.bg} = ${r.ratio.toFixed(2)}:1\n`);
  expect(r.ratio).toBeGreaterThanOrEqual(4.5);
});
