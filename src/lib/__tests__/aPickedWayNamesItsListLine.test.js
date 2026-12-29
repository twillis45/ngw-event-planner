// Owner 12/29 "skip it with undo": a way back under that is a shopping-list line names the line it skips
// (`skipId`), so picking it goes through the list's own skip. Every other way names none and opens its place.
import { buildBudgetRecoveryPlan, withPickedWays } from '../budgetRecovery';
import { playbookFoodPlan } from '../playbooks';
import { countsOnList } from '../shoppingPriceRule';

const EV = { id: 'e-way', type: 'bbq', date: '2027-09-05', guestCount: 30, totalBudget: 100, budget: [], guests: [],
  vendors: [{ id: 'v1', name: 'Sam Example', category: 'DJ', status: 'Booked', cost: 900, depositPaid: true, depositAmt: 100 }],
  foodGot: {}, capacityChecked: {}, capacityOwned: {} };

test('only a food or supply line on the list carries a skipId, and it is that line', () => {
  const s = buildBudgetRecoveryPlan(EV).suggestions;
  const lines = new Map(playbookFoodPlan(EV).list.map((i) => [i.id, i]));
  const skips = s.filter((c) => c.skipId);
  expect(skips.length).toBeGreaterThan(0);
  for (const c of skips) {
    expect(c.id).toMatch(/^(food|supply)-/);
    expect(c.id.replace(/^(food|supply)-/, '')).toBe(c.skipId);
    expect(countsOnList(lines.get(c.skipId))).toBe(true);
  }
  for (const c of s.filter((x) => !/^(food|supply)-/.test(x.id))) expect(c.skipId).toBeUndefined();
});

test('a line she added is never skipped from here: the list only removes it', () => {
  const s = buildBudgetRecoveryPlan({ ...EV, foodAdd: [{ id: 'add-1', name: 'Test cake', item: 'Test cake', cost: 5000, group: 'Food' }] }).suggestions;
  const added = s.find((c) => c.id === 'food-add-1');
  expect(added).toBeDefined();
  expect(added.skipId).toBeUndefined();
});

test('a skipped pick stays where it was; a restored one is dropped', () => {
  const fresh = [{ id: 'b' }, { id: 'c' }, { id: 'd' }];
  const picks = [{ id: 'a', skipId: 'x', at: 1 }];
  expect(withPickedWays(fresh, picks, { x: true }, 3).map((c) => c.id)).toEqual(['b', 'a', 'c']);
  expect(withPickedWays(fresh, picks, {}, 3).map((c) => c.id)).toEqual(['b', 'c', 'd']);
  expect(withPickedWays([], picks, { x: true }, 3).map((c) => c.id)).toEqual(['a']);
});
