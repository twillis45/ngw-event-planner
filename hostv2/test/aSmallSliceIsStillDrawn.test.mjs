// ─── THE SMALL SLICE RULE, THE PURE PART (owner 12/15/2026: "graph can't be represented with the slices this small") ───
// sliceExtents lifts every slice with something in it to the floor, takes the lift from the larger slices in proportion,
// and keeps the total extent exactly where it was. docs/audits/2026-12-15_SMALL_SLICES.md. Red-proof: set SLICE_FLOOR to 0.
import { describe, it, expect } from 'vitest';
import { sliceExtents } from '../../src/lib/sliceFloor.js';

const sum = (a) => a.reduce((n, x) => n + x, 0);
const near = (a, b) => Math.abs(a - b) < 1e-9;

describe('a small slice is still drawn', () => {
  it('a $25 line on a $12,000 plan is the floor, not half a pixel', () => {
    const out = sliceExtents([9000, 2000, 975, 25], 12000, 100);
    expect(out[3]).toBeGreaterThanOrEqual(2 - 1e-9);
    expect(near(out[3], 2)).toBe(true);
  });
  it('the slices add up to the true total extent, whatever was lifted', () => {
    for (const [vals, scale] of [[[9000, 2000, 975, 25], 12000], [[9000, 2000, ...Array.from({ length: 12 }, (_, i) => 20 + i * 5)], 12000], [[1800, 600, 12], 1000], [[5800, 100, 40, 25], 6000]]) {
      const out = sliceExtents(vals, scale, 100);
      expect(near(sum(out), (sum(vals) / Math.max(scale, sum(vals))) * 100), JSON.stringify(vals)).toBe(true);
    }
  });
  it('twelve small lines each get the floor and the big ones give it up in proportion', () => {
    const vals = [9000, 2000, ...Array.from({ length: 12 }, (_, i) => 20 + i * 5)];
    const out = sliceExtents(vals, 12000, 100);
    out.forEach((x) => expect(x).toBeGreaterThanOrEqual(2 - 1e-9));
    expect(out[0] / out[1]).toBeCloseTo(9000 / 2000, 5);
  });
  it('normal data is untouched: no slice under the floor means the true shares', () => {
    const vals = [500, 500, 500, 500];
    expect(sliceExtents(vals, 2000, 100)).toEqual([25, 25, 25, 25]);
    expect(sliceExtents([3000], 3000, 100)).toEqual([100]);
  });
  it('zero, negative and junk are not slices', () => {
    const out = sliceExtents([2000, 0, -50, NaN, 800], 3000, 100);
    expect(out[1]).toBe(0); expect(out[2]).toBe(0); expect(out[3]).toBe(0);
    expect(near(sum(out), (2800 / 3000) * 100)).toBe(true);
  });
  it('a slice never falls under the floor because another was lifted', () => {
    const out = sliceExtents([100, 60, 55, 1], 1000, 100);
    out.forEach((x) => expect(x).toBeGreaterThanOrEqual(2 - 1e-9));
  });
  it('over its scale it is still the true total: slices past the scale are not squeezed', () => {
    const out = sliceExtents([1800, 600, 12], 1000, 100);
    expect(near(sum(out), 100)).toBe(true);
  });
});

import { moneyBar, moneyFigures } from '../../src/lib/moneyFigures.js';
import { ringGradient } from '../src/NeuGuestsPair.jsx';

describe('the money bar and the guest ring read the same rule', () => {
  it('a $25 spent of a $12,000 budget is a visible part of the bar, and the parts still add to expected over the scale', () => {
    const mf = moneyFigures({ planned: 12000, expected: 6025, committed: 6025, spent: 25 });
    const bar = moneyBar(mf);
    const spent = bar.segments.find((g) => g.key === 'spent');
    expect(spent.pct, 'drawn at the floor').toBeGreaterThanOrEqual(2 - 1e-9);
    expect(spent.amount, 'the amount is still the real one').toBe(25);
    expect(near(bar.segments.reduce((n, g) => n + g.pct, 0), (6025 / 12000) * 100)).toBe(true);
  });
  it('one guest who cannot come, of 200, is an arc on the ring, not a hole in the gradient', () => {
    const arcs = (css) => [...css.matchAll(/var\(--neu-c-faint\) ([\d.]+)deg ([\d.]+)deg/g)].map((m) => Number(m[2]) - Number(m[1]));
    const g = ringGradient({ yes: 150, maybe: 20, pending: 29, no: 1 }, 200);
    const no = arcs(g);
    expect(no.length, 'the faint arc is in the gradient').toBe(1);
    expect(no[0], 'and it is wider than zero').toBeGreaterThan(3);
  });
});
