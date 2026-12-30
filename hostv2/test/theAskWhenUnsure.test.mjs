// Owner 12/30/2026: ask when unsure; "Planning around 30, the usual for a cookout".
import { test, expect } from 'vitest';
import { planQuestions, planLine, heardRows } from '../src/createRows.js';
import { HOST_TYPES, parseSmartEventText } from '@app/lib/smartParseEvent';

test('the two questions, in her words', () => {
  expect(planQuestions('Our wedding June 12, brunch June 13 for 30')).toEqual([{ key: 'plan', heading: 'Which are you planning: the wedding or the brunch?',
    answers: [{ label: 'The wedding', value: 'wedding' }, { label: 'The brunch', value: 'brunch' }] }]);
  expect(planQuestions('Wedding June 12, rehearsal dinner June 11, brunch Sunday')[0].heading)
    .toBe('Which are you planning: the wedding, the rehearsal dinner, or the brunch?');
  expect(planQuestions('My mom passed, small party at the house')).toEqual([{ key: 'memorial', heading: 'Is this a memorial?',
    answers: [{ label: 'Yes', value: true }, { label: 'No', value: false }] }]);
  expect(planQuestions('Cookout Saturday for 30')).toEqual([]);
});

test('the usual count reads as a sentence, for every occasion', () => {
  expect(planLine('The Cookout', 30, true)).toBe('Planning around 30, the usual for a cookout');
  expect(planLine('The Cookout', 30, false)).toBe('Planning around 30');
  for (const type of HOST_TYPES) {
    const rows = heardRows({ parsed: parseSmartEventText(''), effType: type, effGuests: 30 });
    expect(planLine(type, 30, true) + rows.find((r) => r.key === 'count').value).not.toMatch(/\bthe the\b|\ba the\b/i);
  }
});
