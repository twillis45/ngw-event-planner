// CRABS FOR YOUR PICKERS — one kid-aware need, used everywhere (owner, 12/5/2026).
//
// The crab sheet held two need numbers for one order. The coverage chip divided the
// order by RAW pickers (18 × 4 = 72, kids ignored), while recommendCrabOrder counted
// each kid at 0.4 of an adult (16.2 × 4 ≈ 65). Neither used the sourced kid figure
// crabServing already carries: crabsPerChild() = 2, the top of Cameron's under-10
// range. Now: need = adults × crabsPerPicker(size) + kids × crabsPerChild(), and the
// status, the gap, the fix, the recommendation and the food row all read it.
//
// Kids among pickers come from the host's "Kids picking" number (crabPlan.kidsPicking),
// clamped to 0..pickers. Unset, they fall back to the old estimate: the event's kids
// in proportion to pickers ÷ guests.
//
// Fake data only: 30 guests, 5 kids, 18 pickers.

import { buildCrabPlan, recommendCrabOrder } from '../crabPlan';
import { crabsPerPicker, crabsPerChild } from '../crabServing';

const half = { id: 'h', size: 'large', unit: 'half_bushel', quantity: 1, estimatedCountPerUnit: 36 };
const bushel66 = { id: 'b', size: 'large', unit: 'bushel', quantity: 1, estimatedCountPerUnit: 66 };
const ev = (cp, over = {}) => ({
  id: 'e-kids', type: 'Crab Feast', guestMode: 'count', guestEstimate: 30, kidsCount: 5,
  crabPlan: { crabEatingHeadcount: 18, lines: [bushel66], ...cp }, ...over,
});

test('the sources: 4 per adult picker for large crabs, 2 per kid', () => {
  expect(crabsPerPicker('large')).toBe(4);
  expect(crabsPerChild()).toBe(2);
});

describe('need = adults × 4 + kids × 2 (the v6 table)', () => {
  test.each([
    [0, 72, '18 pickers × about 4 each = about 72 crabs'],
    [3, 66, '15 adults × about 4 + 3 kids × about 2 = about 66 crabs'],
    [6, 60, '12 adults × about 4 + 6 kids × about 2 = about 60 crabs'],
  ])('%i kids among 18 pickers need %i crabs', (kids, need, copy) => {
    const p = buildCrabPlan(ev({ kidsPicking: kids }));
    expect(p.kidsPicking).toBe(kids);
    expect(p.crabsNeeded).toBe(need);
    expect(p.needCopy).toBe(copy);
  });

  test('one kid reads "1 kid", one adult "1 adult"', () => {
    const p = buildCrabPlan(ev({ crabEatingHeadcount: 2, kidsPicking: 1 }));
    expect(p.needCopy).toBe('1 adult × about 4 + 1 kid × about 2 = about 6 crabs');
  });
});

describe('kidsPicking: the host number, clamped, else the estimate', () => {
  test('unset falls back to the estimate: round(5 kids × 18 pickers ÷ 30 guests) = 3', () => {
    const p = buildCrabPlan(ev({}));
    expect(p.kidsPicking).toBe(3);
    expect(p.kidsPickingBasis).toBe('estimate');
    expect(p.crabsNeeded).toBe(66);
  });

  test('a host number wins, even 0 when the event has kids', () => {
    const p = buildCrabPlan(ev({ kidsPicking: 0 }));
    expect(p.kidsPicking).toBe(0);
    expect(p.kidsPickingBasis).toBe('host');
    expect(p.crabsNeeded).toBe(72);
  });

  test('more kids than pickers clamps to the picker count; a negative clamps to 0', () => {
    expect(buildCrabPlan(ev({ kidsPicking: 25 })).kidsPicking).toBe(18);
    expect(buildCrabPlan(ev({ kidsPicking: 25 })).crabsNeeded).toBe(36);
    expect(buildCrabPlan(ev({ kidsPicking: -2 })).kidsPicking).toBe(0);
  });

  test('a value that is not a number is ignored, not read as 0', () => {
    const p = buildCrabPlan(ev({ kidsPicking: 'lots' }));
    expect(p.kidsPicking).toBe(3);
    expect(p.kidsPickingBasis).toBe('estimate');
  });

  test('no kids on the event and no host number: 0 kids', () => {
    expect(buildCrabPlan(ev({}, { kidsCount: 0 })).kidsPicking).toBe(0);
  });
});

describe('status, gap and fix all read that one need', () => {
  test('short: ½ bushel (36) against 66 is Under, short about 30, and a half bushel covers it', () => {
    const p = buildCrabPlan(ev({ kidsPicking: 3, lines: [half] }));
    expect(p.coverageStatus).toBe('under');
    expect(p.gapCopy).toBe('Short about 30');
    expect(p.fixCopy).toBe('≈ 1 half bushel of large covers it');
  });

  test.each([
    [0, 'About right, 6 short'],
    [3, 'About right'],
    [6, 'About right, 6 extra'],
  ])('a 66-crab order with %i kids is on target: "%s"', (kids, gap) => {
    const p = buildCrabPlan(ev({ kidsPicking: kids }));
    expect(p.coverageStatus).toBe('covered');
    expect(p.gapCopy).toBe(gap);
    expect(p.fixCopy).toBeNull();
  });

  test('extra: 66 crabs for 6 pickers with 1 kid (need 22) is about 44 extra', () => {
    const p = buildCrabPlan(ev({ crabEatingHeadcount: 6, kidsPicking: 1 }));
    expect(p.crabsNeeded).toBe(22);
    expect(p.coverageStatus).toBe('extra');
    expect(p.gapCopy).toBe('About 44 extra');
  });

  test('thresholds are order ÷ need: below 0.9 under, up to 1.5 covered, above extra', () => {
    const at = (n) => buildCrabPlan(ev({ kidsPicking: 6, lines: [{ ...bushel66, estimatedCountPerUnit: n }] })).coverageStatus; // need 60
    expect(at(53)).toBe('under');
    expect(at(54)).toBe('covered');
    expect(at(90)).toBe('covered');
    expect(at(91)).toBe('extra');
  });

  test('per picker stays order ÷ pickers, and the under copy no longer adds "Add more…"', () => {
    const p = buildCrabPlan(ev({ kidsPicking: 3, lines: [half] }));
    expect(p.coveredCrabsPerPerson).toBe(2);
    expect(p.coverageCopy).not.toMatch(/Add more/);
  });
});

describe('the recommendation and the food row size to the same need', () => {
  test('recommendCrabOrder plans for 66, not 16.2 × 4 ≈ 65', () => {
    const r = recommendCrabOrder(ev({ kidsPicking: 3, lines: [] }));
    expect(Math.round(r.effectivePickers * r.targetCrabsPerPerson)).toBe(66);
    expect(r.note).toMatch(/kids eat less/i);
    expect(r.note).toMatch(/about 2 crabs each/);
    expect(r.note).not.toMatch(/40%/);
  });

  test('effectivePickerCount × the target is the need (the food row reads it)', () => {
    const p = buildCrabPlan(ev({ kidsPicking: 3 }));
    expect(p.effectivePickerCount * p.targetCrabsPerPerson).toBeCloseTo(66, 6);
  });
});
