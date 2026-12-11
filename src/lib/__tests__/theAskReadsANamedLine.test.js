// Owner screenshot 12/11/2026 02:54: "Do I have enough chicken" fell to the generic
// help. A question that names a list line is answered from that line: what the
// plan calls for and whether it's marked bought — never a yes it can't know.
import { answerPlanQuestion } from '../askPlan';

const list = [
  { id: 'p_patty', item: 'Burger patties', qty: 4, unit: 'lbs', basis: '0.4 lb/guest' },
  { id: 'p_chk', item: 'Chicken (legs/thighs/quarters)', short: 'Chicken', qty: 5, unit: 'lbs', basis: '0.45 lb/guest' },
  { id: 'p_buns', item: 'Burger + hot dog buns / bread', qty: 25, unit: 'buns' },
  { id: 'p_rub', item: 'Dry rub / seasoning', qty: 1, unit: 'kit' },
  { id: 'p_ice', item: 'Ice (coolers + drinks)', qty: 20, unit: 'lbs' },
];
const ctx = (got = {}) => ({ eventName: 'Cookout', guests: 10, foodPlan: { foodLow: 100, foodHigh: 200, guests: 10, list, got } });

test('a named line answers with its amount and bought state', () => {
  const r = answerPlanQuestion('Do I have enough chicken', ctx());
  expect(r.matched).toBe(true);
  expect(r.answer).toMatch(/5 lbs of chicken/);
  expect(r.answer).toMatch(/isn’t marked bought/);
  expect(answerPlanQuestion('how much ice?', ctx({ p_ice: true })).answer).toMatch(/marked it bought/);
});

test('the line whose name the question uses most wins', () => {
  expect(answerPlanQuestion('enough burger buns?', ctx()).answer).toMatch(/25 buns/);
  expect(answerPlanQuestion('enough burgers?', ctx()).answer).toMatch(/burger patties/);
});

test('a loose word alone names no line, and money about a line is still declined', () => {
  expect(answerPlanQuestion('is it dry out?', ctx()).matched).toBe(false);
  expect(answerPlanQuestion('will $200 cover the chicken?', { ...ctx(), money: { expected: 300 } }).matched).toBe(false);
});
