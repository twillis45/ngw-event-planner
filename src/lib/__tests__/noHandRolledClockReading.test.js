// ONE CLOCK READER (Opus review rounds 3 to 5, owner 12/24/2026: "a wrong time shown to the host"). A plan made from a sentence stores "5:00 PM"; a time field stores "17:00".
// A copy that reads only the digits (/^(\d{1,2}):(\d{2})/) shows "5:30 PM" as 5:30 AM, or opens a sheet on AM and saves 05:30 as the host's word. Every reader of a stored
// clock time goes through lib/clock.js (parseClock, clock12, clock24, clockShort). This ratchet finds the hand-rolled copies:
//   (1) a regex literal with the hour:minute digit pair and no meridiem group and no end anchor (an anchored "$" one reads only "17:00" and shows blank, not wrong), and
//   (2) split(':') followed by a Number conversion on a time.
// SHRINK-ONLY: the exceptions below are the reviewed ones that are not converted yet, each with its reason.
// Adding an entry needs the owner. Removing one when the file is converted is the point.
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(__dirname, '..', '..', '..');
const SCAN = ['hostv2/src', 'src/lib'];
const SKIP = (rel) => /__tests__|\.test\.|^src\/lib\/clock\.js$/.test(rel);
// file -> why it is still here (four entries; none is claimed to be harmless, two are named as not measured)
const EXCEPTIONS = {
  'src/lib/rosOverlap.js': 'parseRosMin reads the digits as 24-hour for the overlap count; run-of-show times come from the time field (HH:MM), but a stored 12-hour row time reaching it is NOT MEASURED, and rosSlotTime copies a time into a row, so this one can matter: convert when next touched',
  'src/lib/phaseProgress.js': 'liveProgress picks the next cue by digits-as-24-hour minutes (run-of-show times); a 12-hour row time reaching it is NOT MEASURED: convert when next touched',
  'src/lib/dayAlerts.js': 'strips a meridiem itself, then reads the digits; ordering only',
  'src/lib/planCalendar.js': 'reads an optional meridiem in the same regex (a time-of-day parser, not a display)',
};
const walk = (dir, out = []) => { for (const n of fs.readdirSync(path.join(ROOT, dir))) { const rel = dir + '/' + n; const st = fs.statSync(path.join(ROOT, rel)); if (st.isDirectory()) walk(rel, out); else if (/\.(jsx?|mjs)$/.test(n) && !SKIP(rel)) out.push(rel); } return out; };
const DIGITS = /\(\\d\{1,2\}\):\(\\d\{2\}\)/;
const hits = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').split('\n').map((l, i) => ({ l, n: i + 1 })).filter(({ l }) => {
  if (/^\s*\/\//.test(l)) return false;
  if (DIGITS.test(l)) {
    const re = l.slice(l.search(DIGITS) - 4);   // the regex literal and what follows it on the line
    const meridiem = /\(am\|pm\)|\[ap\]|AM\|PM|am\|pm/i.test(re);
    const anchored = /\)\$\//.test(re.split('exec')[0] || re);
    return !meridiem && !anchored;
  }
  return /split\(':'\)\s*\.map\(Number\)|split\(':'\)\.map\(Number\)|\[h, m\] = .*split\(':'\)/.test(l);
});

describe('no hand-rolled reading of a stored clock time outside lib/clock.js', () => {
  const files = SCAN.flatMap((d) => walk(d));
  test('the scan reaches the app', () => { expect(files.length).toBeGreaterThan(100); });
  test('every digit-only time reader is the shared one (or a reviewed exception)', () => {
    const offenders = files.filter((f) => !EXCEPTIONS[f]).flatMap((f) => hits(f).map((h) => f + ':' + h.n + '  ' + h.l.trim().slice(0, 110)));
    expect(offenders).toEqual([]);
  });
  test('an exception still has a hit (shrink-only: delete the entry when the file is converted)', () => {
    const stale = Object.keys(EXCEPTIONS).filter((f) => !fs.existsSync(path.join(ROOT, f)) || hits(f).length === 0);
    expect(stale).toEqual([]);
  });
});
