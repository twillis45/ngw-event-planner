// ─── PINCH TO MONTHS (canvas CA3; owner's list 12/9/2026, item 4) ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { railMonths } from '../src/neuMode.js';

const RAIL = fs.readFileSync(path.join(__dirname, '..', 'src', 'NeuCalendarRail.jsx'), 'utf8');

describe('the calendar rail folds to months', () => {
  it('groups the plan into weeks under their months; counts, done, this week and the day come from the items', () => {
    const items = [
      { date: '2026-11-21', label: 'Name the grill master', done: true },
      { date: '2026-11-30', label: 'A', done: true }, { date: '2026-12-01', label: 'B', done: true }, { date: '2026-12-02', label: 'C', done: true },
      { date: '2026-12-09', label: 'D', done: false }, { date: '2026-12-10', label: 'E', done: false },
      { date: '2026-12-12', label: 'F', done: false },
    ];
    const g = railMonths(items, '2026-12-09', '2026-12-12');
    expect(g.map((x) => x.month)).toEqual(['November', 'December']);
    const nov = g[0].weeks;
    expect(nov[0]).toMatchObject({ from: '2026-11-21', to: '2026-11-21', count: 1, done: true });
    expect(nov[1]).toMatchObject({ from: '2026-11-30', to: '2026-12-02', count: 3, done: true });
    const dec = g[1].weeks;
    expect(dec[0]).toMatchObject({ from: '2026-12-09', to: '2026-12-10', count: 2, isNow: true, isDay: false });
    expect(dec[1]).toMatchObject({ from: '2026-12-12', to: '2026-12-12', count: 1, isDay: true });
  });
  it('a pinch in folds, a spread unfolds, and a key does the same for one finger', () => {
    expect(RAIL).toContain('if (r < 0.8 && !months) { setMonths(true);');
    expect(RAIL).toContain('else if (r > 1.25 && months) { setMonths(false);');
    expect(RAIL).toContain("{months ? 'Days' : 'Months'}</button>");
    expect(RAIL).toContain('if (monthsEl) return monthsEl;');   // after every hook
  });
});
