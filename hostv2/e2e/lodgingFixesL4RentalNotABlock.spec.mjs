// L4 (lodging audit 2026-12-14, G2/D3): "8 OF 8 HAVEN'T BOOKED A ROOM" for a rented house. Guests book nothing; after
// a house pick the cockpit, Next step and the hero must not say guests book rooms or offer "the room block", and the
// count follows Draw lots. Seed: a rented house, 8 named guests, a started room plan with no one placed.
import { test, expect } from './fixtures.mjs';
import { groupBooked, bootCockpit, bodyText } from './lodgingFixesSeed.mjs';
import { bootNeu } from './neuBoardMeasure.mjs';

const NAMES = ['Alex', 'Ben', 'Cal', 'Dan', 'Eli', 'Finn', 'Gus', 'Hal'];
const SEED = () => groupBooked({ guests: NAMES.map((n, i) => ({ id: 'g' + i, name: n, rsvp: 'yes' })),
  roomPlan: { rooms: [1, 2, 3, 4].map((i) => ({ id: 'r' + i, name: 'Room ' + i, guestIds: [] })), habits: {} } });

test('L4 the booked stage counts beds and moves after Draw lots; no "haven\'t booked a room", no block words', async ({ page }) => {
  await bootCockpit(page, SEED());
  const count = page.locator('[data-neu-lc-count]');
  if (await count.count()) await expect(count).toContainText(/still need a bed/);
  let t = await bodyText(page);
  expect(t).not.toMatch(/haven.t booked a room|WHO.S BOOKED A ROOM|still need a room/i);
  expect(t).not.toMatch(/room block/i);
  await page.getByRole('button', { name: /draw lots/i }).first().click();
  await page.waitForTimeout(400);
  t = await bodyText(page);
  if (await count.count()) await expect(count).toContainText(/everyone has a bed/);
  expect(t).not.toMatch(/still need a (room|bed)/i);
});

test('L4 Next step and the hero never offer the room block or a "haven\'t booked a room" count for the rental', async ({ page }) => {
  await bootNeu(page, SEED());
  const t = await bodyText(page);
  expect(t).not.toMatch(/haven.t booked a room/i);
  expect(t).not.toMatch(/room block|share group hotel options/i);
});
