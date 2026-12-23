// ─── SPACE HOLDS NO DATES OR DAYS ROW; THE TRIP DATES KIT DERIVES EVERY EXPECTATION (owner 12/18/2026 Option 2; rules 12/23/2026) ──
// 1. e2e/tripDatesKit.mjs derives span words, day counts and day lists from two ISO dates: pinned here against the words the app
//    prints, so a wrong derivation fails here, not as a mystery in a browser run.
// 2. Space, seats & helpers dropped its dates row and its days row (commit 1b1b36fc3, NeuSpaceSheet.jsx). Their markers may be named
//    in e2e/ ONLY by the kit's openSpaceSheet, as an assertion of absence. A spec that waits for either again would sit red for a
//    reason that is not a fault, and a spec that restates the span as a literal is a second copy of the seed.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spanWords, daysIn, eachDay, SANTA_FE, SANTA_FE_DATES } from '../e2e/tripDatesKit.mjs';

const E2E = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'e2e');

describe('the trip dates kit', () => {
  it('words a span the way the app does', () => {
    expect(spanWords('2026-12-03', '2026-12-06')).toBe('Dec 3–6 (3 nights)');
    expect(spanWords(SANTA_FE_DATES.date, SANTA_FE_DATES.endDate)).toBe('Jun 14–17 (3 nights)');
    expect(spanWords('2026-12-30', '2027-01-02')).toBe('Dec 30–Jan 2 (3 nights)');
    expect(spanWords('2027-06-14', '2027-06-15')).toBe('Jun 14–15 (1 night)');
  });
  it('counts days with both ends, and lists them', () => {
    expect(daysIn(SANTA_FE_DATES.date, SANTA_FE_DATES.endDate)).toBe(4);
    expect(eachDay('2026-12-03', '2026-12-06')).toEqual(['2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
    expect(eachDay('2026-12-30', '2027-01-02').length).toBe(4);
  });
  it('(premise) the seed sentence says the dates the kit holds', () => {
    expect(SANTA_FE).toMatch(/June 14 2027/);
    expect(SANTA_FE).toMatch(/for 3 nights/);
  });
});

describe('Space keeps no dates row and no days row', () => {
  const MARKER = /data-space-dates|data-space-days/;
  const files = fs.readdirSync(E2E).filter((f) => /\.mjs$/.test(f));
  it('(premise) it scans the e2e files and finds the kit', () => {
    expect(files.length).toBeGreaterThan(100);
    expect(files).toContain('fixtures.mjs');
  });
  it('only the kit names either marker, and it names them to assert they are gone', () => {
    const hits = files.filter((f) => MARKER.test(fs.readFileSync(path.join(E2E, f), 'utf8')));
    expect(hits).toEqual(['fixtures.mjs']);
    const kit = fs.readFileSync(path.join(E2E, 'fixtures.mjs'), 'utf8');
    expect(kit).toMatch(/toHaveCount\(0\)/);
  });
  it('no spec restates the seed span as a literal', () => {
    const lit = /Jun 14–1\d \(\d nights?\)|Dec 3–6 \(3 nights\)/;
    expect(files.filter((f) => f !== 'tripDatesKit.mjs' && /^(aMultiDayTripIsHeardAtCreation|theDinnerInsideTheTrip)\./.test(f) && lit.test(fs.readFileSync(path.join(E2E, f), 'utf8')))).toEqual([]);
  });
});
