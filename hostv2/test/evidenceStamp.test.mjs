// ─── THE EVIDENCE STAMP, PROVED ON FIXTURE REPORTS (owner 12/23/2026, rules 6 and 10) ───
// scripts/evidenceStamp.mjs writes the facts a review needs. What the known-red gate cannot say it adds: a test that ran at the
// base and is gone, and a test that ran at the base and is now skipped. Each case is a tiny vitest report built in memory.
import { describe, it, expect, afterAll } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { statuses, compareReports, ratchetRows, renderStamp, RATCHETS } from '../scripts/evidenceStamp.mjs';

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'evidenceStamp.mjs');
const file = (name, ...a) => ({ name: `/x/hostv2/test/${name}`, status: a.some(([, s]) => s === 'failed') ? 'failed' : 'passed', assertionResults: a.map(([fullName, status]) => ({ fullName, status })) });
const report = (...files) => ({ testResults: files });
const id = (name, t) => `vitest:hostv2/test/${name} > ${t}`;

// The gate the script runs starts with preflight (ccf76c037), and preflight judges the branch under test, not the stamp: a finding
// there stops the gate before any report exists. So `node` on these spawns' PATH passes preflight only and runs everything else.
const STAND_IN = fs.mkdtempSync(path.join(os.tmpdir(), 'stamp-node-'));
fs.writeFileSync(path.join(STAND_IN, 'node'), `#!/bin/sh\ncase "$1" in */preflight.mjs) exit 0;; esac\nexec "${process.execPath}" "$@"\n`, { mode: 0o755 });
afterAll(() => fs.rmSync(STAND_IN, { recursive: true, force: true }));
const gateEnv = (target) => ({ ...process.env, PATH: `${STAND_IN}${path.delimiter}${process.env.PATH}`, KNOWN_RED_TARGET: target });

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

describe('evidenceStamp: every status that is not a run counts as not run', () => {
  it('pending, todo, skipped and disabled are all notrun (removing one from NOT_RUN must fail here)', () => {
    const s = statuses(report(file('a.test.mjs', ['a', 'pending'], ['b', 'todo'], ['c', 'skipped'], ['d', 'disabled'], ['e', 'passed'])));
    expect([...s.values()]).toEqual(['notrun', 'notrun', 'notrun', 'notrun', 'passed']);
  });
});

describe('evidenceStamp: ratchet files and the stamp text', () => {
  it('counts passed, failed and skipped per named ratchet file', () => {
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

describe('evidenceStamp: the ratchet files are one checked-in list (owner 12/23/2026, rule 2)', () => {
  const dir = path.join(path.dirname(SCRIPT), '..', 'test');
  it('the list is read from test/ratchetFiles.json, names its source, and holds the 9 files the landing scripts run', () => {
    const j = JSON.parse(fs.readFileSync(path.join(dir, 'ratchetFiles.json'), 'utf8'));
    expect(j.source).toMatch(/g2\.sh/);
    expect(RATCHETS).toEqual(j.files);
    expect(j.files).toHaveLength(9);
    expect(new Set(j.files).size).toBe(j.files.length);
  });
  it('every listed file exists, so a renamed ratchet fails here instead of vanishing from the stamp', () => {
    expect(RATCHETS.filter((n) => !fs.existsSync(path.join(dir, n)))).toEqual([]);
  });
});

describe('evidenceStamp: it refuses to stamp what it cannot describe', () => {
  // KNOWN_RED_TARGET names no file: if the guard under test were broken, the script would run the gate on nothing, never on the whole suite.
  const run = (...a) => spawnSync('node', [SCRIPT, ...a], { encoding: 'utf8', env: gateEnv('test/no-such-file-for-the-stamp-test.mjs') });
  it('exits 2 when the head is not the checked-out commit (the stamp describes THIS tree)', () => {
    // A commit that is not HEAD, made here, so the test holds in a one-commit clone as CI makes (a HEAD~1 there does not exist; run 51473942259, 12/23/2026).
    const who = { GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.com', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.com' };
    const other = spawnSync('git', ['-C', path.dirname(SCRIPT), 'commit-tree', 'HEAD^{tree}', '-m', 'a commit that is not the checked-out one'], { encoding: 'utf8', env: { ...process.env, ...who } }).stdout.trim();
    expect(other).toMatch(/^[0-9a-f]{40}$/);
    const r = run('HEAD', other, path.join(os.tmpdir(), 'stamp-test-unused'));
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/is not the checked-out commit/);
  });
  it('exits 2 on an unknown revision, and on a wrong argument count', () => {
    expect(run('nosuchrev', 'HEAD', '/nonexistent-outdir-for-test').status).toBe(2);
    expect(run('HEAD').status).toBe(2);
  });
});

describe('evidenceStamp: what an earlier run left behind never becomes this stamp, and an error is a refusal', () => {
  // An unknown vitest option makes vitest crash before it writes a report. A target naming no file makes it write an EMPTY report (measured 12/23/2026).
  const go = (target, ...a) => spawnSync('node', [SCRIPT, ...a], { encoding: 'utf8', env: gateEnv(target) });
  const CRASH = '--no-such-option-for-the-stamp-test=1'; const NOTHING = 'test/no-such-file-for-the-stamp-test.mjs';
  const head = () => spawnSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8', cwd: path.dirname(SCRIPT) }).stdout.trim();
  const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'stamp-stale-'));
  it('a stale passing report and stale STAMP.md in the outdir are deleted first: a crashed gate gives exit 2 and no stamp', () => {
    const out = tmp();
    fs.mkdirSync(path.join(out, 'gate'));
    const passing = JSON.stringify(report(file('a.test.mjs', ['one', 'passed'])));
    fs.writeFileSync(path.join(out, 'gate', 'vitest.json'), passing);
    fs.writeFileSync(path.join(out, 'base-vitest.json'), passing);
    fs.writeFileSync(path.join(out, 'STAMP.md'), 'stale');
    const given = path.join(tmp(), 'given.json');
    fs.writeFileSync(given, JSON.stringify(report(file('a.test.mjs', ['one', 'passed']))));
    try {
      const r = go(CRASH, head(), head(), out, `--base-report=${given}`);
      expect(r.stderr).toMatch(/gate wrote no/);
      expect(fs.readFileSync(path.join(out, 'knownRedGate.log'), 'utf8')).toMatch(/vitest wrote no report/); // the crash itself, not an earlier stop
      expect(r.status).toBe(2);
      expect(fs.existsSync(path.join(out, 'STAMP.md'))).toBe(false);
    } finally { fs.rmSync(out, { recursive: true, force: true }); fs.rmSync(path.dirname(given), { recursive: true, force: true }); }
  });
  it('a gate whose report holds no test file ran nothing: exit 2, not a stamp that reads as a pass', () => {
    const out = tmp(); const given = path.join(tmp(), 'given.json');
    fs.writeFileSync(given, JSON.stringify(report(file('a.test.mjs', ['one', 'passed']))));
    try {
      const r = go(NOTHING, head(), head(), out, `--base-report=${given}`);
      expect(r.stderr).toMatch(/holds no test file/);
      expect(r.status).toBe(2);
      expect(fs.existsSync(path.join(out, 'STAMP.md'))).toBe(false);
    } finally { fs.rmSync(out, { recursive: true, force: true }); fs.rmSync(path.dirname(given), { recursive: true, force: true }); }
  });
  it('any other error (an outdir that is a file) is "could not stamp", exit 2: the uncaught-error exit code is 1, which is the gate\'s', () => {
    const dir = tmp(); const notADir = path.join(dir, 'file');
    fs.writeFileSync(notADir, 'x');
    try {
      const r = go(NOTHING, head(), head(), notADir);
      expect(r.stderr).toMatch(/could not stamp/);
      expect(r.status).toBe(2);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  });
  // A tiny real head: one small test file, so the gate really passes and the stamp reaches the comparison.
  const SMALL = 'test/leftoverCopies.test.mjs';
  it.each([['{"testResults":[]}', 'an empty vitest base report'], ['{"suites":[]}', 'an empty Playwright base report']])('%s (%s) cannot be a base: exit 2, never "vanished 0"', (body) => {
    const out = tmp(); const given = path.join(tmp(), 'given.json');
    fs.writeFileSync(given, body);
    try {
      const r = go(SMALL, head(), head(), out, `--base-report=${given}`);
      expect(r.stderr).toMatch(/base report holds no test/);
      expect(r.status).toBe(2);
      expect(fs.existsSync(path.join(out, 'STAMP.md'))).toBe(false);
    } finally { fs.rmSync(out, { recursive: true, force: true }); fs.rmSync(path.dirname(given), { recursive: true, force: true }); }
  });
  it('a --base-report that reads as null is refused, not silently replaced by a fresh run of the base', () => {
    const out = tmp(); const given = path.join(tmp(), 'given.json');
    fs.writeFileSync(given, 'null');
    try {
      const r = go(NOTHING, head(), head(), out, `--base-report=${given}`);
      expect(r.stderr).toMatch(/base report holds no test/);
      expect(r.status).toBe(2);
    } finally { fs.rmSync(out, { recursive: true, force: true }); fs.rmSync(path.dirname(given), { recursive: true, force: true }); }
  });
  it('a --base-report inside the outdir is refused (the cleanup would delete it) and left where it is', () => {
    const out = tmp(); const given = path.join(out, 'base-vitest.json');
    fs.writeFileSync(given, JSON.stringify(report(file('a.test.mjs', ['one', 'passed']))));
    try {
      const r = go(NOTHING, head(), head(), out, `--base-report=${given}`);
      expect(r.stderr).toMatch(/inside the outdir/);
      expect(r.status).toBe(2);
      expect(fs.existsSync(given)).toBe(true);
    } finally { fs.rmSync(out, { recursive: true, force: true }); }
  });
  it('an unreadable --base-report is "could not stamp", exit 2, before the gate runs (not an uncaught error, exit 1)', () => {
    const out = tmp(); const bad = path.join(out, 'bad.json');
    fs.writeFileSync(bad, '{not json');
    try {
      const r = go(NOTHING, head(), head(), out, `--base-report=${bad}`);
      expect(r.stderr).toMatch(/could not stamp: .*base-report/);
      expect(r.status).toBe(2);
    } finally { fs.rmSync(out, { recursive: true, force: true }); }
  });
});
