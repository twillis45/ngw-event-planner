// ─── THE STEPS WITH NO DATE ARE NAMED (owner, 11/29/2026: the calendar
// renders approved, gaps 8 and 11) ──────────────────────────────────────────
// The calendar said "3 steps have no date and are only in the checklist"
// without naming them, and a plan with no date showed an empty calendar. Now
// a plan with no date is asked for one ("Pick your date first") and its steps
// are listed in order with their lead; a dated plan lists the steps it can't
// place under "No date yet", each opening its step. Made-up plans.
import { test, expect, settled, openSectionByName, dateIn } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

const boot = async (page, ev) => {
  await page.setViewportSize({ width: 390, height: 844 });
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
const base = { type: 'Dinner Party', createdAt: new Date(Date.now() - 10 * 864e5).toISOString(), guestMode: 'count', guestEstimate: 10, guestCountSource: 'host', guests: [], vendors: [], budget: [] };

test('no date: she is asked for one, and the steps read in order with their lead', async ({ page }) => {
  const cal = await boot(page, { ...base, id: 'cust-nodate', name: 'Lake weekend', date: '', timeline: [
    { id: 'a', task: 'Book the rental house', leadDays: -70 },
    { id: 'c', task: 'Plan the meals', leadDays: -21 },
  ] });
  await expect(cal.locator('[data-cal-pick-date]')).toContainText('Pick your date first');
  const list = cal.locator('[data-cal-undated]');
  await expect(list.locator('.cal-group-label')).toHaveText('Your steps, in order');
  await expect(list.locator('.cal-item').first()).toContainText('Book the rental house');
  await expect(list.locator('.cal-item').first()).toContainText('10 weeks before');
  await cal.locator('[data-cal-pick-date]').getByRole('button', { name: 'Set the date' }).click();
  await expect(page.locator('#sheet-title')).toHaveText('Date & time');
});

test('a dated plan names the steps it cannot place, and each opens', async ({ page }) => {
  const cal = await boot(page, { ...base, id: 'cust-undated', name: 'Pie night', date: dateIn(18), timeline: [
    { id: 'u', task: 'Ask about the oven' },                        // no lead: no day
    { id: 'd', task: 'Order the pies', leadDays: -18 },
  ] });
  const list = cal.locator('[data-cal-undated]');
  await expect(list.locator('.cal-group-label')).toHaveText(/^No date yet · \d+$/);
  await list.getByRole('button', { name: 'Ask about the oven', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Ask about the oven' });
  await expect(sheet).toContainText('No date yet');
  await expect(sheet.getByRole('button', { name: /^Give it a date/ })).toBeVisible();
  await expect(cal.locator('[data-cal-pick-date]')).toHaveCount(0);
});

// Gap 14, the same screen's other quiet list: a step she extended waits under
// "Set aside", folded, with the day it comes back.
test('an extended step waits under Set aside, with the day it comes back', async ({ page }) => {
  const cal = await boot(page, { ...base, id: 'cust-aside', name: 'Pie night', date: dateIn(18), timeline: [
    { id: 'x', task: 'Book the caterer', leadDays: -24, snoozedUntil: dateIn(3) },
  ] });
  await expect(cal.locator('[data-today-group] .cal-item', { hasText: 'Book the caterer' })).toHaveCount(0);   // not in Late, Today or the week
  const aside = cal.locator('[data-cal-aside]');
  await aside.locator('summary').click();
  await expect(aside.locator('.cal-item', { hasText: 'Book the caterer' })).toContainText('Back');
});

// Gap 12: while the date poll is open, the ranges she offered guests are here,
// each with how many said it works (lib/datePoll, the guests' own ticks).
test('the ranges she offered guests, with how many said each works', async ({ page }) => {
  const cal = await boot(page, { ...base, id: 'cust-poll', name: 'Lake weekend', date: '', guestMode: 'list', timeline: [],
    dateOptions: [{ id: 'd1', start: dateIn(60), end: dateIn(63) }, { id: 'd2', start: dateIn(74), end: dateIn(77) }],
    guests: [{ id: 'g1', name: 'Ada Pine', datePicks: ['d1', 'd2'] }, { id: 'g2', name: 'Bo Reed', datePicks: ['d2'] }, { id: 'g3', name: 'Cy Moss' }] });
  const poll = cal.locator('[data-cal-poll]');
  await expect(poll.locator('.cal-item')).toHaveCount(2);
  await expect(poll.locator('.cal-item').nth(0)).toContainText('1 of 3 said it works');
  await expect(poll.locator('.cal-item').nth(1)).toContainText('2 of 3 said it works');
  await expect(poll.locator('.cal-item').nth(1)).toContainText('Most');
  await poll.locator('.cal-item').nth(1).getByRole('button').click();
  await expect(page.locator('#sheet-title')).toHaveText('Date & time');
});

// Gap 13: a trip's days carry their program, by slot, from the one schedule.
test('each trip day lists its program, by slot', async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem('ngw-calendar-view', 'week'); } catch { /* seeded below */ } });
  const cal = await boot(page, { ...base, id: 'cust-trip', name: 'Lake weekend', type: 'Group Trip', date: dateIn(1), endDate: dateIn(3), timeline: [],
    itinerary: [{ day: 1, slot: 'evening', title: 'Arrive and settle in' }, { day: 2, slot: 'afternoon', title: 'Boat out on the lake' }] });
  const day2 = cal.locator(`[data-cal-week] [data-date="${dateIn(2)}"]`);
  if (!(await day2.count())) await cal.getByRole('button', { name: 'Next week' }).click();
  await expect(cal.locator(`[data-cal-week] [data-date="${dateIn(2)}"] [data-cal-program]`)).toContainText('Afternoon');
  await expect(cal.locator(`[data-cal-week] [data-date="${dateIn(2)}"] [data-cal-program]`)).toContainText('Boat out on the lake');
});

// Gap 15: a handed-off step names its helper, and "Yours only" hides it.
test('a helper\'s step names the helper; Yours only hides it', async ({ page }) => {
  const cal = await boot(page, { ...base, id: 'cust-helpers', name: 'Pie night', date: dateIn(18), hostName: 'Casey Rivera',
    guestMode: 'list', guests: [{ id: 'g1', name: 'Dana Ruiz' }], timeline: [
      { id: 'a', task: 'Pick up the folding chairs', leadDays: -18, owner: 'Dana Ruiz' },
      { id: 'b', task: 'Order the pies', leadDays: -18 },
    ] });
  const today = cal.locator('[data-today-group="today"]');
  await expect(today.locator('.cal-item', { hasText: 'Pick up the folding chairs' })).toContainText('Dana Ruiz');
  await cal.locator('[data-cal-mine]').click();
  await expect(cal.locator('[data-cal-mine]')).toHaveAttribute('aria-pressed', 'true');
  await expect(today.locator('.cal-item', { hasText: 'Pick up the folding chairs' })).toHaveCount(0);
  await expect(today.locator('.cal-item', { hasText: 'Order the pies' })).toHaveCount(1);
});

// Gap C3: Today opens with what came in, from each reply's own time.
test('Today says how many replies came in since yesterday, and opens Guests', async ({ page }) => {
  const recent = new Date(Date.now() - 2 * 3600e3).toISOString();
  const cal = await boot(page, { ...base, id: 'cust-in', name: 'Pie night', date: dateIn(18), guestMode: 'list', timeline: [],
    guests: [{ id: 'a', name: 'Ada Pine', rsvp: 'Yes', repliedAt: recent }, { id: 'b', name: 'Bo Reed', rsvp: 'No', repliedAt: recent }, { id: 'c', name: 'Cy Moss' }] });
  const line = cal.locator('[data-cal-incoming]');
  await expect(line).toContainText('2 replies since yesterday');
  await line.click();
  await expect(page.locator('[data-guests-kit], #sheet-title')).toBeVisible();
});

// Who (optional) on Add a date: the name rides on her date.
test('Add a date can name who has it', async ({ page }) => {
  const cal = await boot(page, { ...base, id: 'cust-who', name: 'Pie night', date: dateIn(18), guestMode: 'list', timeline: [],
    guests: [{ id: 'a', name: 'Dana Ruiz' }] });
  await cal.getByRole('button', { name: '+ Add a date' }).click();
  const sheet = page.getByRole('dialog', { name: 'Add a date' });
  await sheet.getByLabel('What').fill('Pick up the chairs');
  await sheet.getByLabel('Day').fill(dateIn(2));
  await sheet.getByLabel('Who (optional)').selectOption('Dana Ruiz');
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(cal.locator('[data-today-group="week"] .cal-item', { hasText: 'Pick up the chairs' })).toContainText('Dana Ruiz');
});
