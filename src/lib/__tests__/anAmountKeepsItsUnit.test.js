// NT9: a figure the plan holds per head is not passed off as a total, or the reverse.
import { groundingCheck } from '../orchestrator';

const held = (result) => [{ ok: true, result }];
const PER = [
  { line: '$50 a head' }, { line: 'about $40–50 a head' }, { line: '$50–$90/guest at national baseline' },
  { perHead: 50 }, { costUnit: 'per guest', baseRange: [50, 90] },
];
const TOTAL = [{ total: 50 }, { line: '$50 in total' }, { expected: 50 }];

test.each(PER)('held per head (%j): "total" is refused, "a head" passes', (r) => {
  expect(groundingCheck('It is $50 total.', held(r)).ungrounded).toEqual(['50']);
  expect(groundingCheck('The total comes to $50.', held(r)).ok).toBe(false);
  for (const said of ['$50 a head', '$50 per person', '$50/guest', '$50']) expect(groundingCheck(`It is ${said}.`, held(r)).ok).toBe(true);
});

test.each(TOTAL)('held as a total (%j): "a head" is refused, "total" passes', (r) => {
  expect(groundingCheck('It is $50 a head.', held(r)).ungrounded).toEqual(['50']);
  expect(groundingCheck('It is $50 total.', held(r)).ok).toBe(true);
});

test('held both ways, both pass; her own question counts', () => {
  const both = held({ perHead: 50, total: 50 });
  expect(groundingCheck('$50 a head, $50 total', both).ok).toBe(true);
  expect(groundingCheck('Yes, $50 a head works.', [], 'Is $50 a head ok?').ok).toBe(true);
});
