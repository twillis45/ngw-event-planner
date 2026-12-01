// ─── REMINDERS SAY WHERE THEIR COUNT COMES FROM (Wave 2 group D; owner-approved
// renders 12/1/2026, https://claude.ai/artifact/NpDqdjhkM4MaCG6Gt2G366) ──────
// Behind ?parts=new, "Reminders in your calendar" says what "Add N reminders"
// is made of: the day's timed steps and each booked vendor's arrival, with real
// plurals (coordinator, 12/1/2026). Nothing is saved, so nothing reads as done.
// The words themselves are pinned in src/lib/__tests__/remindersSayWhereTheirCountComesFrom.
// Made-up plan; every non-GET request is aborted.
import { test, expect, settled, dateIn, goToStage } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

const vendor = (id, name, at) => ({ id, name, category: 'Catering', status: 'Booked', bookingStatus: 'Booked', arrivalTime: at });
const EV = (vendors) => ({
  id: 'w2d-remind', name: 'Thanksgiving at ours', type: 'Thanksgiving', createdAt: '2026-11-20', date: dateIn(10),
  startTime: '15:00', startTimeSource: 'host', guestEstimate: 14, guestMode: 'count', guestCountSource: 'host',
  venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA', guests: [], timeline: [], budget: [], vendors,
});
const boot = async (page, [w, h], ev, flag = true) => {
  await page.setViewportSize({ width: w, height: h });
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto(flag ? '?elegant=1&parts=new' : '?elegant=1');
  await settled(page);
  await goToStage(page, 'The Day');
  await page.locator('[data-open-remind]').click();
  await expect(page.locator('[data-reminders]')).toBeVisible();
};

for (const vp of [[390, 844], [1194, 834]]) {
  test(`one booked vendor reads as one arrival — ${vp[0]}`, async ({ page }) => {
    await boot(page, vp, EV([vendor('v1', 'Bay Catering', '09:30')]));
    await expect(page.locator('[data-remind-source]')).toHaveText(/^From your plan: \d+ timed steps? on your day(, 1 booked vendor’s arrival and when guests arrive| and 1 booked vendor’s arrival)\.$/);
  });
}

test('several booked vendors read as their arrivals', async ({ page }) => {
  await boot(page, [390, 844], EV([vendor('v1', 'Bay Catering', '09:30'), vendor('v2', 'Lane Rentals', '10:00'), vendor('v3', 'Elm Florals', '11:00')]));
  await expect(page.locator('[data-remind-source]')).toHaveText(/ 3 booked vendors’ arrivals/);
});

test('without the flag the sheet is unchanged', async ({ page }) => {
  await boot(page, [390, 844], EV([vendor('v1', 'Bay Catering', '09:30')]), false);
  await expect(page.locator('[data-remind-source]')).toHaveCount(0);
});
