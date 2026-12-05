// ─── A FULL RECEIPT COUNTS A TYPED LINE ONCE (shopping package #63, 12/4/2026) ─
// The receipt is the whole store run. A line she already typed a price for is
// on that receipt too, so its amount comes off first and only the rest is
// shared across the bought lines still at an estimate (the largest line still
// takes the rounding). A total below what she already typed is refused in
// plain words. Made-up plans only.
import { playbookFoodPlan } from '../playbooks';
import { shoppingSpent, shoppingLineCost, receiptSplit } from '../shoppingSpent';

const PLAN = { id: 'rt', type: 'Birthday Party', date: '2099-03-10', guestCount: 12, guestCountSource: 'host', guestMode: 'count', guests: [], budget: [], vendors: [], totalBudget: 300, foodChoices: { food_style: 'Cook/grill yourself' } };
const food = (ev) => playbookFoodPlan(ev, { priceFactor: 1 }).list.filter((i) => i.group === 'Food');
const [a, b, c] = food(PLAN);
const ticked = { ...PLAN, foodGot: { [a.id]: true, [b.id]: true, [c.id]: true }, foodLocked: { [c.id]: 20 }, foodReal: { [c.id]: true } };
const plan = playbookFoodPlan(ticked, { priceFactor: 1 });

describe('receiptSplit takes the typed lines off first', () => {
  test('a $50 receipt with a $20 typed line shares $30, not $50', () => {
    const r = receiptSplit(ticked, plan, 50);
    expect(r.refused).toBeFalsy();
    expect(Math.round((r.patch.foodLocked[a.id] + r.patch.foodLocked[b.id]) * 100)).toBe(3000);
    expect(r.patch.foodLocked[c.id]).toBe(20);
  });
  test('after it, what she spent is the receipt, not the receipt plus the typed line', () => {
    const r = receiptSplit(ticked, plan, 50);
    const after = { ...ticked, ...r.patch };
    const sh = shoppingSpent(after, playbookFoodPlan(after, { priceFactor: 1 }));
    expect(sh.total).toBe(50);
    expect(sh.estimated).toBe(0);
  });
  test('the rest is shared by the estimates; the largest line takes the rounding', () => {
    const r = receiptSplit(ticked, plan, 50.01);
    const ea = shoppingLineCost(plan.list.find((i) => i.id === a.id));
    const eb = shoppingLineCost(plan.list.find((i) => i.id === b.id));
    const rest = 3001;
    const small = ea >= eb ? b : a;
    const ws = ea >= eb ? eb : ea;
    expect(Math.round(r.patch.foodLocked[small.id] * 100)).toBe(Math.floor((rest * ws) / (ea + eb)));
    expect(Math.round((r.patch.foodLocked[a.id] + r.patch.foodLocked[b.id]) * 100)).toBe(rest);
  });
  test('a line she added herself is on the receipt too and comes off first', () => {
    const ev = { ...ticked, foodAdd: [{ id: 'own-ice', name: 'Ice', cost: 6 }] };
    const pl = playbookFoodPlan(ev, { priceFactor: 1 });
    const ice = pl.list.find((i) => i.added);
    expect(ice).toBeTruthy();
    const ev2 = { ...ev, foodGot: { ...ev.foodGot, [ice.id]: true } };
    const r = receiptSplit(ev2, playbookFoodPlan(ev2, { priceFactor: 1 }), 50);
    expect(Math.round((r.patch.foodLocked[a.id] + r.patch.foodLocked[b.id]) * 100)).toBe(5000 - 2000 - Math.round(shoppingLineCost(ice) * 100));
  });
  test('a total below what she already typed is refused in plain words, and nothing changes', () => {
    const r = receiptSplit(ticked, plan, 15);
    expect(r.ids).toEqual([]);
    expect(r.refused).toMatch(/\$15/);
    expect(r.refused).toMatch(/\$20/);
    expect(r.refused).not.toMatch(/error|invalid/i);
    expect(r.patch.foodLocked[a.id]).toBeUndefined();
    expect(r.patch.foodLocked[c.id]).toBe(20);
  });
  test('a total equal to what she typed leaves nothing to share and is refused', () => {
    const r = receiptSplit(ticked, plan, 20);
    expect(r.ids).toEqual([]);
    expect(r.refused).toBeTruthy();
  });
  test('it reports how much it took off first', () => {
    expect(receiptSplit(ticked, plan, 50).typed).toBe(20);
    expect(receiptSplit({ ...PLAN, foodGot: { [a.id]: true, [b.id]: true } }, plan, 50).typed).toBe(0);
  });
});
