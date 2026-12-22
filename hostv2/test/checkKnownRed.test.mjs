// ─── THE KNOWN-RED CHECKER, PROVED ON FIXTURE REPORTS (owner 12/16/2026) ───
// scripts/checkKnownRed.mjs must fail on (a) a failing test that is not listed, (b) a listed test that now passes,
// (c) a list longer than the committed baseline. Each case below is a tiny report built in memory; the red-proof for
// each is in docs/audits/2026-12-16_KNOWN_RED.md (the check disabled, this file watched failing).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { evaluate, results, detectKind, errorFingerprint } from '../scripts/checkKnownRed.mjs';

const pw = (cells) => ({
  config: {},
  suites: [{
    title: 'x.spec.mjs', file: 'x.spec.mjs',
    specs: cells.map(([title, project, status]) => ({ title, file: 'x.spec.mjs', tests: [{ projectName: project, status }] })),
    suites: [{ title: 'a group', specs: [{ title: 'nested', file: 'x.spec.mjs', tests: [{ projectName: 'desktop', status: 'expected' }] }] }],
  }],
});
const vt = (name, ...a) => ({ testResults: [{ name, status: a.some(([, s]) => s === 'failed') ? 'failed' : 'passed', assertionResults: a.map(([fullName, status]) => ({ fullName, status })) }] });
const entry = (id) => ({ id, area: 'a', cause: 'c' });
const list = (...ids) => ({ entries: ids.map(entry) });
const RED = 'e2e/x.spec.mjs > red one [desktop]';

describe('checkKnownRed: ids and outcomes', () => {
  it('reads a Playwright report: nested describes join the id, the project is in brackets, skipped is left out', () => {
    const r = results(pw([['red one', 'desktop', 'unexpected'], ['skip', 'desktop', 'skipped']]));
    expect(r.get(RED)).toBe('failed');
    expect(r.get('e2e/x.spec.mjs > a group > nested [desktop]')).toBe('passed');
    expect([...r.keys()].some((k) => k.includes('skip'))).toBe(false);
  });
  it('reads vitest and jest reports, and a file that did not load', () => {
    const v = results({ testResults: [...vt('/m/k/hostv2/test/t.test.mjs', ['a b', 'failed']).testResults, { name: '/m/k/hostv2/test/n.test.mjs', status: 'failed', assertionResults: [] }] });
    expect(v.get('vitest:hostv2/test/t.test.mjs > a b')).toBe('failed');
    expect(v.get('vitest:hostv2/test/n.test.mjs > (file did not load)')).toBe('failed');
    expect(results(vt('/m/k/src/lib/z.test.js', ['q', 'failed'])).get('jest:src/lib/z.test.js > q')).toBe('failed');
    expect(() => detectKind({})).toThrow();
  });
});

describe('checkKnownRed: the three failures, and the clean case', () => {
  const baseline = { entries: 1 };
  it('(clean) a listed red that is still red, and nothing else failing, is exit-clean', () => {
    const r = evaluate([pw([['red one', 'desktop', 'unexpected']])], list(RED), baseline);
    expect(r.newFailures).toEqual([]); expect(r.stale).toEqual([]); expect(r.rose).toBe(false); expect(r.stillRed).toEqual([RED]);
  });
  it('(a) a failing test that is not listed is a NEW failure', () => {
    const r = evaluate([pw([['red one', 'desktop', 'unexpected'], ['brand new', 'desktop', 'unexpected']])], list(RED), baseline);
    expect(r.newFailures).toEqual(['e2e/x.spec.mjs > brand new [desktop]']);
  });
  it('(a) the same title in another project is a different test, so a new cell is new', () => {
    const r = evaluate([pw([['red one', 'desktop', 'unexpected'], ['red one', 'mobile', 'unexpected']])], list(RED), baseline);
    expect(r.newFailures).toEqual(['e2e/x.spec.mjs > red one [mobile]']);
  });
  it('(b) a listed test that now passes is STALE', () => {
    const r = evaluate([pw([['red one', 'desktop', 'expected']])], list(RED), baseline);
    expect(r.stale).toEqual([RED]);
  });
  it('(b2) a listed test marked staleWhere is not stale when it passes (it is red only where the v* tags are fetched)', () => {
    const l = { entries: [{ id: RED, area: 'a', cause: 'c', staleWhere: 'passes where no v* tags are fetched (GitHub checkout)' }] };
    const r = evaluate([pw([['red one', 'desktop', 'expected']])], l, { entries: 1 });
    expect(r.stale).toEqual([]);
  });
  it('(b) a listed test the report never ran is NOT stale (a neighbor run covers a few specs)', () => {
    const r = evaluate([pw([['something else', 'desktop', 'expected']])], list(RED), baseline);
    expect(r.stale).toEqual([]); expect(r.notInReport).toEqual([RED]);
  });
  it('(c) a list longer than the committed baseline is flagged', () => {
    const r = evaluate([pw([['red one', 'desktop', 'unexpected']])], list(RED, 'e2e/x.spec.mjs > second [desktop]'), baseline);
    expect(r.rose).toBe(true);
  });
  it('a duplicate id in the list is counted', () => {
    expect(evaluate([pw([])], list(RED, RED), { entries: 2 }).duplicates).toBe(1);
  });
});

describe('checkKnownRed: the command line exits non-zero on each, zero on clean', () => {
  const CLI = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'scripts', 'checkKnownRed.mjs');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kr-'));
  const write = (n, o) => { const p = path.join(dir, n); fs.writeFileSync(p, JSON.stringify(o)); return p; };
  const run = (...files) => spawnSync('node', [CLI, ...files], { encoding: 'utf8' });
  // the real list is used by the CLI; one real id is enough to prove the exit codes without hard-coding the whole pile
  const real = JSON.parse(fs.readFileSync(path.join(path.dirname(CLI), '..', 'test', 'knownRed.json'), 'utf8')).entries;
  const pwId = real.find((e) => e.kind === 'playwright');
  const cell = (e, status) => {
    const m = /^e2e\/(.+?) > (.+) \[(.+)\]$/.exec(e.id);
    return { title: m[2], file: m[1], tests: [{ projectName: m[3], status }] };
  };
  const report = (specs) => ({ config: {}, suites: [{ title: 'f', file: 'f', specs }] });
  it('exit 1 with (a) on a failure that is not listed', () => {
    const r = run(write('a.json', report([{ title: 'invented failure', file: 'zzNotListed.spec.mjs', tests: [{ projectName: 'desktop', status: 'unexpected' }] }])));
    expect(r.status).toBe(1); expect(r.stdout).toContain('(a) NEW FAILURES');
  });
  it('exit 1 with (b) when a listed test passes', () => {
    const r = run(write('b.json', report([cell(pwId, 'expected')])));
    expect(r.status).toBe(1); expect(r.stdout).toContain('(b) STALE ENTRIES');
  });
  it('exit 0 when only listed tests fail', () => {
    const r = run(write('ok.json', report([cell(pwId, 'unexpected')])));
    expect(r.status, r.stdout).toBe(0);
  });
});

// ─── FINGERPRINTS (Opus audit 12/22/2026): a listed cell that fails for a NEW reason is no longer "still the known red" ───
const ERR = (msg, src = 'await expect(a).toBe(1);') => ({ message: msg, snippet: `   9 |  x\n> 10 |  ${src}\n     |  ^` });
const att = (e, status = 'failed') => ({ status, error: e, errors: [e] });
const fpReport = (...attempts) => ({ suites: [{ title: 'x.spec.mjs', file: 'x.spec.mjs', specs: [{ title: 'red one', file: 'x.spec.mjs', tests: [{ projectName: 'desktop', status: 'unexpected', results: attempts }] }] }] });
const E1 = ERR('Error: expect(received).toBe(expected)\n\nExpected: 1\nReceived: 2\n\nCall log:\n  - waiting 5000ms');
const E2 = ERR('Error: expect(received).toBe(expected)\n\nExpected: 1\nReceived: 3');
const withFp = (...f) => ({ entries: [{ id: RED, area: 'a', cause: 'c', kind: 'playwright', fingerprints: f }] });
describe('checkKnownRed: fingerprints (red-proof)', () => {
  const fp1 = errorFingerprint(E1);
  it('the same failure matches: still listed, not new', () => {
    const r = evaluate([fpReport(att(E1))], withFp(fp1), { entries: 1 });
    expect(r.newFailures).toEqual([]); expect(r.stillRed).toEqual([RED]); expect(r.mismatch).toEqual([]);
  });
  it('a DIFFERENT failure on a listed cell makes it unlisted (a new failure)', () => {
    const r = evaluate([fpReport(att(E2))], withFp(fp1), { entries: 1 });
    expect(r.newFailures).toEqual([RED]); expect(r.mismatch).toEqual([RED]); expect(r.stillRed).toEqual([]);
  });
  it('EVERY attempt must match: a second attempt with a new reason fails the cell', () => {
    expect(evaluate([fpReport(att(E1), att(E2))], withFp(fp1), { entries: 1 }).newFailures).toEqual([RED]);
    expect(evaluate([fpReport(att(E1), att(E1))], withFp(fp1), { entries: 1 }).newFailures).toEqual([]);
  });
  it('the spec line SOURCE TEXT is in the fingerprint; its line number and timings, paths and ports are not', () => {
    expect(errorFingerprint(ERR(E1.message, 'await expect(b).toBe(2);'))).not.toBe(fp1);
    const moved = { message: E1.message.replace('5000ms', '4999ms'), snippet: E1.snippet.replace('> 10 |', '> 99 |') };
    expect(errorFingerprint(moved)).toBe(fp1);
    expect(errorFingerprint({ message: '\x1b[31mError: boom at /home/runner/work/x/hostv2/e2e/a.mjs on localhost:4173\x1b[39m' })).toBe(errorFingerprint({ message: 'Error: boom at /Users/t/Code/y/hostv2/e2e/a.mjs on localhost:5555' }));
  });
  it('an entry WITHOUT a fingerprint keeps id-only matching, and is counted', () => {
    const r = evaluate([fpReport(att(E2))], { entries: [{ id: RED, kind: 'playwright', area: 'a', cause: 'c' }] }, { entries: 1 });
    expect(r.newFailures).toEqual([]); expect(r.noFingerprint).toBe(1);
  });
  it('the old-baseline list is matched the same way, and an id in both files is reported', () => {
    const oldL = { entries: [{ id: RED, kind: 'playwright', causeId: 'C24', fingerprint: fp1 }] };
    expect(evaluate([fpReport(att(E1))], { entries: [] }, { entries: 0 }, [], oldL).newFailures).toEqual([]);
    expect(evaluate([fpReport(att(E2))], { entries: [] }, { entries: 0 }, [], oldL).newFailures).toEqual([RED]);
    expect(evaluate([fpReport(att(E1))], withFp(fp1), { entries: 1 }, [], oldL).overlap).toEqual([RED]);
  });
  it('a listed cell that PASSES is still a stale notice', () => {
    const rep = { suites: [{ title: 'x.spec.mjs', file: 'x.spec.mjs', specs: [{ title: 'red one', file: 'x.spec.mjs', tests: [{ projectName: 'desktop', status: 'expected' }] }] }] };
    expect(evaluate([rep], withFp(fp1), { entries: 1 }).stale).toEqual([RED]);
  });
});

// ─── FAIL CLOSED (Opus finding 4/5): no recorded attempt, interrupted-only, or an errorless attempt can no longer pass a fingerprinted entry ───
describe('checkKnownRed: fingerprinted entries fail closed', () => {
  const fp1 = errorFingerprint(E1);
  const mm = (...a) => evaluate([fpReport(...a)], withFp(fp1), { entries: 1 });
  it('a blank error message has NO fingerprint (null), not the hash of nothing', () => {
    expect(errorFingerprint({ message: '' })).toBeNull();
    expect(errorFingerprint({ message: '  \n ', snippet: '> 3 |  x' })).toBeNull();
    expect(errorFingerprint(undefined)).toBeNull();
  });
  it('a failed cell with NO attempts recorded is a mismatch (it used to pass)', () => {
    expect(mm().mismatch).toEqual([RED]); expect(mm().newFailures).toEqual([RED]);
  });
  it('a cell whose only attempts are interrupted/skipped is a mismatch', () => {
    expect(mm({ status: 'interrupted' }, { status: 'skipped' }).newFailures).toEqual([RED]);
  });
  it('an ERRORLESS failed attempt is a mismatch, alone or beside a matching one', () => {
    expect(mm({ status: 'failed' }).newFailures).toEqual([RED]);
    expect(mm(att(E1), { status: 'failed' }).newFailures).toEqual([RED]);
  });
  it('control: the matching attempt still passes, and an id-only entry still ignores attempts', () => {
    expect(mm(att(E1)).newFailures).toEqual([]);
    expect(evaluate([fpReport()], { entries: [{ id: RED, kind: 'playwright', area: 'a', cause: 'c' }] }, { entries: 1 }).newFailures).toEqual([]);
  });
});
