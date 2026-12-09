// ─── THE CALENDAR RAIL (P3 = concept C4, owner-approved 12/8/2026) ───────────
// One rail, distance is time: done is one bead, today wears the LED, each
// coming day with a step is a bead with its first step, the day is lit; nearer
// days get more room; beads never overlap. Behind ?neu=1 only.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { railBeads } from '../src/neuMode.js';

const items = [
  { date: '2026-12-01', kind: 'task', label: 'Pick the date', done: true },
  { date: '2026-12-05', kind: 'task', label: 'Late one', done: false },
  { date: '2026-12-09', kind: 'task', label: 'Shop supplies', done: false },
  { date: '2026-12-10', kind: 'task', label: 'Prep sides', done: false },
  { date: '2026-12-10', kind: 'task', label: 'Ice', done: false },
  { date: '2026-12-12', kind: 'event', label: 'Cookout' },
];

describe('railBeads', () => {
  it('done, today (with what is late), each coming day, the day — in order', () => {
    const b = railBeads(items, '2026-12-09', '2026-12-12');
    expect(b.map((x) => x.kind)).toEqual(['done', 'today', 'open', 'day']);
    expect(b[1]).toMatchObject({ count: 1, late: 1, first: 'Shop supplies' });
    expect(b[2]).toMatchObject({ date: '2026-12-10', count: 2, first: 'Prep sides' });
    expect(b[3].t).toBe(1);
  });
  it('nearer days get more room, and no two beads touch', () => {
    const b = railBeads(items, '2026-12-09', '2026-12-12');
    for (let k = 1; k < b.length; k++) expect(b[k].t - b[k - 1].t).toBeGreaterThanOrEqual(0.069);
    expect(b[2].t).toBeGreaterThan(0.5); // one day of three is sqrt(1/3) ≈ 0.64 of the way, not 0.33
  });
  it('the Calendar draws it only behind the flag', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'CalendarSheet.jsx'), 'utf8');
    expect(src).toMatch(/\{neuOn\([^)]*\) && \(\s*<NeuCalendarRail/);
  });
});
