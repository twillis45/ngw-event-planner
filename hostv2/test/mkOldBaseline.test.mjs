// scripts/mkOldBaseline.mjs emits candidate old-baseline entries WITH fingerprints, only for cells measured red on the baseline report
// with EVERY current attempt's fingerprint in the baseline cell's set. It never emits an unfingerprinted or blank-fingerprint one.
import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { candidates } from '../scripts/mkOldBaseline.mjs';
import { errorFingerprint } from '../scripts/checkKnownRed.mjs';

const E = { message: 'Error: boom', snippet: '> 3 |  await x();' };
const E2 = { message: 'Error: other', snippet: '> 3 |  await x();' };
const att = (e) => ({ status: 'failed', error: e, errors: e ? [e] : [] });
const cell = (title, status, ...attempts) => ({ title, file: 'a.spec.mjs', tests: [{ projectName: 'desktop', status, results: attempts }] });
const rep = (...specs) => ({ suites: [{ title: 'a.spec.mjs', file: 'a.spec.mjs', specs }] });
const ID = (t) => `e2e/a.spec.mjs > ${t} [desktop]`;
const cur = rep(cell('red', 'unexpected', att(E)), cell('noerr', 'unexpected'), cell('green', 'expected'));
const base = rep(cell('red', 'unexpected', att(E)), cell('noerr', 'unexpected', att(E)), cell('green', 'unexpected', att(E)));

describe('mkOldBaseline', () => {
  it('emits a C24 entry with the fingerprint for a cell red on BOTH, and skips green, error-less, excluded and already-listed cells', () => {
    const c = candidates(cur, { baseline: base, firstSeen: '2026-12-22' });
    expect(c.map((e) => e.id)).toEqual([ID('red')]);
    expect(c[0]).toMatchObject({ kind: 'playwright', file: 'e2e/a.spec.mjs', project: 'desktop', causeId: 'C24', disposition: null, fingerprints: [errorFingerprint(E)] });
    expect(candidates(cur, { baseline: base, listedIds: new Set([ID('red')]) })).toEqual([]);
    expect(candidates(cur, { baseline: base, exclude: new Set([ID('red')]) })).toEqual([]);
  });
  it('the baseline is REQUIRED', () => {
    expect(() => candidates(cur, {})).toThrow(/baseline/);
  });
  it('a cell that is green or absent on the baseline is not emitted (id alone is not enough)', () => {
    expect(candidates(cur, { baseline: rep(cell('red', 'expected')) })).toEqual([]);
    expect(candidates(cur, { baseline: rep() })).toEqual([]);
  });
  it('a cell red on both for a DIFFERENT reason is not emitted; a second attempt with a reason the baseline lacks is not emitted', () => {
    expect(candidates(cur, { baseline: rep(cell('red', 'unexpected', att(E2))) })).toEqual([]);
    expect(candidates(rep(cell('red', 'unexpected', att(E), att(E2))), { baseline: rep(cell('red', 'unexpected', att(E))) })).toEqual([]);
    expect(candidates(rep(cell('red', 'unexpected', att(E), att(E2))), { baseline: rep(cell('red', 'unexpected', att(E), att(E2))) }).map((e) => e.id)).toEqual([ID('red')]);
  });
  it('null/blank fingerprints are never emitted, even when the baseline is errorless too', () => {
    const blank = rep(cell('red', 'unexpected', att(undefined)));
    expect(candidates(blank, { baseline: blank })).toEqual([]);
    expect(candidates(rep(cell('red', 'unexpected', att(E), att(undefined))), { baseline: rep(cell('red', 'unexpected', att(E), att(undefined))) })).toEqual([]);
  });
  it('the command line refuses to run without --baseline (exit 2)', () => {
    const r = spawnSync('node', [new URL('../scripts/mkOldBaseline.mjs', import.meta.url).pathname, 'x.json'], { encoding: 'utf8' });
    expect(r.status).toBe(2); expect(r.stderr).toContain('--baseline');
  });
});
