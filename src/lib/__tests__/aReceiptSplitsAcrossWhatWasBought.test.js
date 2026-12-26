// ─── ONE RECEIPT TOTAL, SPLIT ACROSS WHAT WAS BOUGHT (owner, 12/2/2026: "Go
// with recommendations") ─────────────────────────────────────────────────────
// One number for a store run. It is shared across the ticked lines still at an
// estimate, by their estimates, to the cent, and written as what she paid. A
// line she already typed a price for keeps it. Made-up plans only.
import { playbookFoodPlan } from '../playbooks';
import { shoppingSpent, shoppingLineCost, receiptSplit, groupMoney } from '../shoppingSpent';

const PLAN = { id: 'rs', type: 'Birthday Party', date: '2099-03-10', guestCount: 12, guestCountSource: 'host', guestMode: 'count', guests: [], budget: [], vendors: [], totalBudget: 300, foodChoices: { food_style: 'Cook/grill yourself' } };
const lines = (ev) => playbookFoodPlan(ev, { priceFactor: 1 }).list.filter((i) => i.group === 'Food');

describe('receiptSplit', () => {
  const [a, b, c] = lines(PLAN);
  const ticked = { ...PLAN, foodGot: { [a.id]: true, [b.id]: true, [c.id]: true }, foodLocked: { [c.id]: 20 }, foodReal: { [c.id]: true } };
  const plan = playbookFoodPlan(ticked, { priceFactor: 1 });

  // The receipt is the whole run (12/4/2026): the $20 she typed is on it, so
  // $30 of the $50 is shared, never the whole $50 (aReceiptCountsATypedLineOnce).
  // The price line's "the amount no longer matches" note needs the amount at the time of paying, for a receipt too.
  test('a receipt writes the amount and the total it paid for each line it priced', () => {
    const r = receiptSplit(ticked, plan, 50);
    for (const id of r.ids) {
      const it = plan.list.find((i) => i.id === id);
      expect(r.patch.foodPaidQty[id]).toEqual({ qty: Number(it.qty), total: r.patch.foodLocked[id] });
    }
  });
  test('shares what the typed lines leave across the ticked lines still at an estimate, by their estimates, to the cent', () => {
    const r = receiptSplit(ticked, plan, 50);
    expect(r.ids.sort()).toEqual([a.id, b.id].sort());
    const ea = shoppingLineCost(plan.list.find((i) => i.id === a.id));
    const eb = shoppingLineCost(plan.list.find((i) => i.id === b.id));
    const got = r.patch.foodLocked;
    expect(Math.round((got[a.id] + got[b.id]) * 100)).toBe(3000);
    expect(Math.abs(got[a.id] / got[b.id] - ea / eb)).toBeLessThan(0.05);
    expect(r.patch.foodReal[a.id]).toBe(true);
    expect(r.patch.foodReal[b.id]).toBe(true);
  });
  // An allocation is not a price she typed (coordinator honesty check, 12/2/2026):
  // the lines the receipt priced are marked so the row can say so.
  test('the lines it prices are marked as from the receipt; a typed one is not', () => {
    const r = receiptSplit(ticked, plan, 50);
    expect(r.patch.foodPaidFrom[a.id]).toBe('receipt');
    expect(r.patch.foodPaidFrom[b.id]).toBe('receipt');
    expect(r.patch.foodPaidFrom[c.id]).toBeUndefined();
  });
  test('a price she typed is kept', () => {
    const r = receiptSplit(ticked, plan, 50);
    expect(r.patch.foodLocked[c.id]).toBe(20);
    expect(r.ids).not.toContain(c.id);
  });
  test('after it, everything bought is paid: spent is the receipt, the typed line counted once', () => {
    const r = receiptSplit(ticked, plan, 50);
    const after = { ...ticked, ...r.patch };
    const sh = shoppingSpent(after, playbookFoodPlan(after, { priceFactor: 1 }));
    expect(sh.total).toBe(50);
    expect(sh.unpriced).toBe(0);
  });
  test('nothing at an estimate, or no amount: nothing to split', () => {
    expect(receiptSplit({ ...PLAN, foodGot: {} }, plan, 50).ids).toEqual([]);
    expect(receiptSplit(ticked, plan, 0).ids).toEqual([]);
    expect(receiptSplit(ticked, plan, 'x').ids).toEqual([]);
  });
});

describe('groupMoney', () => {
  const [a, b] = lines(PLAN);
  test('what a group has paid, what is still planned, and how many have no price', () => {
    const ev = { ...PLAN, foodGot: { [a.id]: true, [b.id]: true }, foodLocked: { [b.id]: 9 }, foodReal: { [b.id]: true } };
    const plan = playbookFoodPlan(ev, { priceFactor: 1 });
    const food = plan.list.filter((i) => i.group === 'Food');
    const m = groupMoney(ev, food);
    // Planned is every line she has not paid for, ticked or not (ruling 12/16).
    const planned = food.filter((i) => !i.skipped && i.id !== b.id && !i.friendBrings && !i.broughtByCommunity && !i.excludeFromFoodTotal)
      .reduce((t, i) => t + shoppingLineCost(i), 0);
    expect(m).toEqual({ paid: 9, planned, unpriced: 1 });
  });
});
