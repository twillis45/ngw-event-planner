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
  expect(withPickedWays(fresh, picks, { x: true }, 3, 100).map((c) => c.id)).toEqual(['b', 'a', 'c']);
  expect(withPickedWays(fresh, picks, {}, 3, 100).map((c) => c.id)).toEqual(['b', 'c', 'd']);
  expect(withPickedWays([], picks, { x: true }, 3, 100).map((c) => c.id)).toEqual(['a']);
});

test('with no budget there is no way back under, a picked one included', () => {
  const picks = [{ id: 'a', skipId: 'x', at: 0 }];
  for (const budget of [0, undefined, '']) expect(withPickedWays([{ id: 'b' }], picks, { x: true }, 3, budget)).toEqual([]);
});

// Review 12/29: the whole line comes off, so the key says the list's own word.
test('a way that skips says Skip; one that does not keeps its words', () => {
  const lineName = (ev, id) => { const i = playbookFoodPlan(ev).list.find((x) => x.id === id); return i.short || i.item || i.id; };
  const skips = buildBudgetRecoveryPlan(EV).suggestions.filter((c) => c.skipId);
  expect(skips.map((c) => c.id.split('-')[0]).sort()).toEqual(['food', 'supply']);
  for (const c of skips) expect(c.label).toBe(`Skip "${lineName(EV, c.skipId)}"`);
  const why = (p, k) => p.suggestions.find((c) => c.skipId && c.id.startsWith(k)).why;
  const plan = buildBudgetRecoveryPlan(EV);
  expect(why(plan, 'supply-')).toBe('Not bought yet. It comes off your list and out of the total.');
  expect(why(plan, 'food-')).toBe('Not bought yet. One less thing on the menu, so weigh it first.');
  const food = plan.suggestions.find((c) => c.id.startsWith('food-')).skipId;
  const others = playbookFoodPlan(EV).list.filter((i) => i.id !== food && i.group !== 'Supplies').map((i) => i.id);
  const got = (n) => buildBudgetRecoveryPlan({ ...EV, foodGot: Object.fromEntries(others.slice(0, n).map((id) => [id, true])) });
  expect(why(got(1), 'food-')).toBe('Not bought yet. One less thing on the menu; 1 other item is already bought.');
  expect(why(got(3), 'food-')).toBe('Not bought yet. One less thing on the menu; 3 other items are already bought.');
  const added = buildBudgetRecoveryPlan({ ...EV, foodAdd: [{ id: 'add-1', name: 'Test cake', item: 'Test cake', cost: 5000, group: 'Food' }] }).suggestions.find((c) => c.id === 'food-add-1');
  expect(added.label).toBe('Trim or swap "Test cake" on the menu');
});

test('a skipped way says it is skipped; unskipped it offers to again', () => {
  const picks = [{ id: 'a', skipId: 'x', at: 0, label: 'Skip "Test pie"', why: 'Not bought yet.', estimatedSavings: 18 }];
  expect(withPickedWays([], picks, { x: true }, 3, 100)).toEqual([{ ...picks[0], label: 'Skipped "Test pie"', why: 'Off your list and out of the total. Tap to bring it back.' }]);
  expect(withPickedWays(picks, picks, {}, 3, 100)).toEqual(picks);
});
