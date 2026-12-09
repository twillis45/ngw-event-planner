// ─── THE DAY DIAL (P2, owner-approved 12/8/2026) ─────────────────────────────
// The ring is the run of show in order; one dot is lit (the walk-through's own
// index); ticked moments read done, passed-and-unticked read behind on the live
// day only, untimed moments read penciled. Behind ?neu=1 only.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { dialDots } from '../src/neuMode.js';

const ros = [
  { id: 'a', time: '10:00', segment: 'Bake the mac & cheese' },
  { id: 'b', time: '11:00', segment: 'Drinks into coolers' },
  { id: 'c', time: '15:00', segment: 'Doors' },
  { id: 'd', segment: 'Toast' },
];
const minsOf = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

describe('dialDots', () => {
  it('one dot per moment, the first at the top, exactly one lit', () => {
    const d = dialDots(ros, { active: 2 });
    expect(d).toHaveLength(4);
    expect(d[0].x).toBeCloseTo(50); expect(d[0].y).toBeCloseTo(8);
    expect(d.filter((x) => x.state === 'active').map((x) => x.id)).toEqual(['c']);
  });
  it('done from the day’s ledger; behind only on the live day; untimed is penciled', () => {
    const live = dialDots(ros, { active: 2, done: { a: true }, nowMin: 12 * 60, minsOf, live: true });
    expect(live.map((x) => x.state)).toEqual(['done', 'behind', 'active', 'penciled']);
    const before = dialDots(ros, { active: 2, done: { a: true }, nowMin: 12 * 60, minsOf, live: false });
    expect(before[1].state).toBe('open');
  });
  it('the Day page draws it only behind the flag', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'DayPage.jsx'), 'utf8');
    expect(src).toMatch(/\{neuOn\([^)]*\) && \(\s*<NeuDayDial/);
  });
});
