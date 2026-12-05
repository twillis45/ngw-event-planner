/** @jest-environment node */
// WHAT'S DIFFERENT, BEFORE SHE CHOOSES (coordinator for the owner, 12/3/2026,
// "the What changed line … is what lets her choose safely"). When this plan was
// changed on another device, the choice says which parts of the plan differ
// between her copy and the other device's, in her words, not a full diff. What
// each device recomputes for itself (lib/api/events RECOMPUTED) is never a part.
import { whatDiffers, whatDiffersLine } from '../conflictSummary';

const BASE = {
  id: 'e1', name: 'Supper at ours', date: '2026-12-23', startTime: '18:00', venueAddress: '12 Elm St',
  guests: [{ id: 'g1', name: 'Ryan' }], timeline: [{ id: 't1', task: 'Buy candles', done: false }], totalBudget: 400,
};

test('the parts that differ, in a fixed order and in her words', () => {
  const theirs = { ...BASE, guests: [{ id: 'g1', name: 'Ryan Moore' }], date: '2026-12-24', checklistCount: { done: 3, total: 9 } };
  expect(whatDiffers(BASE, theirs)).toEqual(['the guest list', 'the date and time']);
  expect(whatDiffersLine(BASE, theirs)).toBe('What’s different: the guest list, and the date and time.');
});

test('one part, and anything unnamed as "other details"', () => {
  expect(whatDiffersLine(BASE, { ...BASE, venueAddress: '14 Elm St' })).toBe('What’s different: the place.');
  expect(whatDiffers(BASE, { ...BASE, kidsPolicy: 'adults_only' })).toEqual(['other details']);
});

test('what each device recomputes, and key order, are not differences', () => {
  expect(whatDiffers({ ...BASE, checklistCount: { done: 1, total: 9 }, calendarFeed: [1] }, { ...BASE, checklistCount: { done: 2, total: 9 } })).toEqual([]);
  expect(whatDiffersLine(BASE, { ...BASE })).toBeNull();
});

test('no copy to compare: no line', () => {
  expect(whatDiffersLine(BASE, null)).toBeNull();
});

// ─── A MERGE THAT KEPT ONE SIDE IS SAID (review of #492, 12/5/2026) ─────────
import { bothChangedLine } from '../conflictSummary';
test('the parts both devices changed, in her words', () => {
  expect(bothChangedLine(['name'])).toBe('The name also changed on another device at the same time. Check that it’s right.');
  expect(bothChangedLine(['venue', 'vendors.v1', 'foodLocked.cake', 'checklistCount'])).toBe('The place, the food, and who you’re hiring also changed on another device at the same time. Check that they’re right.');
  expect(bothChangedLine(['calendarFeed'])).toBeNull();
  expect(bothChangedLine([])).toBeNull();
});

// A guest's reply both devices changed takes the other device's value; the
// host is told which, with both values (second review of #492, 12/5/2026).
import { repliesChangedLine } from '../conflictSummary';
test('a reply both devices changed is said with the guest’s name and both values', () => {
  expect(repliesChangedLine([{ guestId: 'g1', name: 'Avery Stone', field: 'rsvp', mine: 'Maybe', theirs: 'No' }]))
    .toBe('Avery Stone’s RSVP is “No” from another device. You had “Maybe.”');
  expect(repliesChangedLine([{ guestId: 'g1', name: 'Avery Stone', field: 'plusOne', mine: true, theirs: null }]))
    .toBe('Avery Stone’s plus-one is blank from another device. You had “yes.”');
  expect(repliesChangedLine([
    { guestId: 'g1', name: 'Avery Stone', field: 'meal', mine: 'Fish', theirs: 'Chicken' },
    { guestId: 'g2', name: null, field: 'rsvp', mine: 'Yes', theirs: 'No' },
    { guestId: 'g3', name: 'Kim', field: 'note', mine: 'a', theirs: 'b' },
  ])).toBe('Avery Stone’s meal is “Chicken” from another device. You had “Fish.” A guest’s RSVP is “No” from another device. You had “Yes.” Kim’s note is “b” from another device. You had “a.”');
  expect(repliesChangedLine([])).toBeNull();
  expect(repliesChangedLine(undefined)).toBeNull();
});

import { answeredAgainLine } from '../conflictSummary';
test('a reply that landed after the notice is kept, and said', () => {
  expect(answeredAgainLine([{ guestId: 'g1', name: 'Avery Stone', field: 'rsvp' }])).toBe('Avery Stone answered again since then, so their new answer stays.');
  expect(answeredAgainLine([{ guestId: 'g1', name: 'Avery Stone', field: 'rsvp' }, { guestId: 'g1', name: 'Avery Stone', field: 'meal' }, { guestId: 'g2', name: 'Kim', field: 'rsvp' }]))
    .toBe('Avery Stone and Kim answered again since then, so their new answers stay.');
  expect(answeredAgainLine([])).toBeNull();
});
