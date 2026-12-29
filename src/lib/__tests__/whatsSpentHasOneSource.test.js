// ─── WHAT'S SPENT HAS ONE SOURCE (owner, 12/2/2026, live v2026.12.02.3, iPad,
// Your money: "What's spent not being tracked") ─────────────────────────────
// The page read "$0 spent · $0 booked, not paid · of $300", "What it should
// cost ✓ Nothing yet" and "What's spent ● Nothing yet". Every way a host
// records money going out has to move the one figure the page reads
// (hostSpending → moneyPathState), and a step can't wear a done check beside
// "Nothing yet". Made-up plans only.
// Words approved by the owner 12/26/2026 ("Use Opus wording").
import { hostSpending } from '../hostSpending';
import { moneyPathState, MONEY_PART } from '../partPaths';
import { partPath } from '../partPath';
import { playbookFoodPlan } from '../playbooks';
import { budgetPaymentPatch } from '../vendorMoney';
import { shoppingSpent, shoppingLineCost } from '../shoppingSpent';
import { formatCurrency } from '../currency';
import { budgetHeroCopy } from '../budgetCopy';

// The owner's shape: a $300 budget and no headcount of the host's own, so
// nothing is priced yet.
const PLAN = { id: 'ws', type: 'Birthday Party', name: 'Rosa’s 40th', date: '2099-03-10', totalBudget: 300, guestMode: 'count', guests: [], budget: [], vendors: [] };
const page = (ev) => moneyPathState(ev, hostSpending(ev, 1));
const step = (ev, k) => partPath(MONEY_PART, page(ev)).steps.find((s) => s.k === k);

describe('what it should cost', () => {
  // Owner 12/25/2026 (money option A): with no figure there is no cost or vendor row, so no check can sit beside “Nothing yet”.
  test('nothing priced yet: no cost or vendor row, so never a done check beside “Nothing yet”', () => {
    expect(step(PLAN, 'cost')).toBeUndefined();
    expect(step(PLAN, 'owed')).toBeUndefined();
    expect(partPath(MONEY_PART, page(PLAN)).steps.filter((s) => s.state === 'done').map((s) => s.k)).toEqual(['budget']);
    // The lit step is still the payment, as on the owner's screen.
    expect(partPath(MONEY_PART, page(PLAN)).action).toMatchObject({ kind: 'pay', label: 'Log a payment' });
  });
  test('priced and inside the budget: done, with the figure', () => {
    const ev = { ...PLAN, budget: [{ id: 'cake', category: 'Cake', budgeted: 120, actual: 0 }] };
    expect(step(ev, 'cost')).toMatchObject({ state: 'done', val: '$120' });
  });
});

describe('log a payment', () => {
  test('a payment on a new budget entry moves what’s spent and the room left', () => {
    const ev = { ...PLAN, ...budgetPaymentPatch(PLAN, 'budget-new', '40', 'Cake') };
    const s = page(ev);
    expect(s.spent).toBe(40);
    expect(step(ev, 'spent')).toMatchObject({ state: 'done', val: '$40 so far' });
  });
});

describe('the shopping list', () => {
  const plan = playbookFoodPlan(PLAN, { priceFactor: 1 });
  const [cake, chips] = plan.list.filter((i) => i.group !== 'Supplies');
  test('a price the host typed on a bought line is spent, with or without a headcount', () => {
    const ev = { ...PLAN, foodGot: { [cake.id]: true }, foodLocked: { [cake.id]: 25 }, foodReal: { [cake.id]: true } };
    expect(page(ev).spent).toBe(25);
    expect(step(ev, 'spent').val).toBe('$25 so far');
  });
  test('a line the host added and bought is spent, with or without a headcount', () => {
    const ev = { ...PLAN, foodAdd: [{ id: 'add-cake', name: 'Bakery cake', cost: 18 }], foodGot: { 'add-cake': true } };
    expect(playbookFoodPlan(ev, { priceFactor: 1 }).list.find((i) => i.id === 'add-cake')).toMatchObject({ added: true });
    expect(page(ev).spent).toBe(18);
  });
  // The owner's repro (12/2/2026): ticks on the list, "$80 in the cart", and
  // Money at $0. Ruling 12/16/2026: only a price she paid is spent; a tick with
  // none is counted as unpriced, at its planned figure.
  test('a line ticked bought with no price typed is unpriced, and says so', () => {
    const ev = { ...PLAN, foodGot: { [chips.id]: true } };
    const est = shoppingLineCost(chips);
    expect(est).toBeGreaterThan(0);
    const s = page(ev);
    expect(s.spent).toBe(0);
    expect(step(ev, 'spent')).toMatchObject({ val: '1 price to add', sub: formatCurrency(est) + ' planned' });
  });
  test('the list’s bar and Money read one sum; unticking takes it back out', () => {
    const priced = { foodLocked: { [cake.id]: 25, [chips.id]: 12 }, foodReal: { [cake.id]: true, [chips.id]: true } };
    const ticked = { ...PLAN, ...priced, foodGot: { [cake.id]: true, [chips.id]: true } };
    const bar = shoppingSpent(ticked, playbookFoodPlan(ticked, { priceFactor: 1 }));
    expect(bar.total).toBe(37);
    expect(page(ticked).spent).toBe(bar.total);
    const one = { ...PLAN, ...priced, foodGot: { [cake.id]: true, [chips.id]: false } };
    expect(page(one).spent).toBe(25);
    expect(page({ ...PLAN, foodGot: {} }).spent).toBe(0);
  });
  test('part priced: spent is the typed price, and the rest is counted', () => {
    const ev = { ...PLAN, foodGot: { [cake.id]: true, [chips.id]: true }, foodLocked: { [cake.id]: 25 }, foodReal: { [cake.id]: true } };
    const est = shoppingLineCost(chips);
    expect(page(ev).spent).toBe(25);
    expect(step(ev, 'spent').sub).toBe('1 price to add · ' + formatCurrency(est) + ' planned');
  });
});

describe('a vendor', () => {
  const DJ = { id: 'dj', name: 'Sable & Sound', category: 'DJ', cost: 200, depositAmt: 50 };
  test('deposit marked paid: the deposit is spent, the balance is owed', () => {
    const s = page({ ...PLAN, vendors: [{ ...DJ, status: 'Contracted', depositPaid: true }] });
    expect(s.spent).toBe(50);
    expect(s.owed).toBe(150);
  });
  test('paid in full: the whole cost is spent', () => {
    expect(page({ ...PLAN, vendors: [{ ...DJ, status: 'Confirmed', balancePaid: true }] }).spent).toBe(200);
  });
});

// ── EXPECTED READS THE LIST (owner ruling, 12/2/2026) ────────────────────────
// "Nothing priced yet" and "$0 expected" while the list priced $85.
describe('expected, room left and spoken for', () => {
  const plan = playbookFoodPlan(PLAN, { priceFactor: 1 });
  const [cake] = plan.list.filter((i) => i.group !== 'Supplies');
  const ticked = { ...PLAN, foodGot: { [cake.id]: true } };
  const bought = { ...ticked, foodLocked: { [cake.id]: 25 }, foodReal: { [cake.id]: true } };
  test('a list in use is the forecast: expected is the list’s own total, all of it est.', () => {
    const sh = shoppingSpent(ticked, playbookFoodPlan(ticked, { priceFactor: 1 }));
    const s = hostSpending(ticked, 1);
    expect(s.expected).toBe(sh.listTotal);
    expect(s.expectedEstimated).toBe(s.expected);
    expect(budgetHeroCopy(ticked, 1).state).not.toBe('waiting');
  });
  test('bought groceries are spent, not spoken for', () => {
    const s = hostSpending(bought, 1);
    expect(s.spent).toBeGreaterThan(0);
    expect(s.spokenFor).toBe(0);
    const dj = { ...bought, vendors: [{ id: 'dj', name: 'Sable & Sound', category: 'DJ', status: 'Contracted', cost: 200 }] };
    expect(hostSpending(dj, 1).spokenFor).toBe(200);
  });
  test('an untouched list sized to the typical guess stays a preview', () => {
    expect(hostSpending(PLAN, 1).expected).toBe(0);
    expect(budgetHeroCopy(PLAN, 1).state).toBe('waiting');
  });
  test('a typed price is not an estimate', () => {
    const ev = { ...ticked, foodLocked: { [cake.id]: 25 }, foodReal: { [cake.id]: true } };
    const s = hostSpending(ev, 1);
    expect(s.expectedEstimated).toBe(s.expected - 25);
  });
});

test('the old sheet’s headline does not call bought groceries booked', () => {
  const plan = playbookFoodPlan(PLAN, { priceFactor: 1 });
  const [cake] = plan.list.filter((i) => i.group !== 'Supplies');
  const c = budgetHeroCopy({ ...PLAN, totalBudget: 5000, foodGot: { [cake.id]: true }, foodLocked: { [cake.id]: 25 }, foodReal: { [cake.id]: true } }, 1);
  // Spent and still estimated, nothing booked (budget audit, 12/5/2026).
  expect(c.line).toMatch(/^\$[\d,]+ expected: \$[\d,]+ spent and \$[\d,]+ still estimated\./);
  expect(c.line).not.toMatch(/booked/);
});

// ── EXPECTED NEVER READS BELOW THE LIST (coordinator ruling, 12/2/2026) ──────
// With a host headcount the plan's forecast sets expected, but it rounds its
// bands to $5, and the list's own total can come out above it ($358 against
// $350 on an 8-guest backyard BBQ). Expected never reads below what the list
// already shows.
test('with a host headcount, expected is never below the list’s own total', () => {
  const ev = { id: 'bbq', type: 'Backyard BBQ', date: '2099-03-10', guestCount: 8, guestCountSource: 'host', guestMode: 'count', guests: [], budget: [], vendors: [], totalBudget: 300 };
  const sh = shoppingSpent(ev, playbookFoodPlan(ev, { priceFactor: 1 }));
  const s = hostSpending(ev, 1);
  const fromList = s.categories.filter((c) => ['Catering', 'Bar / Beverage', 'Supplies'].includes(c.label)).reduce((t, c) => t + c.expected, 0);
  expect(sh.listTotal).toBeGreaterThan(0);
  expect(fromList).toBeGreaterThanOrEqual(sh.listTotal);
});
