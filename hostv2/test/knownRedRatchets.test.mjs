// ─── THE KNOWN-RED LIST, AS A RATCHET (owner 12/16/2026) ───
// test/knownRed.json is the one owned list of tests that are red on the base commit. Browser-free pieces, run by vitest:
// the schema is valid, every entry has an owner area and a cause, the baseline equals the list length (so a shrunk list
// forces the baseline down and a longer list is visible in the diff), ids are unique. The part that needs a report
// (a new failure, a stale entry) is scripts/checkKnownRed.mjs, proved in checkKnownRed.test.mjs.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { LIST, BASELINE } from '../scripts/checkKnownRed.mjs';

const list = JSON.parse(fs.readFileSync(LIST, 'utf8'));
const base = JSON.parse(fs.readFileSync(BASELINE, 'utf8'));
const E = list.entries;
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
