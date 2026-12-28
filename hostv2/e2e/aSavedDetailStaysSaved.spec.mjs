// ─── A SAVED DETAIL STAYS SAVED (launch item 6, owner 12/26/2026) ────────────
// Three screens rewrote a record from the part of it they were showing: the two
// contact forms of a stay, the day page mid-trip, and the day-by-day lines in
// Your days. Engine rules: src/lib/__tests__/aSaveKeepsWhatItDoesNotCarry.test.js.
import { test, expect, dateIn, pinToday, settled, openSectionByName } from './fixtures.mjs';

const boot = async (page, ev, query) => {
  await page.addInitScript((e) => {
    if (localStorage.getItem('ngw-hostv2-last-event')) return;
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-welcomed', '1');
  }, ev);
  await page.goto(query);
  await settled(page);
};
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
const BASE = {
  name: 'Santa Fe weekend', type: 'Bachelorette Party', guestMode: 'count', guestEstimate: 8, guestCountSource: 'host',
  isDestination: true, venue: 'The Inn on the Plaza', venueAddress: '100 E San Francisco St, Santa Fe, NM', venueCity: 'Santa Fe, NM',
  startTime: '18:00', startTimeSource: 'host', totalBudget: 30000, budget: [], vendors: [], timeline: [], guests: [],
};

test('a stay’s two contact forms keep each other’s answers', async ({ page }) => {
  await boot(page, {
    ...BASE, id: 'E2E_stay_contact', date: dateIn(30),
    lodging: { hotelName: 'La Fonda', from: 'typed off the confirmation', code: 'BACH26' },
  }, '?elegant=1&demo=lodging');
  // "The stay's details" first, then "Who to call", which shows the same contact.
  await page.getByRole('textbox', { name: 'Contact name', exact: true }).fill('Rae Lee');
  await page.getByRole('textbox', { name: 'Contact email' }).fill('rae@example.com');
  await page.getByRole('textbox', { name: 'Total cost of the stay' }).fill('3200');
  await page.getByRole('button', { name: 'Save the stay details' }).click();
  await expect.poll(async () => (await stored(page)).lodging.totalCost).toBe(3200);
  await page.getByRole('textbox', { name: 'Group sales phone number' }).fill('(505) 555-0100');
  await page.getByRole('button', { name: 'Save who to call' }).click();
  await expect.poll(async () => (await stored(page)).lodging.contact.phone).toContain('555-0100');
  expect((await stored(page)).lodging.contact).toMatchObject({ name: 'Rae Lee', email: 'rae@example.com' });
  // And back: saving the details again keeps the phone the other form saved.
  await page.getByRole('button', { name: 'Save the stay details' }).click();
  await page.waitForTimeout(300);
  const lodging = (await stored(page)).lodging;
  expect(lodging.contact).toMatchObject({ name: 'Rae Lee', email: 'rae@example.com' });
  expect(lodging.contact.phone).toContain('555-0100');
  expect(lodging.totalCost).toBe(3200);
});

test('a saved box is not sent again by the next save', async ({ page }) => {
  await boot(page, { ...BASE, id: 'E2E_stay_resend', date: dateIn(30), lodging: { hotelName: 'La Fonda', from: 'typed off the confirmation' } }, '?elegant=1&demo=lodging');
  const phone = async () => (await stored(page)).lodging.contact.phone;
  await page.getByRole('textbox', { name: 'Contact phone' }).fill('(505) 555-0111');
  await page.getByRole('button', { name: 'Save the stay details' }).click();
  await expect.poll(phone).toContain('555-0111');
  await page.getByRole('textbox', { name: 'Group sales phone number' }).fill('(505) 555-0222');
  await page.getByRole('button', { name: 'Save who to call' }).click();
  await expect.poll(phone).toContain('555-0222');
  await page.getByRole('textbox', { name: 'Total cost of the stay' }).fill('3200');
  await page.getByRole('button', { name: 'Save the stay details' }).click();
  await expect.poll(async () => (await stored(page)).lodging.totalCost).toBe(3200);
  expect(await phone()).toContain('555-0222');
});

const RUN = [
  { id: 'a', day: 1, time: '18:00', segment: 'Meet and greet' },
  { id: 'b', day: 2, time: '12:00', segment: 'Lunch on the patio' },
  { id: 'c', day: 3, time: '10:00', segment: 'Farewell brunch' },
];

test('an edit on day two of a trip keeps days one and three', async ({ page }) => {
  await pinToday(page, dateIn(0));   // 9 AM on day two
  await page.setViewportSize({ width: 1440, height: 900 });   // "Stand it up" is a laptop and iPad control
  // Under way at 9 AM, with two day-two moments at one time: the board offers its push where moments overlap.
  const ros = RUN.flatMap((r) => (r.id === 'b' ? [{ ...r, time: '08:30' }, { id: 'b2', day: 2, time: '08:30', segment: 'Walk to the market' }] : [r]));
  await boot(page, { ...BASE, id: 'E2E_day_two', date: dateIn(-1), endDate: dateIn(1), startTime: '08:00', ros, rosEdited: true }, '?elegant=1&neu=1');   // the board is drawn in the depth look, once doors are open
  await page.getByRole('button', { name: /^The Day$/ }).first().click();
  await settled(page);
  await page.locator('[data-neu-stand-up]').click();
  await page.locator('[data-neu-board-push]').click();
  await expect.poll(async () => (await stored(page)).ros.find((r) => r.id === 'b').time).toBe('09:00');
  expect((await stored(page)).ros.map((r) => [r.id, r.time])).toEqual([['a', '18:00'], ['b', '09:00'], ['b2', '09:00'], ['c', '10:00']]);
});

test('a day-by-day line keeps its place while its words are retyped', async ({ page }) => {
  await boot(page, {
    ...BASE, id: 'E2E_day_lines', date: dateIn(30), endDate: dateIn(32),
    itinerary: [{ day: 2, slot: 'afternoon', title: 'Pool' }],
  }, '?elegant=1');
  await openSectionByName(page, 'Your days');
  const words = page.getByRole('textbox', { name: 'What\'s happening' });
  await words.fill('');
  await expect(words).toHaveCount(1);
  await words.pressSequentially('Beach day');
  await expect(words).toHaveValue('Beach day');
  expect((await stored(page)).itinerary).toEqual([{ day: 2, slot: 'afternoon', title: 'Beach day' }]);
  await page.getByRole('button', { name: 'Add a line' }).click();
  await expect(words).toHaveCount(2);
});
