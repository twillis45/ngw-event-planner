// scripts/mkOldBaseline.mjs emits candidate old-baseline entries WITH fingerprints; it never emits an unfingerprinted one.
import { describe, it, expect } from 'vitest';
import { candidates } from '../scripts/mkOldBaseline.mjs';
import { errorFingerprint } from '../scripts/checkKnownRed.mjs';

const E = { message: 'Error: boom', snippet: '> 3 |  await x();' };
const rep = { suites: [{ title: 'a.spec.mjs', file: 'a.spec.mjs', specs: [
  { title: 'red', file: 'a.spec.mjs', tests: [{ projectName: 'desktop', status: 'unexpected', results: [{ status: 'failed', error: E, errors: [E] }] }] },
  { title: 'noerr', file: 'a.spec.mjs', tests: [{ projectName: 'desktop', status: 'unexpected', results: [] }] },
  { title: 'green', file: 'a.spec.mjs', tests: [{ projectName: 'desktop', status: 'expected', results: [] }] },
] }] };
describe('mkOldBaseline', () => {
  it('emits a C24 entry with the fingerprint for a failing cell, and skips green, error-less and already-listed cells', () => {
    const c = candidates(rep, { firstSeen: '2026-12-22' });
    expect(c.map((e) => e.id)).toEqual(['e2e/a.spec.mjs > red [desktop]']);
    expect(c[0]).toMatchObject({ kind: 'playwright', file: 'e2e/a.spec.mjs', project: 'desktop', causeId: 'C24', fingerprints: [errorFingerprint(E)] });
    expect(candidates(rep, { listedIds: new Set(['e2e/a.spec.mjs > red [desktop]']) })).toEqual([]);
    expect(candidates(rep, { only: new Set(['nope']) })).toEqual([]);
  });
});
