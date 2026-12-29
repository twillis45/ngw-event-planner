// ─── TABLES SEAT PEOPLE, EVEN WITHOUT NAMES ──────────────────────────────────
//
// Owner approved 11/18/2026. "Who sits where" opens only once guests say yes,
// so a Friendsgiving planned by headcount never learned whether 15 people fit,
// and its table count was the buffet table (1). Space & seats now says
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
  // UPDATED 12/28/2026 (owner approved): tables and seats are Who sits where's; Gear links to it.
  await openSectionByName(page, 'Who sits where');
  await settled(page);
};
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].tables);

// UPDATED 12/28/2026: the old Space sheet's result line is on Who sits where (data-seat-result), same words.
test('15 guests, no names: 2 tables, and the ± sets her own number', async ({ page }) => {
  await boot(page);
  const count = page.locator('[data-table-count]');
  await expect(count).toHaveText('2');
  const result = page.locator('[data-seat-result]');
  await expect(result).toContainText('15 guests · tables of 8 · 2 tables · our estimate');
  await page.getByRole('button', { name: 'One table more' }).click();
  await expect(count).toHaveText('3');
  await expect(result).toContainText('15 guests · about 5 a table · 3 tables · your number');
  await expect(page.locator('[data-table-basis]')).toContainText('Your number.');
  expect(await stored(page)).toBe(3);
});

test('a buffet says seats for everyone, not tables for everyone', async ({ page }) => {
  await boot(page, {});
  const line = page.locator('[data-seat-check]');
  await expect(line).toHaveAttribute('data-service-style', 'buffet');
  await expect(line).toContainText('Buffet — a seat for each of 15 guests, not all at a table');
  // and Gear's Tables and seats row says it too
  await openSectionByName(page, 'Gear');
  await expect(page.locator('[data-gear-tables]')).toContainText('A buffet needs a seat for each guest, not a place at a table');
  await expect(page.locator('[data-gear-tables]')).toContainText('15 seats');
});
