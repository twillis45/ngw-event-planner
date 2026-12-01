// ─── SHE ADDS HER OWN DATE (owner, 11/29/2026: the calendar renders
// approved, gap 17) ─────────────────────────────────────────────────────────
// A cake tasting, a walkthrough, "pick up chairs Saturday 10 AM": "+ Add a
// date" takes what, the day, an optional time and note, saves it in the plan
// (ownDates) and shows it in Today, Week and Month. Saving waits for a title and
// a day; tapping it opens it with "Remove this date". Made-up plan.
import { test, expect, settled, openSectionByName, dateIn } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

const EV = {
  id: 'cust-own-date', name: 'Pie night at ours', type: 'Dinner Party', createdAt: new Date(Date.now() - 40 * 864e5).toISOString(),
  date: dateIn(18), guestMode: 'count', guestEstimate: 10, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [],
};
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].ownDates || []);

for (const [w, h] of [[390, 844], [1194, 834]])
test(`a date of her own: added, shown, removed — ${w}x${h}`, async ({ page }) => {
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
  await cal.getByRole('button', { name: '+ Add a date' }).click();
  const sheet = page.getByRole('dialog', { name: 'Add a date' });
  await expect(sheet).toBeFocused();
  const save = sheet.getByRole('button', { name: 'Save' });
  await expect(save).toBeDisabled();                                   // no title yet
  await sheet.getByLabel('What').fill('Cake tasting at Sweet Crumb');
  await sheet.getByLabel('Day').fill(dateIn(2));
  await sheet.getByLabel('Time (optional)').fill('14:30');
  await sheet.getByLabel('Note (optional)').fill('Bring the guest count');
  await save.click();
  await expect(sheet).toHaveCount(0);
  await expect.poll(async () => (await saved(page)).map((o) => [o.title, o.date, o.time, o.note]))
    .toEqual([['Cake tasting at Sweet Crumb', dateIn(2), '14:30', 'Bring the guest count']]);
  // Today: the rest of this week, with its time.
  const row = cal.locator('[data-today-group="week"] .cal-item', { hasText: 'Cake tasting at Sweet Crumb' });
  await expect(row).toContainText('2:30 PM');
  // Week shows it too.
  await cal.getByRole('button', { name: 'Week', exact: true }).click();
  if (!(await cal.locator(`[data-cal-week] [data-date="${dateIn(2)}"]`).count())) await cal.getByRole('button', { name: 'Next week' }).click();
  await expect(cal.locator(`[data-cal-week] [data-date="${dateIn(2)}"]`)).toContainText('Cake tasting at Sweet Crumb');
  // Open it, remove it.
  await cal.getByRole('button', { name: 'Today', exact: true }).click();
  await cal.locator('[data-today-group="week"]').getByRole('button', { name: 'Cake tasting at Sweet Crumb' }).click();
  const own = page.getByRole('dialog', { name: 'Cake tasting at Sweet Crumb' });
  await expect(own).toContainText('Bring the guest count');
  await own.getByRole('button', { name: 'Remove this date' }).click();
  await expect.poll(async () => (await saved(page)).length).toBe(0);
});

// BACK CLOSES ONE LAYER (live-check session, 11/29/2026, on #358 at 77bf5612):
// with "Add a date" open over the Calendar, the phone's Back closed BOTH and
// landed on home, losing what she typed; Escape closed only the top. Back now
// closes the calendar's own sheet first, as it does for the Guests kit's.
for (const [w, h] of [[390, 844], [1194, 834]])
test(`Back closes "Add a date" only, and the calendar stays — ${w}x${h}`, async ({ page }) => {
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
  await cal.getByRole('button', { name: '+ Add a date' }).click();
  const sheet = page.getByRole('dialog', { name: 'Add a date' });
  await expect(sheet).toBeVisible();
  await page.goBack();
  await expect(sheet).toHaveCount(0);
  await expect(cal).toBeVisible();                                     // still in the calendar
  await page.goBack();                                                 // the next Back leaves it
  await expect(cal).toHaveCount(0);
});
