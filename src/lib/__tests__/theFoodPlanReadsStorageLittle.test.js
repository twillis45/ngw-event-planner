// The food plan looked up the host's pick for every menu question, gated or not, and each
// lookup on a plan with a named row built a second food plan (DIAG push3 group B, 12/31/2026:
// threeLayersOfPrice ran past its 30 seconds). Storage reads count that work the same on every run.
import { playbookFoodPlan } from '../playbooks';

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
