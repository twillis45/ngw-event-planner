// ─── THE DAY GOES IN HER CALENDAR, IN HOSTV2 ─────────────────────────────────
// Owner, 11/26/2026: "Yes" to calendar reminders ("As rendered is fine"), and
// 11/29/2026: the calendar renders approved, gap 4. Built in #306 and #311,
// but only on hostv4's The Day, which no host sees. hostv2's The Day now has
// the same row: each timed step, each booked vendor's arrival and the guests'
// arrival, as one calendar file with an alert on each (lib/planCalendar
// dayRemindersIcs), 10 minutes before or at the time. Nothing is saved to the
// plan. Made-up plan.
import { test, expect, settled, dateIn, goToStage } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

const EV = {
  id: 'cust-remind', name: 'Thanksgiving at ours', type: 'Thanksgiving', createdAt: '2026-11-20', date: dateIn(10),
  startTime: '15:00', startTimeSource: 'host', guestEstimate: 14, guestMode: 'count', guestCountSource: 'host',
  venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA', guests: [], timeline: [], budget: [],
  vendors: [{ id: 'v1', name: 'Bay Catering', category: 'Catering', status: 'Booked', bookingStatus: 'Booked', arrivalTime: '09:30' }],
};

const boot = async (page, w = 390, h = 844) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1');
  await settled(page);
  await goToStage(page, 'The Day');
};

for (const [w, h] of [[390, 844], [1194, 834]])
test(`The Day offers its reminders, and the file carries an alert on each — ${w}x${h}`, async ({ page }) => {
  await boot(page, w, h);
  const row = page.locator('[data-open-remind]');
  await expect(row).toBeVisible();
  await row.click();
  await expect(page.locator('#sheet-title')).toHaveText('Reminders in your calendar');
  const rows = page.locator('[data-remind-row]');
  // The sheet lists the first five in time order; the file carries every one.
  await expect(rows.first()).toContainText('9:00 AM');
  await expect(rows.filter({ hasText: 'Bay Catering due' })).toHaveCount(1);
  await expect(page.getByRole('button', { name: '10 minutes before' })).toHaveAttribute('aria-pressed', 'true');
  const add = page.locator('[data-remind-add]');
  await expect(add).toHaveText(/^Add \d+ reminders?$/);
  const count = Number((await add.textContent()).match(/\d+/)[0]);
  const [dl] = await Promise.all([page.waitForEvent('download'), add.click()]);
  const text = await (await import('node:fs/promises')).readFile(await dl.path(), 'utf8');
  expect(text).toContain('BEGIN:VALARM');
  expect(text).toContain('TRIGGER:-PT10M');
  // The guests' arrival is in it once: a run step at that hour that names the
  // arrival (Thanksgiving's "Arrivals") stands for it (lib/planCalendar dayReminders).
  expect((text.match(/SUMMARY:(Guests arrive|Arrivals)\r?\n/g) || []).length).toBe(1);
  expect((text.match(/BEGIN:VEVENT/g) || []).length).toBe(count);   // the button's number is the file's
  expect(dl.suggestedFilename()).toMatch(/-reminders\.ics$/);
});

test('"At the time" puts the alert at the moment itself', async ({ page }) => {
  await boot(page);
  await page.locator('[data-open-remind]').click();
  await page.getByRole('button', { name: 'At the time' }).click();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('[data-remind-add]').click()]);
  const text = await (await import('node:fs/promises')).readFile(await dl.path(), 'utf8');
  expect(text).toContain('TRIGGER:PT0M');
  expect(text).not.toContain('TRIGGER:-PT10M');
});

test('a plan with nothing timed has no reminders row', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const bare = { ...EV, id: 'cust-remind-bare', startTime: '', startTimeSource: '', vendors: [], type: 'Book Club' };
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, bare);
  await page.goto('?elegant=1');
  await settled(page);
  await goToStage(page, 'The Day');
  await expect(page.locator('[data-open-remind]')).toHaveCount(0);
});
