// THE SHELL'S LISTS IN THE WAVE 1 FRAME (owner, 12/1/2026: renders
// https://claude.ai/artifact/JzxnFWZS9CzmmTnh1VdAZS, "go with recommendations").
// The plan switcher says when each plan is in words ("in 11 days", not "in
// 11d"); Search lists places before plans, so Enter on an empty field opens a
// place; and ↑ ↓ walk the results. The rules live in src/shellLists.js, read here.
import { describe, it, expect } from 'vitest';
import { whenLabel, searchResults, stepIndex } from '../src/shellLists.js';
import { PART_NAME } from '../e2e/partNames.mjs';

describe('when a plan is, in words', () => {
  it('says days in full', () => {
    expect(whenLabel(11)).toBe('in 11 days');
    expect(whenLabel(-6)).toBe('6 days ago');
    expect(whenLabel(2)).toBe('in 2 days');
  });
  it('names today, tomorrow and yesterday', () => {
    expect(whenLabel(0)).toBe('Today');
    expect(whenLabel(1)).toBe('Tomorrow');
    expect(whenLabel(-1)).toBe('Yesterday');
  });
  it('says plainly when there is no date', () => {
    expect(whenLabel(null)).toBe('No date yet');
    expect(whenLabel(undefined)).toBe('No date yet');
  });
});

const PLANS = [
  { kind: 'event', id: 'a', label: 'Holiday open house', sub: 'Holiday Party · Home' },
  { kind: 'event', id: 'b', label: 'Food truck rally', sub: 'Festival · Lot 4' },
];
const PLACES = [
  { kind: 'go', label: 'Budget', sub: 'budget' },
  { kind: 'go', label: PART_NAME.food, sub: 'menu, shopping, supplies, rentals, the spread' },
];

describe('Search lists places before plans', () => {
  it('an empty field: every place, then every plan, places first', () => {
    const r = searchResults({ plans: PLANS, places: PLACES, q: '' });
    expect(r.all.map((x) => x.label)).toEqual(['Budget', PART_NAME.food, 'Holiday open house', 'Food truck rally']);
    expect(r.places).toHaveLength(2);
    expect(r.plans).toHaveLength(2);
  });
  it('Enter on an empty field opens a place', () => {
    expect(searchResults({ plans: PLANS, places: PLACES, q: '' }).all[0].kind).toBe('go');
  });
  it('filters on name and sub-line, either case, places still first', () => {
    const r = searchResults({ plans: PLANS, places: PLACES, q: 'FOOD' });
    expect(r.all.map((x) => x.label)).toEqual([PART_NAME.food, 'Food truck rally']);
    expect(searchResults({ plans: PLANS, places: PLACES, q: 'lot 4' }).all.map((x) => x.label)).toEqual(['Food truck rally']);
  });
  it('keeps the cap of 40 results', () => {
    const many = Array.from({ length: 60 }, (_, i) => ({ kind: 'event', id: 'p' + i, label: 'Plan ' + i }));
    const r = searchResults({ plans: many, places: PLACES, q: '' });
    expect(r.all).toHaveLength(40);
    expect(r.places).toHaveLength(2);
    expect(r.plans).toHaveLength(38);
  });
  it('nothing matches: no results', () => {
    expect(searchResults({ plans: PLANS, places: PLACES, q: 'zzz' }).all).toEqual([]);
  });
});

describe('↑ ↓ walk the results', () => {
  it('down and up move one, and wrap at the ends', () => {
    expect(stepIndex(0, 4, 'ArrowDown')).toBe(1);
    expect(stepIndex(3, 4, 'ArrowDown')).toBe(0);
    expect(stepIndex(0, 4, 'ArrowUp')).toBe(3);
    expect(stepIndex(2, 4, 'ArrowUp')).toBe(1);
  });
  it('other keys and an empty list leave it where it is', () => {
    expect(stepIndex(2, 4, 'Enter')).toBe(2);
    expect(stepIndex(0, 0, 'ArrowDown')).toBe(0);
  });
});
