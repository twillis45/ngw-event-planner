// 3.s3 (audit batch 9): the line under a step is that step's own. Measured 1/1/2027: a new plan asked "Add your address."
// with "Expected costs are $1,504 over your budget." directly under it. The overspend is on Your money and its part row.
import { heroStatusLine } from '../heroStatusLine';

const fmt = (n) => `$${n}`;

test('under a step that is not about the budget, the overspend is not given as its reason', () => {
  // Nothing, and not the calm "On track" line either.
  expect(heroStatusLine({ heroHasStep: true, overBy: 1504, fmt })).toEqual({ text: null });
  expect(heroStatusLine({ heroHasStep: true, overBy: 1504, compressed: true, fmt }).text).toBe('The date is close.');
});

test('with no step on the card the overspend is still said', () => {
  expect(heroStatusLine({ overBy: 1504, fmt }).text).toBe('Expected costs are $1504 over your budget.');
});

