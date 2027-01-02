// A plan for two has no hire that is a must (J1), and what is not priced is still said: the money once read "$2,542 left" with
// seven hires left out. The combined review (1/2/2027): put back to the old code, nothing failed.
import { hostSpending } from '../hostSpending';
import { buildVendorPlan } from '../vendorPlan';

const ev = { id: 'two', type: 'Wedding', date: '2027-09-12', guestCount: 2, guestMode: 'count', totalBudget: 5000, guests: [], vendors: [], budget: [] };

test('the hires a plan for two may skip are still named as left out of the total', () => {
  const skipped = buildVendorPlan(ev).categories.filter((c) => c.notPricedForTwo).map((c) => c.category);
  expect(skipped.length).toBeGreaterThan(0);
  expect(hostSpending(ev).leftOut).toEqual(expect.arrayContaining(skipped));
});
