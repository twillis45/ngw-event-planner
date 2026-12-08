// ─── HOW LATE A ROW IS, SAID ONCE (owner, 12/8/2026) ─────────────────────────
// "4 days late" comes from the real due date and today (calendarLate.js); the
// most overdue row leads; Today shows two late rows and "N more late", and the
// rest open in place. One helper serves Today, Week and Month.
import { describe, it, expect } from 'vitest';
import { daysLate, lateWords, sortMostLate, lateView, moreLateWords, LATE_SHOWN } from '../src/calendarLate.js';

describe('days late', () => {
  it('counts whole days from the due date to today', () => {
    expect(daysLate('2026-12-04', '2026-12-08')).toBe(4);
    expect(daysLate('2026-12-07', '2026-12-08')).toBe(1);
    expect(daysLate('2026-11-30', '2026-12-08')).toBe(8);
  });
  it('holds across a month, a year and the daylight-time change', () => {
    expect(daysLate('2026-12-30', '2027-01-02')).toBe(3);
    expect(daysLate('2026-03-07', '2026-03-09')).toBe(2);
    expect(daysLate('2026-11-01', '2026-11-03')).toBe(2);
  });
  it('is 0 for today, the future, and a missing date (nothing invented)', () => {
    expect(daysLate('2026-12-08', '2026-12-08')).toBe(0);
    expect(daysLate('2026-12-09', '2026-12-08')).toBe(0);
    expect(daysLate('', '2026-12-08')).toBe(0);
    expect(daysLate(undefined, '2026-12-08')).toBe(0);
    expect(daysLate('not a date', '2026-12-08')).toBe(0);
  });
});

describe('the words', () => {
  it('says 1 day late (singular) and N days late (plural)', () => {
    expect(lateWords(1)).toBe('1 day late');
    expect(lateWords(2)).toBe('2 days late');
    expect(lateWords(4)).toBe('4 days late');
  });
  it('keeps "Overdue" for a late-flagged row whose date is not past', () => {
    expect(lateWords(0)).toBe('Overdue');
  });
  it('says the fold row in the owner’s words', () => {
    expect(moreLateWords(3)).toBe('3 more late');
  });
});

describe('order', () => {
  const rows = [
    { id: 'c', date: '2026-12-06' }, { id: 'a', date: '2026-12-02' },
    { id: 'd', date: '2026-12-07' }, { id: 'b', date: '2026-12-06' },
  ];
  it('puts the most overdue first', () => {
    expect(sortMostLate(rows).map((r) => r.id)).toEqual(['a', 'c', 'b', 'd']);
  });
  it('keeps the plan’s order inside one day, and does not change the input', () => {
    const copy = rows.map((r) => r.id);
    sortMostLate(rows);
    expect(rows.map((r) => r.id)).toEqual(copy);
    expect(sortMostLate(rows).filter((r) => r.date === '2026-12-06').map((r) => r.id)).toEqual(['c', 'b']);
  });
  it('is safe on nothing', () => {
    expect(sortMostLate(null)).toEqual([]);
  });
});

describe('the fold on Today', () => {
  const five = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id }));
  it('shows the two most overdue and counts the rest', () => {
    expect(LATE_SHOWN).toBe(2);
    const v = lateView(five, false);
    expect(v.shown.map((r) => r.id)).toEqual(['a', 'b']);
    expect(v.hidden).toBe(3);
    expect(v.fold).toBe(true);
  });
  it('opens in place: every row, nothing hidden', () => {
    const v = lateView(five, true);
    expect(v.shown).toHaveLength(5);
    expect(v.hidden).toBe(0);
    expect(v.fold).toBe(true);   // the row stays, to fold it again
  });
  it('has no fold at two or fewer', () => {
    expect(lateView(five.slice(0, 2), false)).toMatchObject({ hidden: 0, fold: false });
    expect(lateView([], false)).toMatchObject({ shown: [], hidden: 0, fold: false });
  });
});
