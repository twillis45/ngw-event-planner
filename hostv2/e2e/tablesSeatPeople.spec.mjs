// ─── TABLES SEAT PEOPLE, EVEN WITHOUT NAMES ──────────────────────────────────
//
// Owner approved 11/18/2026. "Who sits where" opens only once guests say yes,
// so a Friendsgiving planned by headcount never learned whether 15 people fit,
// and its table count was the buffet table (1). Space, seats & helpers now says
// how many tables of 8 the headcount needs, and the ± sets the host's number.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';

const boot = async (page, foodChoices = { service_style: 'Sit-down — everyone at the table' }, query = '?elegant=1') => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, {
    id: 'e2e-seats', name: 'My Friendsgiving', type: 'Friendsgiving', date: dateIn(10), startTime: '16:00',
    venue: "Vida's", venueCity: 'Baltimore', venueState: 'MD', guestMode: 'count', guestEstimate: 15, guestCountSource: 'host',
    guests: [], vendors: [], budget: [], timeline: [], foodChoices,
  });
  await page.goto(query);
  await settled(page);
  await openSectionByName(page, /Space/);
  await settled(page);
};
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].tables);

test('15 guests, no names: about 2 tables of 8, and the ± sets her own number', async ({ page }) => {
  // The old Space sheet's seat check (#417 flip: the table count and its ± are
  // Who sits where's on the new path, covered by theDayTheRoomAndTheSeatsHave
  // TheirPages "Who sits where owns the tables and seats people").
  await boot(page, undefined, '?elegant=1&parts=old');
  const line = page.locator('[data-seat-check]');
  await expect(line).toContainText('15 guests · tables of 8 · 2 tables');   // the result line of the rebuilt sheet (12/15/2026)
  await line.getByRole('button', { name: 'One more table' }).click();
  await expect(line).toContainText('15 guests · about 5 a table · 3 tables');
  await expect(line).toContainText('Your number.');
  expect(await stored(page)).toBe(3);
});

// SIT-DOWN OR BUFFET (owner, 11/18/2026): a Friendsgiving defaults to the buffet
// its run of show already uses, and a buffet needs a seat for everyone, not a
// place at a table for everyone.
test('a buffet says seats for everyone, not tables for everyone', async ({ page }) => {
  await boot(page, {});
  // Its home is Who sits where (coordinator ruling 12/2/2026), its own door: a
  // buffet's Space page has no Tables row. A no-op on ?parts=old, where the
  // Space sheet says it.
  if (await page.locator('[data-parts-kit="space"]').count()) {
    await openSectionByName(page, 'Who sits where');
    await expect(page.locator('[data-parts-kit="seating"]')).toHaveCount(1);
  }
  const line = page.locator('[data-seat-check]');
  await expect(line).toHaveAttribute('data-service-style', 'buffet');
  await expect(line).toContainText('15 guests · a seat each, no tables');
  await expect(line).toContainText('A buffet needs a seat for each guest, not a place at a table');
});
