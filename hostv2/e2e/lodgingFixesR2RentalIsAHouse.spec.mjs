// Independent score 12/15/2026, item 2: a rented house on the booked stage says nothing about a block, a group sales desk,
// a final headcount, "Group rate ends" or what "the group gets told". A hotel for a group keeps its words.
import { test, expect } from './fixtures.mjs';
import { groupBooked, bootCockpit, bodyText, dateIn } from './lodgingFixesSeed.mjs';

const WORDS = /A block is a phone call|Group sales|group sales desk|Final headcount due|IF THE FIRST ONE FILLS[^|]*what the group gets told|what the group gets told|Group rate ends/i;

test('R2 a rented house: no block, group-sales, headcount or group-rate words on the booked stage', async ({ page }) => {
  await bootCockpit(page, groupBooked({ moneyDates: { headcountDue: dateIn(70) } }));
  const t = await bodyText(page);
  expect(t).not.toMatch(WORDS);
  expect(t).toMatch(/Booking deadline/);
  expect(t).toMatch(/Host phone number|Host name/i);
});

test('R2 a group hotel keeps the group words', async ({ page }) => {
  await bootCockpit(page, groupBooked({ foodChoices: { dest_lodging: 'A room block I guarantee fills' }, lodgingOptions: [],
    lodging: { hotelName: 'The Grand', rate: 149, code: 'GRAND27', from: 'typed off the confirmation', totalCost: 3200, deadline: dateIn(60) } }));
  const t = await bodyText(page);
  expect(t).toMatch(/Group rate ends/);
  expect(t).toMatch(/Final headcount due/);
});
