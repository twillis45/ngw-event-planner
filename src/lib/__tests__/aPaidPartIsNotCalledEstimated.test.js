// The over-budget card said "$136 of that is estimated" while the rows tagged "estimated" added to far more (owner, 12/29/2026).
// The cause: the sentence takes off what she paid; the row tag went by where the figure came from, paid or not.
import { budgetOverPanel } from '../budgetOverPanel';
import { hostSpending, stillEstimated } from '../hostSpending';

const cat = (label, expected, extra = {}) => ({ label, source: 'estimate', expected, spent: 0, ...extra });
const categories = [
  cat('Catering', 240, { spent: 240 }),                               // paid in full
  cat('Bar / Beverage', 100, { spent: 60 }),                          // $60 of it paid
  cat('Supplies', 54),                                                 // ticked, never priced: nothing spent (ruling 1, 12/16)
];
const spend = { expected: 394, expectedEstimated: categories.reduce((t, c) => t + stillEstimated(c), 0), spent: 300, categories };

test('a part paid in full is not tagged estimated; the tagged parts’ estimates add to the sentence’s figure', () => {
  const p = budgetOverPanel({ planned: 200, spend });
  expect(p.parts.filter((x) => x.estimated).map((x) => x.label).sort()).toEqual(['Drinks', 'Supplies']);
  expect(spend.expectedEstimated).toBe(94);   // 0 + 40 + 54
  expect(p.plain).toContain('$300 paid, $94 still estimated');
});

test('each row’s tag says how much of it is still ours to guess (approved words, 12/29/2026)', () => {
  const tags = Object.fromEntries(budgetOverPanel({ planned: 200, spend }).parts.map((x) => [x.label, x.tag]));
  expect(tags).toEqual({ Food: '', Drinks: '$40 still estimated', Supplies: 'estimated' });
});

test('the engine’s own figure is the same reading, part by part', () => {
  const event = { type: 'Brunch', date: '2027-03-06', guestMode: 'count', guestCount: 12, guestEstimate: 12, guests: [], budget: [], vendors: [], totalBudget: 100 };
  const first = hostSpending(event);
  expect(first.expectedEstimated).toBeCloseTo(first.categories.reduce((t, c) => t + stillEstimated(c), 0), 2);
});
