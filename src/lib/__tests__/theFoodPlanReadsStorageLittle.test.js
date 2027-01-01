// The food plan looked up the host's pick for every menu question, gated or not, and each
// lookup on a plan with a named row built a second food plan (DIAG push3 group B, 12/31/2026:
// threeLayersOfPrice ran past its 30 seconds). Storage reads count that work the same on every run.
import { playbookFoodPlan, namedHelperCount } from '../playbooks';

// threeLayersOfPrice.spec.mjs's plan.
const PLAN = {
  id: 'e2e-3l', name: 'The Cookout', type: 'The Cookout',
  date: '2027-06-17', venueCity: '21014',
  guestMode: 'count', guestCount: 20, totalBudget: 1200,
  budget: [], vendors: [], guests: [],
  foodOwner: { p_potato_salad: false },
};

// 12,096 reads before the fix, 9,072 after.
const CEILING = 10500;

test('one food plan reads browser storage fewer times than the ceiling', () => {
  const read = jest.spyOn(Object.getPrototypeOf(window.localStorage), 'getItem');
  try {
    expect(playbookFoodPlan(PLAN).list.length).toBeGreaterThan(0);
    expect(read.mock.calls.length).toBeLessThan(CEILING);
  } finally { read.mockRestore(); }
});

// A helper named on a Gear item made every menu question rebuild the whole food plan to count helpers (DIAG supply-skip
// group 11, 1/1/2027: picking a name froze the page for seconds). Counting the name costs one more plan at most: 497 reads with
// nobody named, 994 with the helper (8,946 before the fix).

// theHelpersScreen.spec.mjs's plan, with a helper on the canopies in Gear.
const GEAR_PLAN = {
  id: 'e2e-helpers-screen', name: 'Winter cookout', type: 'Cookout', date: '2026-12-26', startTime: '11:00 AM',
  venueKind: 'home', venueCity: 'Pasadena', venueState: 'MD', guestMode: 'count', guestEstimate: 25, guestCountSource: 'host',
  budget: [], vendors: [], timeline: [],
  guests: [{ id: 'g1', name: 'Renee Carter', rsvp: 'Yes' }, { id: 'g2', name: 'Jordan Ellis', rsvp: 'Yes' }],
  capacityHelpers: { canopies: 'Jordan Ellis' },
};

test('a helper named on a Gear item costs at most one more food plan', () => {
  const read = jest.spyOn(Object.getPrototypeOf(window.localStorage), 'getItem');
  try {
    playbookFoodPlan({ ...GEAR_PLAN, capacityHelpers: {} });
    const without = read.mock.calls.length;
    read.mockClear();
    expect(playbookFoodPlan(GEAR_PLAN).list.length).toBeGreaterThan(0);
    expect(read.mock.calls.length).toBeLessThanOrEqual(2 * without);
  } finally { read.mockRestore(); }
});

// The answer is kept only for the current tick: a name written afterwards is counted.
test('the kept count is let go after the tick', async () => {
  const ev = { ...GEAR_PLAN, capacityHelpers: {} };
  expect(namedHelperCount(ev)).toBe(0);
  ev.capacityHelpers = { canopies: 'Jordan Ellis' };
  await Promise.resolve();
  expect(namedHelperCount(ev)).toBe(1);
});
