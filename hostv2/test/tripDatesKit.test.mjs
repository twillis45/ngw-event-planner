// ─── THE TRIP DATES KIT READS THE ENGINE; SPACE'S WHOLE SHEET KEEPS NO DATES OR DAYS ROW (owner 12/18/2026 Option 2; rules 12/23/2026) ──
// 1. e2e/tripDatesKit.mjs types no date words of its own: span words, nights and the short day come from the engine the screens read
//    (src/lib/eventDates.js, src/lib/dates.js, through loadRootLib). Pinned here against the engine itself, across a month end too.
// 2. Space's WHOLE SHEET dropped its dates row and days row (commit 1b1b36fc3, NeuSpaceSheet.jsx; the part page keeps link rows). The
//    retired markers may be named in e2e/ ONLY by openSpaceSheet (e2e/spaceSheetFixture.mjs, the one path), and only as `toHaveCount(0)`. A spec that waits for either
//    again would sit red for a reason that is not a fault; a deleted or flipped absence check would let the sheet regain the rows unseen.
// Comments are stripped before scanning, so a marker left in a comment counts as absent.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadRootLib } from '../e2e/rootLibKit.mjs';
import { spanWords, nightsOf, daysIn, eachDay, dayWords, identityRange, SANTA_FE, SANTA_FE_DATES } from '../e2e/tripDatesKit.mjs';

const E2E = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'e2e');
const read = (f) => fs.readFileSync(path.join(E2E, f), 'utf8');
const stripComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');

const PAIRS = [['2026-12-03', '2026-12-06'], [SANTA_FE_DATES.date, SANTA_FE_DATES.endDate], ['2027-07-02', '2027-07-05'], ['2026-12-30', '2027-01-02'], ['2027-06-14', '2027-06-15']];

describe('the trip dates kit reads the engine', async () => {
  const { eventSpanLabel } = await loadRootLib('eventDates.js', { bundle: true });
  const { spanNights } = await loadRootLib('dates.js', { bundle: true });
  it('words every span the way the product does, including across a month', () => {
    for (const [date, endDate] of PAIRS) expect(spanWords(date, endDate), date + ' to ' + endDate).toBe(eventSpanLabel({ date, endDate }));
    expect(spanWords('2026-12-30', '2027-01-02')).toMatch(/ – /);   // the product's own wording across a month end, read from the engine
  });
  it('counts nights from the engine, and the day list agrees with the day count', () => {
    for (const [date, endDate] of PAIRS) {
      expect(eachDay(date, endDate).length, 'the engine tripDays and the engine nights agree').toBe(spanNights({ date, endDate }) + 1);
      expect(nightsOf(date, endDate)).toBe(spanNights({ date, endDate }));
      expect(eachDay(date, endDate).length).toBe(daysIn(date, endDate));
      expect(eachDay(date, endDate)[0]).toBe(date);
      expect(eachDay(date, endDate).at(-1)).toBe(endDate);
    }
  });
  it('builds the identity range from the short day', () => {
    expect(identityRange('2026-12-03', '2026-12-06').test('DEC 3–DEC 6')).toBe(true);
    expect(dayWords('2027-06-14')).toBe('Jun 14');
  });
  it('(premise) the seed sentence says the dates the kit holds', () => {
    expect(SANTA_FE).toMatch(/June 14 2027/);
    expect(SANTA_FE).toMatch(new RegExp('for ' + nightsOf(SANTA_FE_DATES.date, SANTA_FE_DATES.endDate) + ' nights'));
  });
  it('the kit file holds no date formatter of its own', () => {
    expect(stripComments(read('tripDatesKit.mjs'))).not.toMatch(/month:\s*['"]/);
  });
});

describe('Space keeps no dates row and no days row on its whole sheet', () => {
  const MARKER = /data-space-dates|data-space-days/;
  const files = fs.readdirSync(E2E).filter((f) => /\.mjs$/.test(f));
  it('(premise) it scans the e2e files and finds the kit', () => {
    expect(files.length).toBeGreaterThan(100);
    expect(files).toContain('spaceSheetFixture.mjs');
  });
  it('only the one openSpaceSheet names either marker (outside comments), and no other e2e file declares an openSpaceSheet', () => {
    expect(files.filter((f) => MARKER.test(stripComments(read(f))))).toEqual(['spaceSheetFixture.mjs']);
    // MATCHED: `const|let|var|function|async function openSpaceSheet` (exported or local) and a bare `openSpaceSheet =` assignment.
    // NOT COVERED: `export { x as openSpaceSheet }`, a string-built declaration, destructuring (plain or renamed), `function*`, `import { x as openSpaceSheet }`.
    const DECL = /\b(?:const|let|var|function)\s+openSpaceSheet\b|\bopenSpaceSheet\s*=(?!=)/;
    expect(files.filter((f) => DECL.test(stripComments(read(f))))).toEqual(['spaceSheetFixture.mjs']);
  });
  it('the kit names them to assert they are gone: toHaveCount(0), on a sheet it has shown drew', () => {
    const kit = stripComments(read('spaceSheetFixture.mjs'));
    const stmt = kit.split(';').find((s) => MARKER.test(s)) || '';
    expect(stmt, 'the absence check').toMatch(/expect\([\s\S]*data-space-dates[\s\S]*data-space-days[\s\S]*\)\)\.toHaveCount\(0\)\s*$/);
    expect(kit).toMatch(/data-space-about[^;]*\)\.toHaveCount\(1\)/);   // non-vacuous: the real sheet drew first
    expect(kit).toMatch(/data-parts-kit="space"[^;]*\)\.toHaveCount\(1\)/);   // a missing part page throws, it does not pass quietly
    expect(stripComments(read('fixtures.mjs'))).toMatch(/data-parts-kit="\$\{part\}"[^;]*\)\.toHaveCount\(1\)/);   // openWholeSheet too
  });
  it('no spec for these two files restates a month-day range as a literal', () => {
    const MONTH = '(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*';
    const lit = new RegExp(MONTH + ' \\d{1,2}\\s*[–-]\\s*(?:' + MONTH + ' )?\\d{1,2}|\\(\\d+ nights?\\)', 'i');
    for (const f of ['aMultiDayTripIsHeardAtCreation.spec.mjs', 'theDinnerInsideTheTrip.spec.mjs']) {
      const hits = stripComments(read(f)).split('\n').filter((l) => !/^\s*test\(|\btext: '/.test(l) && lit.test(l))   // a test title and a typed seed sentence are not expectations;
      expect(hits, f).toEqual([]);
    }
  });
});
