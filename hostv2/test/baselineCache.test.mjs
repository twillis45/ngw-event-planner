// The cached clean-preview baseline (scripts/baseline.mjs). No browser: Playwright JSON fixtures, a throwaway
// git repo for SHAs and commit distance. The stale-cache con is tested directly: another SHA is refused.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { spawnSync, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cacheKey, specsHash, classify, parseResults, compareToBaseline } from '../scripts/baseline.mjs';

vi.setConfig({ testTimeout: 60_000 });
const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'baseline.mjs');
const SPECS = ['e2e/a.spec.mjs', 'e2e/b.spec.mjs'];

// A Playwright JSON report: tests = [[file, line, title, project, status]]
const report = (tests) => ({ suites: Object.values(tests.reduce((m, [file, line, title, project, status]) => {
  (m[file] ||= { title: file, file, specs: [] }).specs.push({ title, file, line, tests: [{ projectName: project, status }] }); return m; }, {})) });
const rows = (tests) => parseResults(report(tests));

describe('cache key', () => {
  it('changes with the SHA and with the spec list, not with spec order or a path prefix', () => {
    expect(cacheKey('aaa', SPECS)).not.toBe(cacheKey('bbb', SPECS));
    expect(cacheKey('aaa', SPECS)).not.toBe(cacheKey('aaa', [...SPECS, 'e2e/c.spec.mjs']));
    expect(cacheKey('aaa', SPECS)).toBe(cacheKey('aaa', [...SPECS].reverse()));
    expect(cacheKey('aaa', SPECS)).toBe(cacheKey('aaa', ['hostv2/e2e/a.spec.mjs', './e2e/b.spec.mjs']));
    expect(cacheKey('aaa', SPECS)).toBe(`aaa-${specsHash(SPECS)}`);
  });
});

describe('flaky classification', () => {
  const run1 = rows([['a.spec.mjs', 3, 'always', 'desktop', 'unexpected'], ['a.spec.mjs', 9, 'sometimes', 'desktop', 'unexpected'], ['a.spec.mjs', 20, 'fine', 'desktop', 'expected']]);
  const run2 = rows([['a.spec.mjs', 3, 'always', 'desktop', 'unexpected'], ['a.spec.mjs', 9, 'sometimes', 'desktop', 'expected'], ['a.spec.mjs', 20, 'fine', 'desktop', 'expected']]);
  it('a name failing in both runs is failing, in one run is flaky with its counts, in none is not recorded', () => {
    const { failing, flaky } = classify([run1, run2]);
    expect(failing.map((f) => f.name)).toEqual(['a.spec.mjs:3 always [desktop]']);
    expect(flaky).toEqual([expect.objectContaining({ name: 'a.spec.mjs:9 sometimes [desktop]', failedRuns: 1, of: 2 })]);
  });
});

const entryFor = (sha, tests) => { const { failing, flaky } = classify([rows(tests), rows(tests)]);
  return { sha, specsHash: specsHash(SPECS), specs: SPECS, projects: ['desktop'], runs: 2, buildHash: 'x:index-1.js', playwrightVersion: '1.65.2', failing, flaky }; };

describe('compare on fixtures', () => {
  const base = { sha: 's', specsHash: 'h', projects: ['desktop'], runs: 2, playwrightVersion: '1', failing: [], flaky: [] };
  const mk = (f, c) => ({ name: f, file: 'a', line: 1, title: 't', project: 'desktop', failedRuns: c, of: 2 });
  const e = { ...base, failing: [mk('a.spec.mjs:1 known [desktop]', 2), mk('a.spec.mjs:2 gone [desktop]', 2)], flaky: [mk('a.spec.mjs:3 flake [desktop]', 1)] };
  const now = rows([['a.spec.mjs', 1, 'known', 'desktop', 'unexpected'], ['a.spec.mjs', 2, 'gone', 'desktop', 'expected'], ['a.spec.mjs', 3, 'flake', 'desktop', 'unexpected'],
    ['a.spec.mjs', 4, 'broke', 'desktop', 'unexpected'], ['a.spec.mjs', 5, 'ok', 'desktop', 'expected'], ['a.spec.mjs', 6, 'wide one', 'wide', 'unexpected']]);
  it('splits NEW, FIXED, UNCHANGED, UNKNOWN (flaky never counts as known failing) and UNCOVERED', () => {
    expect(compareToBaseline(e, now)).toEqual({ new: ['a.spec.mjs:4 broke [desktop]'], unknown: ['a.spec.mjs:3 flake [desktop]'],
      unchanged: ['a.spec.mjs:1 known [desktop]'], fixed: ['a.spec.mjs:2 gone [desktop]'], uncovered: ['a.spec.mjs:6 wide one [wide]'] });
  });
  it('a baseline name that was not run now is not called fixed', () => {
    expect(compareToBaseline(e, rows([['a.spec.mjs', 5, 'ok', 'desktop', 'expected']])).fixed).toEqual([]);
  });
});

describe('the CLI against a throwaway repo', () => {
  let dir, repo, cache, c1, c2, c3;
  const g = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...a], { cwd: repo, encoding: 'utf8' }).trim();
  const cli = (...a) => spawnSync(process.execPath, [SCRIPT, ...a], { encoding: 'utf8', env: { PATH: process.env.PATH, BASELINE_REPO: repo, BASELINE_TIP_REF: 'main', BASELINE_DIR: cache } });
  const results = (tests) => { const f = path.join(dir, `r${Math.random()}.json`); fs.writeFileSync(f, JSON.stringify(report(tests))); return f; };
  const GOOD = [['a.spec.mjs', 1, 'known', 'desktop', 'unexpected'], ['a.spec.mjs', 2, 'fine', 'desktop', 'expected']];
  const put = (sha, tests) => { fs.mkdirSync(cache, { recursive: true });
    const en = entryFor(sha, tests); en.specsHash = specsHash(['a.spec.mjs']); fs.writeFileSync(path.join(cache, `${sha}-${specsHash(['a.spec.mjs'])}.json`), JSON.stringify(en)); return en; };
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'baseline-')); repo = path.join(dir, 'repo'); cache = path.join(dir, 'cache'); fs.mkdirSync(repo);
    g('init', '-q', '-b', 'main'); for (const n of ['1', '2', '3']) { fs.writeFileSync(path.join(repo, 'f'), n); g('add', '-A'); g('commit', '-q', '-m', n); if (n === '1') c1 = g('rev-parse', 'HEAD'); if (n === '2') c2 = g('rev-parse', 'HEAD'); }
    c3 = g('rev-parse', 'HEAD');
  });
  afterEach(() => { fs.rmSync(dir, { recursive: true, force: true }); });

  it('compare at the tip prints the sections and exits 0 when nothing is new', () => {
    put(c3, GOOD);
    const r = cli('compare', results(GOOD));
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toMatch(/NEW failures \(0\)/); expect(r.stdout).toMatch(/UNCHANGED[^\n]*\(1\)\n  a\.spec\.mjs:1 known \[desktop\]/);
  });
  it('exits 1 with the name under NEW when a test fails that the baseline did not', () => {
    put(c3, GOOD);
    const r = cli('compare', results([...GOOD, ['a.spec.mjs', 7, 'regressed', 'desktop', 'unexpected']]));
    expect(r.status).toBe(1); expect(r.stdout).toMatch(/NEW failures \(1\)[^\n]*\n  a\.spec\.mjs:7 regressed \[desktop\]/);
  });
  it('RED-PROOF: hand-edit the cache to drop a failing name and compare reports it as NEW', () => {
    const en = put(c3, GOOD); en.failing = []; fs.writeFileSync(path.join(cache, `${c3}-${specsHash(['a.spec.mjs'])}.json`), JSON.stringify(en));
    const r = cli('compare', results(GOOD));
    expect(r.status).toBe(1); expect(r.stdout).toMatch(/NEW failures \(1\)[^\n]*\n  a\.spec\.mjs:1 known \[desktop\]/);
  });
  it('REFUSES a SHA that is not the tip, loudly, and names the distance', () => {
    put(c1, GOOD);
    const r = cli('compare', results(GOOD), '--sha', c1);
    expect(r.status).toBe(2); expect(r.stderr).toMatch(/NOT main's tip/); expect(r.stderr).toMatch(/2 commit\(s\) ahead/); expect(r.stderr).toMatch(/Refusing/); expect(r.stdout).toBe('');
  });
  it('REFUSES the tip when only another SHA has a cache for this spec list', () => {
    put(c2, GOOD);
    const r = cli('compare', results(GOOD));
    expect(r.status).toBe(2); expect(r.stderr).toMatch(/other SHAs/); expect(r.stderr).toMatch(/NOT reused/);
  });
  it('--allow-stale uses the older SHA and warns with the commit distance', () => {
    put(c1, GOOD);
    const r = cli('compare', results(GOOD), '--sha', c1, '--allow-stale');
    expect(r.status).toBe(0); expect(r.stdout).toMatch(/--allow-stale: using a baseline 2 commit\(s\) behind/);
  });
  it('refuses a results file with no tests (a run that did not run)', () => {
    put(c3, GOOD);
    expect(cli('compare', results([])).status).toBe(2);
  });
});
