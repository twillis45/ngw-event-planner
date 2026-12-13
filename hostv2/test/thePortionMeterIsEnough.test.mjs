// ─── W15 · IS IT ENOUGH? THE PORTION METER (canvas W15, ?neu=1) ─────────────────────────────────────────────────
// The opened line draws its amount against the aim: a fill for the host's amount, a notch at the plan's aim, and
// one sentence saying what that is a guest and what it means. Pure; the sheet only draws what this returns.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { portionMeter, noAimLine } from '../../src/lib/portionMeter.js';

const ribs = { qty: 10, baseQty: 6, unit: 'lbs', qtyOverridden: true };

describe('portionMeter', () => {
  it('says what a guest gets, the aim, and that more than the aim is plenty', () => {
    const m = portionMeter(ribs, 12);
    expect(m).not.toBeNull();
    expect(m.aim).toBe('aim 6 lb');
    expect(m.line).toBe('About 0.83 lb a guest. The aim is ½ lb a guest for 12, so plenty, and leftovers likely. That’s yours to keep: you set it.');
    expect(m.notch).toBeGreaterThan(0);
    expect(m.notch).toBeLessThan(1);
    expect(m.fill).toBeGreaterThan(m.notch);
  });
  it('says short when under the aim, and nothing about keeping it when the host never changed it', () => {
    const m = portionMeter({ qty: 4, baseQty: 6, unit: 'lbs' }, 12);
    expect(m.line).toMatch(/so it may run short\.$/);
    expect(m.line).not.toMatch(/yours to keep/);
    expect(m.fill).toBeLessThan(m.notch);
  });
  it('says about right when within a tenth of the aim', () => {
    expect(portionMeter({ qty: 6, baseQty: 6, unit: 'lbs' }, 12).line).toMatch(/so about right\.$/);
  });
  it('says the headcount the host planned for, not the count the list is sized to (14 sized, 12 planned)', () => {
    const m = portionMeter(ribs, 14, { planned: 12 });
    expect(m.line).toMatch(/a guest for 12, so/);
    expect(m.line).not.toMatch(/14|sized to the high end/);
    expect(m.line).toMatch(/^About 0\.83 lb a guest\. The aim is ½ lb a guest for 12/);
    expect(portionMeter(ribs, 12, { planned: 12 }).line).toMatch(/a guest for 12, so/);
    expect(portionMeter(ribs, 9).line).toMatch(/a guest for 9, so/);
  });
  it('a line sized for part of the party says that part', () => {
    expect(portionMeter({ ...ribs, forGuests: 5 }, 14, { planned: 12 }).line).toMatch(/a guest for 5, so/);
  });
  it('a line with an amount and no aim says so instead of drawing', () => {
    expect(noAimLine({ ...ribs, baseQty: null })).toBe('10 lbs · no per-guest aim for this one yet');
    expect(noAimLine(ribs)).toBeNull();
  });
  it('names the verdict (short | ok | plenty) at the 0.9 and 1.1 thresholds, both sides of each', () => {
    const v = (q) => portionMeter({ qty: q, baseQty: 10, unit: 'lbs' }, 12).verdict;
    expect(v(8.9)).toBe('short');
    expect(v(9)).toBe('short');
    expect(v(9.1)).toBe('ok');
    expect(v(10)).toBe('ok');
    expect(v(10.9)).toBe('ok');
    expect(v(11)).toBe('plenty');
    expect(v(11.1)).toBe('plenty');
  });
  it('draws nothing without a count, an aim, an amount or a unit', () => {
    expect(portionMeter(ribs, 0)).toBeNull();
    expect(portionMeter({ ...ribs, baseQty: null }, 12)).toBeNull();
    expect(portionMeter({ ...ribs, qty: 0 }, 12)).toBeNull();
    expect(portionMeter({ ...ribs, unit: '' }, 12)).toBeNull();
  });
  it('is drawn by the opened line sheet, behind ?neu=1 only', () => {
    const shell = fs.readFileSync(path.join(__dirname, '..', 'src', 'HostShellV2.jsx'), 'utf8');
    expect(shell).toMatch(/portionMeter\(it, foodPlan\.guests, /);
    expect(shell).toMatch(/data-ni-meter-none/);
    expect(shell).toMatch(/data-ni-meter/);
  });
});
