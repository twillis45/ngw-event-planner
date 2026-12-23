// ─── THE EVIDENCE STAMP, PROVED ON FIXTURE REPORTS (owner 12/23/2026, rules 6 and 10) ───
// scripts/evidenceStamp.mjs writes the facts a review needs. What the known-red gate cannot say it adds: a test that ran at the
// base and is gone, and a test that ran at the base and is now skipped. Each case is a tiny vitest report built in memory.
import { describe, it, expect } from 'vitest';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { statuses, compareReports, ratchetRows, renderStamp, RATCHET_FILE } from '../scripts/evidenceStamp.mjs';

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'evidenceStamp.mjs');
const file = (name, ...a) => ({ name: `/x/hostv2/test/${name}`, status: a.some(([, s]) => s === 'failed') ? 'failed' : 'passed', assertionResults: a.map(([fullName, status]) => ({ fullName, status })) });
const report = (...files) => ({ testResults: files });
const id = (name, t) => `vitest:hostv2/test/${name} > ${t}`;

describe('evidenceStamp: what the gate cannot say about a head against its base', () => {
  it('a test that ran at the base and is absent from the head is VANISHED', () => {
    const base = report(file('a.test.mjs', ['one', 'passed'], ['two', 'passed']));
    const head = report(file('a.test.mjs', ['one', 'passed']));
    expect(compareReports(base, head)).toEqual({ vanished: [id('a.test.mjs', 'two')], skipped: [], newSkipped: [] });
  });
  it('a test that ran at the base and is skipped, pending or todo at the head is SKIPPED, not vanished', () => {
    const base = report(file('a.test.mjs', ['one', 'passed'], ['two', 'failed'], ['three', 'passed']));
    const head = report(file('a.test.mjs', ['one', 'skipped'], ['two', 'todo'], ['three', 'passed']));
    expect(compareReports(base, head)).toEqual({ vanished: [], skipped: [id('a.test.mjs', 'one'), id('a.test.mjs', 'two')], newSkipped: [] });
  });
  it('a whole deleted file vanishes every test it held', () => {
    const base = report(file('a.test.mjs', ['one', 'passed']), file('b.test.mjs', ['x', 'passed'], ['y', 'failed']));
    expect(compareReports(base, report(file('a.test.mjs', ['one', 'passed']))).vanished).toEqual([id('b.test.mjs', 'x'), id('b.test.mjs', 'y')]);
  });
  it('a test that was already skipped at the base, and one that stays red or green, are not reported', () => {
    const base = report(file('a.test.mjs', ['one', 'skipped'], ['two', 'failed'], ['three', 'passed']));
    const head = report(file('a.test.mjs', ['one', 'skipped'], ['two', 'failed'], ['three', 'passed']));
    expect(compareReports(base, head)).toEqual({ vanished: [], skipped: [], newSkipped: [] });
  });
  it('a skipped test the base report never held is listed apart, so a new .skip cannot hide as "new"', () => {
    const head = report(file('a.test.mjs', ['one', 'passed'], ['brand new', 'skipped']));
    expect(compareReports(report(file('a.test.mjs', ['one', 'passed'])), head).newSkipped).toEqual([id('a.test.mjs', 'brand new')]);
  });
  it('reads ids with checkKnownRed results(): same id format, and every skipped test is kept as notrun', () => {
    const s = statuses(report(file('a.test.mjs', ['p', 'passed'], ['f', 'failed'], ['s', 'skipped'])));
    expect([...s]).toEqual([[id('a.test.mjs', 'p'), 'passed'], [id('a.test.mjs', 'f'), 'failed'], [id('a.test.mjs', 's'), 'notrun']]);
  });
});

describe('evidenceStamp: ratchet files and the stamp text', () => {
  it('names a ratchet file by its suffix, and counts passed, failed and skipped per file', () => {
    expect(['singleSourceRatchets.test.mjs', 'tripScreenCensus.test.mjs'].every((n) => RATCHET_FILE.test(n))).toBe(true);
    expect(RATCHET_FILE.test('aSettleIsSavedWithTheEvent.test.mjs')).toBe(false);
    const rows = ratchetRows(report(file('xRatchet.test.mjs', ['a', 'passed'], ['b', 'failed'], ['c', 'skipped'])), ['xRatchet.test.mjs', 'missingRatchet.test.mjs']);
    expect(rows).toEqual([
      { name: 'xRatchet.test.mjs', status: 'failed', passed: 1, failed: 1, skipped: 1 },
      { name: 'missingRatchet.test.mjs', status: 'not in report', passed: 0, failed: 0, skipped: 0 },
    ]);
  });
  it('the stamp carries every required fact and no verdict word of its own', () => {
    const text = renderStamp({
      base: 'b'.repeat(40), head: 'h'.repeat(40), tree: 't'.repeat(40), statusBefore: '', statusAfter: ' M x', machine: 'm', node: 'v0', tags: 3, time: 'T',
      gateExit: 0, gateLast: 'last line', gateLog: '/l', ratchets: [], ratchetRule: 'r', diffStat: '1 file changed', baseSource: 'src',
      cmp: { vanished: [id('a.test.mjs', 'gone')], skipped: [], newSkipped: [] },
    });
    for (const must of ['base: ' + 'b'.repeat(40), 'tree hash', 'git status --porcelain before', 'node: v0', 'git tag count: 3', 'TZ=America/New_York', 'last line', 'git diff --stat', 'gone']) expect(text).toContain(must);
    expect(text.replace('Facts only. Written by scripts/evidenceStamp.mjs; nothing here is a judgment.', '')).not.toMatch(/\b(ok|score|scored|met|good|green|pass|clean)\b/i);
  });
});

describe('evidenceStamp: it refuses to stamp what it cannot describe', () => {
  // KNOWN_RED_TARGET names no file: if the guard under test were broken, the script would run the gate on nothing, never on the whole suite.
  const run = (...a) => spawnSync('node', [SCRIPT, ...a], { encoding: 'utf8', env: { ...process.env, KNOWN_RED_TARGET: 'test/no-such-file-for-the-stamp-test.mjs' } });
  it('exits 2 when the head is not the checked-out commit (the stamp describes THIS tree)', () => {
    const r = run('HEAD', 'HEAD~1', path.join(os.tmpdir(), 'stamp-test-unused'));
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/is not the checked-out commit/);
  });
  it('exits 2 on an unknown revision, and on a wrong argument count', () => {
    expect(run('nosuchrev', 'HEAD', '/nonexistent-outdir-for-test').status).toBe(2);
    expect(run('HEAD').status).toBe(2);
  });
});
