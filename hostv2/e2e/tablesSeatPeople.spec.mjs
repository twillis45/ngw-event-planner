// ─── TABLES SEAT PEOPLE, EVEN WITHOUT NAMES ──────────────────────────────────
//
// Owner approved 11/18/2026. "Who sits where" opens only once guests say yes,
// so a Friendsgiving planned by headcount never learned whether 15 people fit,
// and its table count was the buffet table (1). Space, seats & helpers now says
// how many tables of 8 the headcount needs, and the ± sets the host's number.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

const boot = async (page, foodChoices = { service_style: 'Sit-down — everyone at the table' }) => {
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
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, /Space/);
  await settled(page);
};
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].tables);

test('15 guests, no names: about 2 tables of 8, and the ± sets her own number', async ({ page }) => {
  await boot(page);
  const line = page.locator('[data-seat-check]');
  await expect(line).toContainText('About 2 tables of 8 for 15 guests');
  await line.getByRole('button', { name: 'One more table' }).click();
  await expect(line).toContainText('3 tables — your number, for 15 guests.');
  expect(await stored(page)).toBe(3);
});

// SIT-DOWN OR BUFFET (owner, 11/18/2026): a Friendsgiving defaults to the buffet
// its run of show already uses, and a buffet needs a seat for everyone, not a
// place at a table for everyone.
test('a buffet says seats for everyone, not tables for everyone', async ({ page }) => {
  await boot(page, {});
  const line = page.locator('[data-seat-check]');
  await expect(line).toHaveAttribute('data-service-style', 'buffet');
  await expect(line).toContainText('Buffet — a seat for each of 15 guests, not all at a table');
});
