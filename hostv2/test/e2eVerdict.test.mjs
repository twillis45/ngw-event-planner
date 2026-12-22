// ─── THE E2E MERGE VERDICT, RED-PROOFED WITHOUT A BROWSER (12/21/2026) ───
// scripts/e2eVerdict.mjs decides the `e2e` merge job. Synthetic merged.json files, a temp blob dir, the real command line.
// Red-proof: an unlisted failure, a cancelled shard and a missing blob must each exit non-zero; a fully listed red must exit zero.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { verdict, countBlobs } from '../scripts/e2eVerdict.mjs';
import { LIST, BASELINE, errorFingerprint } from '../scripts/checkKnownRed.mjs';

const T = (projectName, status) => ({ projectName, status, expectedStatus: 'passed', results: [{ status: status === 'unexpected' ? 'failed' : 'passed' }] });
const merged = (cells) => ({
  stats: { expected: cells.filter((c) => c[2] === 'expected').length, skipped: 0, unexpected: cells.filter((c) => c[2] === 'unexpected').length, flaky: 0 },
  suites: [{ title: 'v.spec.mjs', file: 'v.spec.mjs', specs: cells.map(([title, project, status]) => ({ title, file: 'v.spec.mjs', tests: [T(project, status)] })) }],
});
const id = (t) => `e2e/v.spec.mjs > ${t} [desktop]`;
const list = (...ids) => ({ entries: ids.map((i) => ({ id: i, area: 'a', cause: 'c' })) });
const base = { entries: 99 };
const run = (o) => verdict({ baseline: base, blobCount: 36, expectBlobs: 36, shardResult: 'failure', ...o });

describe('e2eVerdict: known red can turn the e2e check green, nothing else can', () => {
  it('an UNLISTED failure fails and is named', () => {
    const v = run({ report: merged([['ok', 'desktop', 'expected'], ['new red', 'desktop', 'unexpected']]), list: list() });
    expect(v.ok).toBe(false);
    expect(v.problems.join('\n')).toContain(id('new red'));
  });
  it('a failure that is LISTED passes (shard result "failure" is expected when a listed cell is red)', () => {
    const v = run({ report: merged([['ok', 'desktop', 'expected'], ['old red', 'desktop', 'unexpected']]), list: list(id('old red')) });
    expect(v.problems).toEqual([]);
    expect(v.ok).toBe(true);
  });
  it('a mix fails on the unlisted one only', () => {
    const v = run({ report: merged([['ok', 'desktop', 'expected'], ['old red', 'desktop', 'unexpected'], ['new red', 'desktop', 'unexpected']]), list: list(id('old red')) });
    expect(v.ok).toBe(false);
    expect(v.problems.join('\n')).toContain(id('new red'));
    expect(v.problems.join('\n')).not.toContain(id('old red'));
  });
  it('a CANCELLED shard fails even when every reported cell is green or listed', () => {
    expect(run({ report: merged([['ok', 'desktop', 'expected']]), list: list(), shardResult: 'cancelled' }).ok).toBe(false);
  });
  it('MISSING blobs fail (35 of 36)', () => {
    const v = run({ report: merged([['ok', 'desktop', 'expected']]), list: list(), blobCount: 35 });
    expect(v.ok).toBe(false);
    expect(v.problems.join('\n')).toContain('35 of 36');
  });
  it('BLOCKER: a run-level error (global setup / web server) fails even with 36 blobs and only a listed red', () => {
    const rep = { ...merged([['ok', 'desktop', 'expected'], ['old red', 'desktop', 'unexpected']]), errors: [{ message: 'globalSetup failed: boom' }] };
    const v = run({ report: rep, list: list(id('old red')) });
    expect(v.ok).toBe(false);
    expect(v.problems.join('\n')).toContain('globalSetup failed');
  });
  it('BLOCKER: a test expected to run with no result, or only skipped, fails; a test the author skipped does not', () => {
    const rep = merged([['ok', 'desktop', 'expected']]);
    rep.suites[0].specs.push({ title: 'bailed', file: 'v.spec.mjs', tests: [{ projectName: 'desktop', status: 'skipped', expectedStatus: 'passed', results: [] }] });
    const v = run({ report: rep, list: list() });
    expect(v.ok).toBe(false);
    expect(v.problems.join('\n')).toContain('bailed');
    rep.suites[0].specs[1].tests[0].results = [{ status: 'skipped' }];
    expect(run({ report: rep, list: list() }).ok).toBe(false);
    rep.suites[0].specs[1].tests[0].expectedStatus = 'skipped';
    expect(run({ report: rep, list: list(), shardResult: 'success' }).ok).toBe(true);
  });
  it('a shard that FAILED with zero failing cells fails (no listed red explains it)', () => {
    const v = run({ report: merged([['ok', 'desktop', 'expected']]), list: list(), shardResult: 'failure' });
    expect(v.ok).toBe(false);
    expect(v.problems.join('\n')).toContain('no failing cell');
  });
  it('an empty merge fails', () => {
    expect(run({ report: merged([]), list: list() }).ok).toBe(false);
  });
  it('a listed cell that now passes is a notice, not a failure here (the vitest gate owns staleness)', () => {
    const v = run({ report: merged([['ok', 'desktop', 'expected']]), list: list(id('ok')), shardResult: 'success' });
    expect(v.ok).toBe(true);
    expect(v.lines.join('\n')).toContain('now pass');
  });
});

describe('e2eVerdict: the command line, real exit codes', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'e2ev-'));
  const blobs = (n) => { const d = fs.mkdtempSync(path.join(dir, 'b-')); for (let i = 0; i < n; i++) fs.writeFileSync(path.join(d, `report-${i}.zip`), 'x'); return d; };
  const cli = (report, blobDir, extra = []) => {
    const f = path.join(dir, `m-${Math.random().toString(36).slice(2)}.json`);
    fs.writeFileSync(f, JSON.stringify(report));
    return spawnSync('node', [new URL('../scripts/e2eVerdict.mjs', import.meta.url).pathname, f, `--blobs-dir=${blobDir}`, '--expect=36', ...extra], { encoding: 'utf8' });
  };
  const realList = JSON.parse(fs.readFileSync(LIST, 'utf8'));
  const pwEntry = realList.entries.find((e) => e.kind === 'playwright');
  const listedCell = () => {
    // rebuild a Playwright cell whose id equals a real listed id: "e2e/<file> > <title> [<project>]"
    return [pwEntry.title, pwEntry.project, 'unexpected', pwEntry.file.replace(/^e2e\//, '')];
  };
  const report = (cells) => ({
    stats: { expected: 1, skipped: 0, unexpected: cells.length, flaky: 0 },
    suites: [{ title: 'ok.spec.mjs', file: 'ok.spec.mjs', specs: [{ title: 'fine', file: 'ok.spec.mjs', tests: [T('desktop', 'expected')] }] },
      ...cells.map(([title, project, status, file]) => ({ title: file, file, specs: [{ title, file, tests: [T(project, status)] }] }))],
  });
  it('the listed red from the REAL knownRed.json exits 0 with 36 blobs; baseline file is readable', () => {
    expect(fs.existsSync(BASELINE)).toBe(true);
    expect(pwEntry.id).toBe(`${pwEntry.file} > ${pwEntry.title} [${pwEntry.project}]`);
    const r = cli(report([listedCell()]), blobs(36), ['--shard-result=failure']);
    expect(r.status, r.stderr + r.stdout).toBe(0);
  });
  it('an unlisted red exits 1 and the log prints it', () => {
    const r = cli(report([['brand new red', 'desktop', 'unexpected', 'zzz.spec.mjs']]), blobs(36), ['--shard-result=failure']);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('e2e/zzz.spec.mjs > brand new red [desktop]');
  });
  it('a missing blob exits 1', () => {
    expect(cli(report([listedCell()]), blobs(35)).status).toBe(1);
    expect(countBlobs(blobs(3))).toBe(3);
  });
  it('a cancelled shard exits 1', () => {
    expect(cli(report([listedCell()]), blobs(36), ['--shard-result=cancelled']).status).toBe(1);
  });
});

describe('e2eVerdict: failure fingerprints (Opus audit 12/22/2026)', () => {
  const E1 = { message: 'Error: expect(received).toBe(expected)\n\nExpected: 1\nReceived: 2', snippet: '> 10 |  await expect(a).toBe(1);' };
  const E2 = { message: 'Error: expect(received).toBe(expected)\n\nExpected: 1\nReceived: 3', snippet: '> 10 |  await expect(a).toBe(1);' };
  const rep = (...errs) => {
    const r = merged([['ok', 'desktop', 'expected'], ['old red', 'desktop', 'unexpected']]);
    r.suites[0].specs[1].tests[0].results = errs.map((e) => ({ status: 'failed', error: e, errors: [e] }));
    return r;
  };
  const entry = (...f) => ({ entries: [{ id: id('old red'), kind: 'playwright', area: 'a', cause: 'c', fingerprints: f }] });
  it('same fingerprint passes; a listed cell failing for a NEW reason is UNLISTED and the verdict fails', () => {
    expect(run({ report: rep(E1), list: entry(errorFingerprint(E1)) }).ok).toBe(true);
    const v = run({ report: rep(E2), list: entry(errorFingerprint(E1)) });
    expect(v.ok).toBe(false);
    expect(v.problems.join('\n')).toContain('NEW reason');
    expect(v.problems.join('\n')).toContain(id('old red'));
  });
  it('a second attempt with a new reason fails', () => {
    expect(run({ report: rep(E1, E2), list: entry(errorFingerprint(E1)) }).ok).toBe(false);
  });
  it('the old-baseline list is read too, and an id in both lists fails', () => {
    const oldL = { ...entry(errorFingerprint(E1)), expires: '2027-01-15' };
    const now = new Date('2026-12-22');
    expect(run({ report: rep(E1), list: list(), oldList: oldL, now }).ok).toBe(true);
    expect(run({ report: rep(E2), list: list(), oldList: oldL, now }).ok).toBe(false);
    expect(run({ report: rep(E1), list: list(id('old red')), oldList: oldL, now }).ok).toBe(false);
  });
  it('an unfingerprinted entry stays id-only and is counted in the output', () => {
    const v = run({ report: rep(E2), list: list(id('old red')) });
    expect(v.ok).toBe(true);
    expect(v.lines.join('\n')).toContain('no fingerprint');
  });
});

describe('e2eVerdict: old-baseline expiry, staleness, defects, release (Opus audit 12/22/2026)', () => {
  const E1 = { message: 'Error: boom\n\nExpected: 1', snippet: '> 10 |  await expect(a).toBe(1);' };
  const redRep = () => {
    const r = merged([['ok', 'desktop', 'expected'], ['old red', 'desktop', 'unexpected']]);
    r.suites[0].specs[1].tests[0].results = [{ status: 'failed', error: E1, errors: [E1] }];
    return r;
  };
  const oldL = (o = {}) => ({ expires: '2027-01-15', entries: [{ id: id('old red'), kind: 'playwright', causeId: 'C24', disposition: 'defect', fingerprints: [errorFingerprint(E1)] }], ...o });
  const at = (d, extra = {}) => run({ report: redRep(), list: list(), oldList: oldL(), now: new Date(d), ...extra });
  it('expiry: 2027-01-15 passes, 2027-01-16 fails, a missing date fails, an empty list never expires', () => {
    expect(at('2027-01-15T23:00:00Z').ok).toBe(true);
    const v = at('2027-01-16T00:00:00Z');
    expect(v.ok).toBe(false); expect(v.problems.join('\n')).toContain('EXPIRED');
    expect(run({ report: redRep(), list: list(), oldList: oldL({ expires: undefined }), now: new Date('2026-12-22') }).problems.join('\n')).toContain('"expires"');
    expect(run({ report: merged([['ok', 'desktop', 'expected']]), list: list(), oldList: { entries: [] }, now: new Date('2031-01-01'), shardResult: 'success' }).ok).toBe(true);
  });
  it('a STALE old-baseline entry (its cell passes) FAILS here, while a stale MAIN-list entry stays a notice', () => {
    const green = merged([['ok', 'desktop', 'expected'], ['old red', 'desktop', 'expected']]);
    const v = run({ report: green, list: list(), oldList: oldL(), now: new Date('2026-12-22'), shardResult: 'success' });
    expect(v.ok).toBe(false); expect(v.problems.join('\n')).toContain('STALE old-baseline');
    expect(run({ report: green, list: list(id('old red')), shardResult: 'success' }).ok).toBe(true);
  });
  it('the summary line counts known failures and confirmed defects within them', () => {
    const two = merged([['ok', 'desktop', 'expected'], ['old red', 'desktop', 'unexpected'], ['main red', 'desktop', 'unexpected']]);
    two.suites[0].specs[1].tests[0].results = [{ status: 'failed', error: E1, errors: [E1] }];
    const v = run({ report: two, list: list(id('main red')), oldList: oldL(), now: new Date('2026-12-22') });
    expect(v.summary).toBe('2 known failures, 1 confirmed defects');
    expect(v.lines).toContain(v.summary);
    const stale = run({ report: two, list: list(id('main red')), oldList: oldL({ entries: [{ ...oldL().entries[0], disposition: 'stale' }] }), now: new Date('2026-12-22') });
    expect(stale.summary).toBe('2 known failures, 0 confirmed defects');
  });
  it('--release: ANY old-baseline entry blocks on main, an empty list and a non-release run do not', () => {
    const v = at('2026-12-22', { release: true });
    expect(v.ok).toBe(false); expect(v.problems.join('\n')).toContain('RELEASE BLOCKED');
    expect(at('2026-12-22').ok).toBe(true);
    expect(run({ report: merged([['ok', 'desktop', 'expected']]), list: list(), oldList: { entries: [] }, release: true, shardResult: 'success' }).ok).toBe(true);
  });
  it('--release: a "defect" disposition in the main list blocks too', () => {
    const l = { entries: [{ id: id('main red'), area: 'a', cause: 'c', disposition: 'defect' }] };
    const rep = merged([['ok', 'desktop', 'expected'], ['main red', 'desktop', 'unexpected']]);
    expect(run({ report: rep, list: l, release: true }).ok).toBe(false);
    expect(run({ report: rep, list: l }).ok).toBe(true);
  });
  it('the command line: --release exits 1 against the real (empty) lists only if they hold entries; it exits 0 now', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'e2er-'));
    const bd = fs.mkdtempSync(path.join(dir, 'b-')); for (let i = 0; i < 36; i++) fs.writeFileSync(path.join(bd, `r-${i}.zip`), 'x');
    const f = path.join(dir, 'm.json'); fs.writeFileSync(f, JSON.stringify(merged([['ok', 'desktop', 'expected']])));
    const go = (...x) => spawnSync('node', [new URL('../scripts/e2eVerdict.mjs', import.meta.url).pathname, f, `--blobs-dir=${bd}`, '--expect=36', '--shard-result=success', ...x], { encoding: 'utf8' });
    expect(go().status).toBe(0);
    expect(go('--release').status).toBe(0);
    expect(go().stdout).toContain('known failures');
  });
});

describe('e2eVerdict: every error of an attempt counts, old entries need a fingerprint, release is pinned (Opus review 12/22/2026)', () => {
  const E1 = { message: 'Error: boom\n\nExpected: 1', snippet: '> 10 |  await expect(a).toBe(1);' };
  const E3 = { message: 'Error: soft one\n\nExpected: 9', snippet: '> 20 |  await expect.soft(b).toBe(9);' };
  const withErrors = (...errs) => {
    const r = merged([['ok', 'desktop', 'expected'], ['old red', 'desktop', 'unexpected']]);
    r.suites[0].specs[1].tests[0].results = [{ status: 'failed', error: errs[0], errors: errs }];
    return r;
  };
  const entry = (...f) => ({ entries: [{ id: id('old red'), kind: 'playwright', area: 'a', cause: 'c', fingerprints: f }] });
  it('a known first error PLUS a brand-new second error (expect.soft, teardown) is UNLISTED; the same errors pass', () => {
    const l = entry(errorFingerprint(E1));
    expect(run({ report: withErrors(E1), list: l }).ok).toBe(true);
    const v = run({ report: withErrors(E1, E3), list: l });
    expect(v.ok).toBe(false); expect(v.problems.join('\n')).toContain('NEW reason');
    expect(run({ report: withErrors(E1, E3), list: entry(errorFingerprint(E1), errorFingerprint(E3)) }).ok).toBe(true);
  });
  it('an old-baseline entry WITHOUT a fingerprint fails the verdict', () => {
    const v = run({ report: withErrors(E1), list: list(), oldList: { expires: '2027-01-15', entries: [{ id: id('old red'), causeId: 'C24', disposition: 'defect' }] }, now: new Date('2026-12-22') });
    expect(v.ok).toBe(false); expect(v.problems.join('\n')).toContain('no fingerprint');
  });
  it('the summary does not claim "0 confirmed defects" when there are no old-baseline entries', () => {
    const v = run({ report: withErrors(E1), list: list(id('old red')) });
    expect(v.summary).toContain('n/a'); expect(v.summary).not.toContain('0 confirmed');
  });
  it('checks.yml passes --release exactly when ref or base_ref is main (pinned text)', () => {
    const yml = fs.readFileSync(new URL('../../.github/workflows/checks.yml', import.meta.url), 'utf8');
    const step = yml.split('\n').find((l) => l.includes('node hostv2/scripts/e2eVerdict.mjs'));
    expect(step).toContain("${{ (github.ref == 'refs/heads/main' || github.base_ref == 'main') && '--release' || '' }}");
    expect(step.trim().startsWith('- run:')).toBe(true); // a commented-out step is not a step
    expect(step).not.toContain('old-list'); // CI runs the committed (empty) old list, never a passed-in one
  });
  describe('the command line with a POPULATED old list', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'e2eo-'));
    const bd = fs.mkdtempSync(path.join(dir, 'b-')); for (let i = 0; i < 36; i++) fs.writeFileSync(path.join(bd, `r-${i}.zip`), 'x');
    const f = path.join(dir, 'm.json'); fs.writeFileSync(f, JSON.stringify(withErrors(E1)));
    const ol = path.join(dir, 'old.json');
    fs.writeFileSync(ol, JSON.stringify({ count: 1, expires: '2999-01-01', entries: [{ id: id('old red'), kind: 'playwright', causeId: 'C24', disposition: 'defect', fingerprints: [errorFingerprint(E1)] }] }));
    const go = (...x) => spawnSync('node', [new URL('../scripts/e2eVerdict.mjs', import.meta.url).pathname, f, `--blobs-dir=${bd}`, '--expect=36', '--shard-result=failure', `--old-list=${ol}`, ...x], { encoding: 'utf8' });
    it('without --release exits 0; with --release exits 1 and says RELEASE BLOCKED', () => {
      expect(go().status, go().stderr).toBe(0);
      const r = go('--release');
      expect(r.status).toBe(1); expect(r.stderr).toContain('RELEASE BLOCKED');
    });
  });
});
