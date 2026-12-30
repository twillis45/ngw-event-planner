// GAPS-workflow #1 (owner approved 12/29/2026): a share is asked about, never saved as the whole budget.
import { test, expect } from 'vitest';
import { parseSmartEventText } from '@app/lib/smartParseEvent';
import { moneyQuestion, heardRows } from '../src/createRows.js';

const parsed = parseSmartEventText('Reunion for 60, everyone pays $40', { now: new Date(2026, 11, 30, 12) });

test('the question, and what each answer sets', () => {
  expect(moneyQuestion(parsed.moneyAsk, 60)).toEqual({
    heading: 'Is $40 the whole budget, or each person’s share?',
    answers: [{ label: 'The whole budget', budget: 40 }, { label: 'Each person’s share, $2,400 in all', budget: 2400, each: true }],
  });
  expect(moneyQuestion(null, 60)).toBe(null);
  // No count of hers: no total is named, and none is guessed.
  expect(moneyQuestion(parsed.moneyAsk, null).answers[1]).toEqual({ label: 'Each person’s share', budget: null, each: true });
});

test('the Budget row says it is open until she answers', () => {
  const row = (over) => heardRows({ parsed, ...over }).find((r) => r.key === 'budget');
  expect(row({})).toMatchObject({ value: '$40 · in all, or each?', unset: true });
  expect(row({ shareEach: true })).toMatchObject({ value: '$40 each', unset: true });
  expect(row({ fBudget: 2400, effBudget: 2400 })).toMatchObject({ value: '$2,400', unset: false });
});
