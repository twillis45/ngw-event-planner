// WHICH DAY (owner, 12/25/2026): the approved words, the Date row's two values, and when an answer stops counting.
// Clocks are passed in. All sentences are invented.
import { test, expect } from 'vitest';
import { parseSmartEventText } from '@app/lib/smartParseEvent';
import { dayQuestion, dayAnswerFor, dayAnswerKey, heardRows } from '../src/createRows.js';

const NOW = new Date(2026, 11, 25, 12);
const parse = (s) => parseSmartEventText(s, { now: NOW });

test('the words, the typed date first', () => {
  const q = dayQuestion(parse('Sunday brunch Dec 30 for 12').weekdayClash, NOW);
  expect(q).toEqual({
    heading: 'Which day is it?',
    reason: 'You said Sunday, but Dec 30 is a Wednesday.',
    days: [{ iso: '2026-12-30', label: 'Wednesday, Dec 30' }, { iso: '2026-12-27', label: 'Sunday, Dec 27' }],
  });
});

test('a date outside this year: every date in the question carries the year', () => {
  const q = dayQuestion(parse('Saturday dinner Dec 24').weekdayClash, NOW);
  expect(q.reason).toBe('You said Saturday, but Dec 24, 2027 is a Friday.');
  expect(q.days.map((d) => d.label)).toEqual(['Friday, Dec 24, 2027', 'Saturday, Dec 25, 2027']);
});

test('the Date row: "which day?" while open, the day with its weekday once answered or skipped', () => {
  const parsed = parse('Sunday brunch Dec 30');
  const row = (over) => heardRows({ parsed, effDate: parsed.date, ...over }).find((r) => r.key === 'date');
  expect(row({ dayAsked: true })).toMatchObject({ value: 'Wed, Dec 30 · which day?', unset: true, edit: 'date' });
  expect(row({})).toMatchObject({ value: 'Wed, Dec 30', unset: false });
  expect(row({ effDate: '2026-12-27' }).value).toBe('Sun, Dec 27');
});

test('an answer counts only while the typed date and weekday are the ones it answered', () => {
  const answer = { key: dayAnswerKey(parse('Sunday brunch Dec 30')), date: '2026-12-27' };
  expect(dayAnswerFor(answer, parse('Sunday brunch Dec 30 for 12'))).toBe('2026-12-27');   // other words changed
  expect(dayAnswerFor(answer, parse('Sunday brunch Dec 31'))).toBe('');                    // the typed date changed
  expect(dayAnswerFor(answer, parse('Saturday brunch Dec 30'))).toBe('');                  // the weekday changed
  expect(dayAnswerFor(answer, parse('Sunday brunch Dec 27'))).toBe('');                    // nothing to ask any more
  expect(dayAnswerFor(null, parse('brunch Dec 30'))).toBe('');
});
