// ─── THE CALENDAR'S STEPS CAN BE DONE, MOVED AND OPENED (owner, 11/29/2026:
// the calendar renders approved, gap 2) ─────────────────────────────────────
// A step on the calendar was a line of text: no check-off, no open, no new
// date, and the late list's only way out left the calendar. Now each step has a
// check circle (done, with the shell's Undo) and opens its own sheet: Mark done,
// Change the date (it moves in the checklist too: the step's lead is rewritten,
// nothing new is stored), Open in your checklist. The sheet is the kit's one
// Sheet (focus in, Tab kept inside, Escape closes it). Made-up plan.
import { test, expect, settled, openSectionByName, dateIn } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

const EV = {
  id: 'cust-cal-rows', name: 'Pie night at ours', type: 'Dinner Party', createdAt: new Date(Date.now() - 40 * 864e5).toISOString(),
  date: dateIn(18), guestMode: 'count', guestEstimate: 10, guestCountSource: 'host', guests: [], vendors: [], budget: [],
  timeline: [
    { id: 't1', task: 'Order the pies', leadDays: -18 },          // today
    { id: 't2', task: 'Borrow the folding chairs', leadDays: -16 }, // this week
  ],
};
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].timeline);

const boot = async (page, w = 390, h = 844) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, 'Calendar');
  const cal = page.locator('[data-calendar]');
  await expect(cal).toBeVisible();
  return cal;
};

for (const [w, h] of [[390, 844], [1194, 834]])
test(`the circle checks a step off, and Undo puts it back — ${w}x${h}`, async ({ page }) => {
  const cal = await boot(page, w, h);
  const today = cal.locator('[data-today-group="today"]');
  await today.getByRole('button', { name: 'Done: Order the pies' }).click();
  await expect.poll(async () => (await saved(page)).find((t) => t.id === 't1').done).toBe(true);
  await expect(today.locator('.cal-item', { hasText: 'Order the pies' })).toHaveCount(0);
  await page.locator('.toast').getByRole('button', { name: 'Undo' }).click();
  await expect.poll(async () => (await saved(page)).find((t) => t.id === 't1').done).toBeFalsy();
  await expect(cal.locator('[data-today-group="today"] .cal-item', { hasText: 'Order the pies' })).toHaveCount(1);
});

test('a step opens its sheet: a new date moves it in the checklist too', async ({ page }) => {
  const cal = await boot(page);
  await cal.locator('[data-today-group="today"]').getByRole('button', { name: 'Order the pies', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Order the pies' });
  await expect(sheet).toBeVisible();
  await expect(sheet).toBeFocused();
  await sheet.getByRole('button', { name: /^Change the date/ }).click();
  await sheet.getByLabel('The step’s date').fill(dateIn(3));
  await sheet.getByRole('button', { name: 'Move it' }).click();
  await expect.poll(async () => (await saved(page)).find((t) => t.id === 't1').leadDays).toBe(-15);
  await expect(sheet).toHaveCount(0);
  await expect(cal.locator('[data-today-group="week"] .cal-item', { hasText: 'Order the pies' })).toHaveCount(1);
});

test('Mark done in the sheet, and Escape closes the sheet only', async ({ page }) => {
  const cal = await boot(page);
  await cal.locator('[data-today-group="week"]').getByRole('button', { name: 'Borrow the folding chairs', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Borrow the folding chairs' });
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await expect(cal).toBeVisible();                                   // the calendar stays open
  await cal.locator('[data-today-group="week"]').getByRole('button', { name: 'Borrow the folding chairs', exact: true }).click();
  await sheet.getByRole('button', { name: 'Mark done' }).click();
  await expect.poll(async () => (await saved(page)).find((t) => t.id === 't2').done).toBe(true);
  await expect(sheet).toHaveCount(0);
});

test('Open in your checklist leaves for the checklist', async ({ page }) => {
  const cal = await boot(page);
  await cal.locator('[data-today-group="today"]').getByRole('button', { name: 'Order the pies', exact: true }).click();
  await page.getByRole('dialog', { name: 'Order the pies' }).getByRole('button', { name: 'Open in your checklist' }).click();
  await expect(page.locator('#sheet-title')).toHaveText('Your checklist');
});

test('Week has the same circle', async ({ page }) => {
  const cal = await boot(page);
  await cal.getByRole('button', { name: 'Week', exact: true }).click();
  await cal.locator('[data-cal-week]').getByRole('button', { name: 'Done: Order the pies' }).click();
  await expect.poll(async () => (await saved(page)).find((t) => t.id === 't1').done).toBe(true);
});

// A sheet shows a grabber and Done (UX_12 §2), as the kit's sheets do.
test('the step sheet has a grabber and Done', async ({ page }) => {
  const cal = await boot(page);
  await cal.locator('[data-today-group="today"]').getByRole('button', { name: 'Order the pies', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Order the pies' });
  await expect(sheet.locator('.cal-grabber')).toBeVisible();
  await sheet.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(sheet).toHaveCount(0);
});
