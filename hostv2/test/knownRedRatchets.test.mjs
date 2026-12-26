// ─── THE KNOWN-RED LIST, AS A RATCHET (owner 12/16/2026) ───
// test/knownRed.json is the one owned list of tests that are red on the base commit. Browser-free pieces, run by vitest:
// the schema is valid, every entry has an owner area and a cause, the baseline equals the list length (so a shrunk list
// forces the baseline down and a longer list is visible in the diff), ids are unique. The part that needs a report
// (a new failure, a stale entry) is scripts/checkKnownRed.mjs, proved in checkKnownRed.test.mjs.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { LIST, BASELINE, OLD_LIST, oldBaselineProblems, expiryProblems } from '../scripts/checkKnownRed.mjs';

const list = JSON.parse(fs.readFileSync(LIST, 'utf8'));
const base = JSON.parse(fs.readFileSync(BASELINE, 'utf8'));
const E = list.entries;
const old = JSON.parse(fs.readFileSync(OLD_LIST, 'utf8'));
const O = old.entries;
// HARD-CODED CEILING for knownRedOldBaseline.json. Editing the file's count and its list together cannot pass; raising this number
// is a separate, reviewed edit (the old-baseline file may only shrink once populated).
const OLD_BASELINE_CEILING = 0;
// The expiry date is pinned here too: pushing "expires" out in knownRedOldBaseline.json fails this test until the reviewed edit changes both.
const OLD_BASELINE_EXPIRES = '2027-01-15';
// What the owner approved for every knownRed.json entry (12/25/2026). An earlier date is fine; a later one, or another owner, is a
// reviewed edit here as well as in the list.
const OWNER = 'Todd';
const LATEST_EXPIRES = '2027-01-15';
const outsideApproval = (entries) => entries.filter((e) => e.owner !== OWNER || !(e.expires <= LATEST_EXPIRES)).map((e) => e.id);
const KINDS = ['playwright', 'vitest', 'jest'];

describe('known red: one owned list that can only shrink', () => {
  it('(premise) the list has entries and names the commit it was measured on', () => {
    expect(E.length).toBeGreaterThan(0);
    expect(list.baseCommit).toMatch(/^[0-9a-f]{9,40}$/);
  });
  it('every entry has an id, a kind, a file, an owner area, a first-seen date, a cause and a status', () => {
    const bad = E.filter((e) => !(e.id && KINDS.includes(e.kind) && e.file && e.area && e.firstSeen && e.cause && ['reproduced', 'inferred'].includes(e.status))).map((e) => e.id || JSON.stringify(e));
    expect(bad).toEqual([]);
  });
  it('a Playwright entry names its project, and ids carry no line number (lines drift)', () => {
    expect(E.filter((e) => e.kind === 'playwright' && !e.project).map((e) => e.id)).toEqual([]);
    expect(E.filter((e) => e.kind === 'playwright' && !/^e2e\/.+ \[.+\]$/.test(e.id)).map((e) => e.id)).toEqual([]);
  });
  it('ids are unique', () => {
    const seen = new Set(); const dup = [];
    for (const e of E) { if (seen.has(e.id)) dup.push(e.id); seen.add(e.id); }
    expect(dup).toEqual([]);
  });
  it('the baseline equals the list length: the count only falls, and a longer list cannot hide behind an old baseline', () => {
    expect(base.entries, 'run: node scripts/checkKnownRed.mjs --lower-baseline (it refuses to raise)').toBe(E.length);
  });
  it('every playwright entry points at a spec file that still exists (a deleted spec is a deleted entry)', () => {
    const missing = [...new Set(E.filter((e) => e.kind === 'playwright').map((e) => e.file))].filter((f) => !fs.existsSync(new URL('../' + f, import.meta.url)));
    expect(missing).toEqual([]);
  });
});

describe('known red: every entry stays inside what the owner approved', () => {
  it('every entry is owned by Todd and expires no later than the approved date', () => {
    expect(outsideApproval(E)).toEqual([]);
  });
  // red-proof on a copy of the committed list: one entry from the middle, changed
  const mid = Math.floor(E.length / 2);
  const withMid = (o) => outsideApproval(E.map((e, i) => (i === mid ? { ...e, ...o } : e)));
  it('one mid-list entry pushed later, or given another owner, or with either field gone, fails by id', () => {
    for (const o of [{ expires: '2027-01-16' }, { expires: '9999-12-31' }, { expires: undefined }, { owner: 'nobody' }, { owner: undefined }]) expect(withMid(o), JSON.stringify(o)).toEqual([E[mid].id]);
  });
  it('an earlier date passes', () => {
    expect(withMid({ expires: '2027-01-01' })).toEqual([]);
  });
});

describe('known red, old baseline: own file, own ceiling, every entry fingerprinted', () => {
  it('the committed file passes: count = length, within the hard-coded ceiling, fingerprints, C24, no overlap', () => {
    expect(oldBaselineProblems(old, E, OLD_BASELINE_CEILING)).toEqual([]);
  });
  it('the expiry date is the pinned one (it cannot be pushed out silently), and the committed list is not expired', () => {
    expect(old.expires).toBe(OLD_BASELINE_EXPIRES);
    expect(expiryProblems(old, new Date())).toEqual([]);
  });
  // red-proof of each rule on a synthetic file (the same function the committed-file test above runs)
  const fp = (id, o = {}) => ({ id, causeId: 'C24', fingerprint: 'abc', disposition: 'defect', ...o });
  it('the ceiling is an EXACT count: over fails, and so does under (a shrink lowers the constant in the same edit)', () => {
    expect(oldBaselineProblems({ count: 1, entries: [fp('e2e/a > b [d]')] }, [], 0).join()).toContain('differ from the hard-coded ceiling 0');
    expect(oldBaselineProblems({ count: 1, entries: [fp('e2e/a > b [d]')] }, [], 1)).toEqual([]);
    expect(oldBaselineProblems({ count: 1, entries: [fp('e2e/a > b [d]')] }, [], 2).join()).toContain('differ from the hard-coded ceiling 2');
    expect(oldBaselineProblems({ count: 0, entries: [] }, [], 1).join()).toContain('differ from the hard-coded ceiling 1');
  });
  it('an entry needs disposition defect|stale', () => {
    for (const d of [undefined, null, '', 'kind', 'DEFECT']) expect(oldBaselineProblems({ count: 1, entries: [fp('e2e/a > b [d]', { disposition: d })] }, [], 1).join()).toContain('disposition');
    expect(oldBaselineProblems({ count: 1, entries: [fp('e2e/a > b [d]', { disposition: 'stale' })] }, [], 1)).toEqual([]);
  });
  it('a count field that disagrees with the list fails', () => {
    expect(oldBaselineProblems({ count: 0, entries: [fp('e2e/a > b [d]')] }, [], 5).join()).toContain('count field');
  });
  it('an entry with no fingerprint fails', () => {
    expect(oldBaselineProblems({ count: 1, entries: [fp('e2e/a > b [d]', { fingerprint: undefined })] }, [], 5).join()).toContain('no fingerprint');
  });
  it('an entry whose causeId is not C24 fails', () => {
    expect(oldBaselineProblems({ count: 1, entries: [fp('e2e/a > b [d]', { causeId: 'C23' })] }, [], 5).join()).toContain('not C24');
  });
  it('an id that is also in knownRed.json fails, and so does a duplicate inside the file', () => {
    expect(oldBaselineProblems({ count: 1, entries: [fp('e2e/a > b [d]')] }, [{ id: 'e2e/a > b [d]' }], 5).join()).toContain('overlaps knownRed.json');
    expect(oldBaselineProblems({ count: 2, entries: [fp('x'), fp('x')] }, [], 5).join()).toContain('duplicate');
  });
});

describe('known red, old baseline: it expires (injected clock)', () => {
  const live = { count: 1, entries: [{ id: 'e2e/a > b [d]' }], expires: '2027-01-15' };
  const at = (d) => expiryProblems(live, new Date(d));
  it('2027-01-15 passes (the whole UTC day), 2027-01-16 fails', () => {
    expect(at('2027-01-15T23:59:59Z')).toEqual([]);
    expect(at('2027-01-16T00:00:00Z').join()).toContain('EXPIRED on 2027-01-15');
  });
  it('a non-empty list with a missing or invalid date fails', () => {
    for (const x of [undefined, null, '', 'soon', '2027-1-5', '2027-02-30', 20270115]) expect(expiryProblems({ ...live, expires: x }, new Date('2026-12-22')).join(), String(x)).toContain('no valid "expires"');
  });
  it('an EMPTY list passes with any date, past or missing', () => {
    expect(expiryProblems({ count: 0, entries: [] }, new Date('2030-01-01'))).toEqual([]);
    expect(expiryProblems({ count: 0, entries: [], expires: 'junk' }, new Date('2030-01-01'))).toEqual([]);
  });
});
