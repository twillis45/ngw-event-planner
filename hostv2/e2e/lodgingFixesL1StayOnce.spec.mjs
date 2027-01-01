// L1 (lodging audit 2026-12-14, G3/D1): MONEY COUNTS THE STAY TWICE. Seed: a group trip with a TYPED stay
// ($3,200, the budget's trip-stay row) and a CHOSEN listing ($2,180). Money showed $5,380 and a false
// "$580 over your budget". The expected cost is the one stay, $3,200. (?neu=1, made-up plan.)
// THE RIDE IS SETTLED (H3, owner-approved 12/31/2026): a trip's ride stays listed as not priced until the host prices it or takes it on, and the legend
// then says "Filled so far", not "should cost". The host gets everyone around, so the stay is the whole cost.
import { test, expect, quietDateIn } from './fixtures.mjs';
import { bootNeu } from './neuBoardMeasure.mjs';
import { dateAfter } from './lodgingFixesSeed.mjs';

const START = quietDateIn(90);
const GROUP = { id: 'e2e-lf1', name: 'Girls Trip', type: 'Group Trip', isDestination: true, venueCity: 'Nashville', venueState: 'TN',
  date: START, endDate: dateAfter(START, 3), guestMode: 'count', guestEstimate: 8, guestCount: 8, guestCountSource: 'host',
  totalBudget: 4800, vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example',
  budget: [{ id: 'trip-stay', category: 'The stay', budgeted: 3200, actual: 0 }], vendorDiy: { Transport: true },
  lodgingOptions: [{ id: 'o1', label: 'House in Nashville', url: 'https://www.airbnb.com/rooms/1', sleeps: 10, totalPrice: 2180, fees: 0, status: 'chosen' }] };

test('L1 typed $3,200 + chosen $2,180: money counts the stay once, and nothing is "over your budget"', async ({ page }) => {
  expect(GROUP.endDate > GROUP.date, 'premise: the trip spans more than one day').toBe(true);
  await bootNeu(page, GROUP, { section: 'Your money' });
  await page.locator('[data-money-card]').first().waitFor();
  const legend = await page.evaluate(() => (document.querySelector('[data-money-leg]') || {}).innerText || '');
  expect(legend).toMatch(/should cost: \$3,200\b/);
  expect(legend).not.toMatch(/5,380/);
  const body = await page.evaluate(() => document.body.innerText);
  expect(body).not.toMatch(/over (your|the) .*budget/i);
  expect(body).not.toMatch(/\$580/);
});

test('L1 no typed stay: the chosen listing still counts once', async ({ page }) => {
  await bootNeu(page, { ...GROUP, id: 'e2e-lf1b', budget: [] }, { section: 'Your money' });
  await page.locator('[data-money-card]').first().waitFor();
  const legend = await page.evaluate(() => (document.querySelector('[data-money-leg]') || {}).innerText || '');
  expect(legend).toMatch(/should cost: \$2,180\b/);
});
