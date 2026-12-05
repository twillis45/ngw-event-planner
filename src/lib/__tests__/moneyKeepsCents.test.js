import { hostSpending } from '../hostSpending';
import { budgetHeroCopy } from '../budgetCopy';

test('actual cents survive category ownership, sums, and the budget target', () => {
  const money = hostSpending({ totalBudget: 100.5, budget: [
    { id: 'a', category: 'Flowers', actual: 0.49 },
    { id: 'b', category: 'Printing', actual: 0.49 },
  ] });
  expect(money.total).toBe(100.5);
  expect(money.spent).toBe(0.98);
  expect(money.committed).toBe(0.98);
  expect(money.expected).toBe(0.98);
  expect(money.uncommitted).toBe(99.52);
});

test('vendor balances preserve the contract and payment cents', () => {
  const money = hostSpending({ totalBudget: 5000, vendors: [
    { id: 'v', category: 'Catering', status: 'Booked', cost: 4800.01, depositAmt: 0.5, depositPaid: true },
  ] });
  expect(money.expected).toBe(4800.01);
  expect(money.committed).toBe(4800.01);
  expect(money.spent).toBe(0.5);
  expect(money.vendorOwed).toBe(4799.51);
});

// CHANGED 12/5/2026 (budget audit class E, owner-approved): this asserted the
// narrative printed "$50.25" while the bar under it printed "$50", one figure
// two values on one card. The engine keeps every cent (the tests above), and a
// receipt prints its own; the money summary rounds ONCE, to whole dollars, in
// lib/moneyFigures, and derives what is left from the rounded figures.
test('the money narrative rounds once, to whole dollars, and its parts agree', () => {
  const copy = budgetHeroCopy({ totalBudget: 100.5, budget: [{ id: 'a', category: 'Flowers', actual: 50.25 }] });
  expect(copy.title).toBe("You've got about $51 left.");
  expect(copy.line).toBe('$50 expected: $50 spent.');
  expect(`${copy.title} ${copy.line}`).not.toMatch(/\.\d\d\b/);
});
