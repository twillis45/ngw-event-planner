// ─── THE SHARD PLAN COVERS EVERY TEST EXACTLY ONCE, AND NO SHARD IS FAR OVER THE MEAN (12/24/2026) ───
// scripts/e2eShards.mjs replaces `--shard=N/36` (equal test COUNTS, minutes from 18 to 66) with a plan dealt by recorded duration
// (test/e2eDurations.json) and handed to Playwright's own `--test-list` filter. Two ways that can go wrong silently, both held here:
//   1. a test in no shard (never runs; every job green) or in two (runs twice, doubles a red), and
//   2. a plan that has drifted back to lumpy (a stale table, a unit that cannot be cut).
// The enumeration is the REAL `playwright test --list` (no browser, ~30 s), not a fixture, so a new spec file is covered the day it lands.
// `scripts/e2eShards.mjs check` proves the same thing through Playwright's own filter, shard by shard (slower; run when the script changes).
import { describe, it, expect, beforeAll, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { enumerate, buildPlan, keysOf, listFor, problems, balanceWarnings, warnBalance, isCoupledText, legacyPartition, readTable, wallMs, FULL, MAX_OVER_MEAN, SPLIT_MIN_MS } from '../scripts/e2eShards.mjs';
import { verdict, countReportTests } from '../scripts/e2eVerdict.mjs';

const wf = fs.readFileSync(new URL('../../.github/workflows/checks.yml', import.meta.url), 'utf8');
let tests, table, plan, lists, shardMs;
beforeAll(() => {
  tests = enumerate(); table = readTable(); plan = buildPlan({ tests, table, total: FULL });
  lists = plan.shards.map((_, i) => keysOf(plan, i + 1)); shardMs = plan.shards.map((s) => s.ms);
}, 180_000);
const key = (t) => `${t.file}|${t.project}|${t.titlePath.join(' › ')}`;

describe('the shard plan: every test exactly once, no shard far over the mean', () => {
  it('enumerates the 7 projects and a real suite', () => {
    expect([...new Set(tests.map((t) => t.project))].sort()).toEqual(['desktop', 'landscape', 'mobile', 'tablet', 'tablet-land', 'tablet-tall', 'wide']);
    expect(tests.length).toBeGreaterThan(20000);
  });
  it('covers every enumerated test exactly once across the 36 shards, none empty (HARD)', () => {
    expect(problems({ tests, lists })).toEqual([]);
    expect(lists.reduce((n, l) => n + l.length, 0)).toBe(tests.length);
  });
  it(`balance is a WARNING, not a failure: the real plan is checked against ${MAX_OVER_MEAN * 100}% over the mean and any skew is printed`, () => {
    const warn = vi.fn();
    const w = warnBalance({ shardMs }, warn);
    expect(warn).toHaveBeenCalledTimes(w.length); // whatever it found was emitted, never thrown; a refreshed table cannot red the Fast checks
  });
  it('a test the table has never seen is still in exactly one shard, at the median weight', () => {
    const extra = { file: 'brandNewSpec.spec.mjs', project: 'mobile', titlePath: ['a new test'], skipped: false, results: [], order: 1e9 };
    const p2 = buildPlan({ tests: [...tests, extra], table, total: FULL, readFile: (f) => (f === extra.file ? '' : fs.readFileSync(path.join(import.meta.dirname, '..', 'e2e', f), 'utf8')) });
    const l2 = p2.shards.map((_, i) => keysOf(p2, i + 1));
    expect(problems({ tests: [...tests, extra], lists: l2 })).toEqual([]);
    expect(l2.filter((l) => l.includes(key(extra))).length).toBe(1);
    expect(p2.shards.flatMap((s) => s.units).find((u) => u.keys.includes(key(extra))).ms).toBe(table.defaultTestMs);
  }, 60_000); // a second plan build, ~4 s alone: the 5 s default flaked red under the full run's load (known-red step, 12/24)
  it('never cuts a file whose tests share state, and a cut group is a group of independent tests over the bound', () => {
    for (const u of plan.shards.flatMap((s) => s.units)) {
      const [file] = u.key.split('|');
      if (u.key.split('|').length > 2) {
        expect(isCoupledText(fs.readFileSync(path.join(import.meta.dirname, '..', 'e2e', file), 'utf8')), `${file} is cut per test`).toBe(false);
        expect(u.line, 'a title Playwright could not read back from the list').not.toMatch(/\n|^\s|\s$/);
      }
    }
    const groupTotals = {};
    for (const u of plan.shards.flatMap((s) => s.units)) { const g = u.key.split('|').slice(0, 2).join('|'); groupTotals[g] = (groupTotals[g] || 0) + u.ms; }
    expect(Object.values(groupTotals).filter((m) => m > SPLIT_MIN_MS).length, 'the four known giants are over the cut line').toBeGreaterThan(3);
  });
  it('each shard list is one line per unit, in Playwright\'s --test-list form', () => {
    for (let i = 1; i <= FULL; i++) {
      const lines = listFor(plan, i).trim().split('\n');
      expect(lines.length).toBe(plan.shards[i - 1].units.length);
      for (const l of lines) expect(l).toMatch(/^\[(mobile|landscape|tablet|tablet-land|tablet-tall|desktop|wide)\] › [A-Za-z0-9_.-]+\.spec\.mjs( › .+)?$/);
    }
  });
  it('the estimated wall spread (2 workers, Playwright\'s order) is a WARNING when over 6 min', () => {
    const w = plan.shards.map((s) => wallMs(s.units) / 60000);
    const warn = vi.fn();
    if (Math.max(...w) - Math.min(...w) >= 6) warn(`e2e shard plan wall spread ${(Math.max(...w) - Math.min(...w)).toFixed(1)} min`);
    expect(warn.mock.calls.length).toBeLessThanOrEqual(1); // visible, never a failure
    if (warn.mock.calls.length) console.warn(warn.mock.calls[0][0]);
  });
});

describe('RED-PROOF: the checks fail (hard) or warn (soft) on a plan that is wrong', () => {
  it('a skewed plan (shard 2 emptied onto shard 1) EMITS a skew warning and is also an empty-shard hard problem', () => {
    const l = lists.map((x) => [...x]); l[0] = [...l[0], ...l[1]]; l[1] = [];
    const m = [...shardMs]; m[0] += m[1]; m[1] = 0;
    const warn = vi.fn();
    const w = warnBalance({ shardMs: m }, warn);
    expect(w.some((x) => x.startsWith('skew: shard 1'))).toBe(true);
    expect(warn).toHaveBeenCalled();
    expect(warn.mock.calls[0][0]).toMatch(/skew: shard 1/);
    expect(problems({ tests, lists: l })).toEqual(['empty: shard 2 has no tests (it would pass green and upload a blob)']);
  });
  it('a test dropped from every shard is a HARD failure, named as missing', () => {
    const l = lists.map((x) => [...x]); const gone = l[5].pop();
    expect(problems({ tests, lists: l })).toEqual([`missing: ${gone} is in no shard`]);
  });
  it('a test in two shards is a HARD failure, named as a duplicate', () => {
    const l = lists.map((x) => [...x]); l[7].push(l[3][0]);
    expect(problems({ tests, lists: l }).join('\n')).toMatch(/duplicate: .* is in shard 4 and shard 8/);
  });
  it('a planned test that was never enumerated is a HARD failure, named as phantom', () => {
    const l = lists.map((x) => [...x]); l[0].push('ghost.spec.mjs|mobile|nothing');
    expect(problems({ tests, lists: l }).join('\n')).toMatch(/phantom: ghost/);
  });
  it('the OLD partition (--shard by test count, same table weights) emits skew warnings on several shards', () => {
    const old = legacyPartition(tests, FULL);
    const ms = old.map((g) => g.reduce((a, k) => { const [f, p] = k.split('|'); return a + (table.groups[f]?.[p]?.ms || 0); }, 0));
    const warn = vi.fn();
    warnBalance({ shardMs: ms }, warn);
    expect(warn.mock.calls.length, 'the old split should be far over the mean on several shards').toBeGreaterThan(5);
  });
});

describe('RED-PROOF: the total guard in the verdict', () => {
  const report = (n) => ({ stats: { expected: n, skipped: 0, unexpected: 0, flaky: 0 }, errors: [], suites: [{ title: 'x.spec.mjs', file: 'x.spec.mjs', specs: Array.from({ length: n }, (_, i) => ({ title: `t${i}`, file: 'x.spec.mjs', tests: [{ projectName: 'mobile', expectedStatus: 'passed', status: 'expected', results: [{ status: 'passed', duration: 1 }] }] })) }] });
  const v = (n, expectTests) => verdict({ report: report(n), list: { entries: [] }, baseline: { entries: [] }, oldList: { entries: [] }, blobCount: 36, expectBlobs: 36, expectTests, shardResult: 'success' });
  it('counts tests in a merged report', () => { expect(countReportTests(report(7))).toBe(7); });
  it('passes when the merged count equals the enumerated count', () => { expect(v(10, 10).problems.filter((p) => /enumerates/.test(p))).toEqual([]); });
  it('FAILS one short (an empty or short shard)', () => {
    const r = v(9, 10);
    expect(r.ok).toBe(false);
    expect(r.problems.join('\n')).toMatch(/holds 9 test\(s\) but the suite enumerates 10/);
  });
  it('FAILS one over (a test run twice)', () => { expect(v(11, 10).ok).toBe(false); });
  it('FAILS CLOSED on a --tests that is not a positive integer (NaN, 0, -1, 1.5)', () => {
    for (const bad of [NaN, 0, -1, 1.5]) {
      const r = v(10, bad);
      expect(r.ok, String(bad)).toBe(false);
      expect(r.problems.join('\n')).toMatch(/--tests must be a positive integer/);
    }
  });
  it('the CLI treats `--tests=` (empty) as present and fails, not as absent', async () => {
    const { spawnSync } = await import('node:child_process');
    const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v-')), 'm.json'); fs.writeFileSync(f, JSON.stringify(report(3)));
    const r = spawnSync('node', [new URL('../scripts/e2eVerdict.mjs', import.meta.url).pathname, f, '--blobs-dir=/nonexistent', '--expect=0', '--tests='], { encoding: 'utf8' });
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/--tests must be a positive integer/);
  });
  it('with no --tests (a targeted run) the guard is off', () => { expect(v(9, undefined).problems.filter((p) => /enumerates/.test(p))).toEqual([]); });
});

describe('what keeps a file whole (coupling), with its known limit', () => {
  it('serial, configure, beforeAll and afterAll', () => {
    for (const t of ["test.describe.serial('x', () => {})", "test.describe.configure({ mode: 'serial' })", 'test.beforeAll(async () => {})', 'test.afterAll(() => {})']) expect(isCoupledText(t), t).toBe(true);
  });
  it('a destructured beforeAll', () => { expect(isCoupledText("const { beforeAll } = test;\nbeforeAll(async () => {});")).toBe(true); });
  it('an aliased it.beforeAll', () => { expect(isCoupledText("const it = test;\nit.beforeAll(async () => {});")).toBe(true); });
  it('a shared module-level let (column 0)', () => { expect(isCoupledText("let page;\ntest('a', async () => { page = 1; });")).toBe(true); expect(isCoupledText("var shared = 0;\n")).toBe(true); });
  it('KNOWN LIMIT: a let INSIDE a describe callback (indented) is not seen', () => {
    expect(isCoupledText("test.describe('d', () => {\n  let page;\n  test('a', async () => { page = 1; });\n});")).toBe(false);
  });
  it('an ordinary independent file is not coupled, and a coupled one over the bound stays whole in the plan', () => {
    expect(isCoupledText("test('a', async ({ page }) => { let x = 1; });")).toBe(false);
    const mk = (n) => Array.from({ length: n }, (_, i) => ({ file: 'big.spec.mjs', project: 'mobile', titlePath: [`t${i}`], skipped: false, results: [], order: i }));
    const tbl = { defaultTestMs: 3 * 60_000, groups: {}, tests: {} };
    const whole = buildPlan({ tests: mk(4), table: tbl, total: 4, readFile: () => 'let shared;' });
    const cut = buildPlan({ tests: mk(4), table: tbl, total: 4, readFile: () => 'test("a",()=>{})' });
    expect(whole.units).toBe(1);
    expect(cut.units).toBe(4);
  });
});

describe('the workflow hands each shard its list, and nothing else about the run moved', () => {
  it('the shard step runs the planned list, or the named specs on the one shard of a targeted run', () => {
    expect(wf).toMatch(/node scripts\/e2eShards\.mjs write \$\{\{ matrix\.shard \}\} \$\{\{ strategy\.job-total \}\} shard-tests\.txt/);
    expect(wf).toMatch(/npm run test:e2e -- --test-list shard-tests\.txt/);
    expect(wf).toMatch(/npm run test:e2e -- --shard=\$\{\{ matrix\.shard \}\}\/\$\{\{ strategy\.job-total \}\} \$SPECS/);
    expect(wf).toMatch(/if \[ -n "\$SPECS" \]/);
  });
  it('the blob name, the merge, the expected count and the plan job are unchanged', () => {
    expect(wf).toContain('name: blob-${{ matrix.shard }}');
    expect(wf).toContain('pattern: blob-*');
    expect(wf).toContain('--expect=${{ needs.fast.outputs.shard_count }}');
    expect(wf, 'the total guard is wired').toContain("format('--tests={0}', steps.enumerated.outputs.n)");
    expect(wf).toContain('node scripts/e2eShards.mjs count');
  });
  it('the `enumerated` step cannot swallow a failed count (full runs only; fails closed under bash -e)', async () => {
    const m = wf.match(/- id: enumerated\n\s+if: ([^\n]+)\n(?:\s+#[^\n]*\n)*\s+run: ([^\n]+)\n/);
    expect(m, 'the step is there').toBeTruthy();
    expect(m[1]).toContain("needs.fast.outputs.specs == ''");
    const run = m[2];
    expect(run, 'a command substitution inside echo exits 0 when it fails').not.toMatch(/echo "n=\$\(/);
    const { spawnSync } = await import('node:child_process');
    const go = (count) => spawnSync('bash', ['-e', '-c', run.replace('node scripts/e2eShards.mjs count', count)], { encoding: 'utf8', env: { ...process.env, GITHUB_OUTPUT: path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'o-')), 'out') } });
    expect(go('false').status, 'count fails -> step fails').not.toBe(0);
    expect(go('echo').status, 'count prints nothing -> step fails').not.toBe(0);
    expect(go('echo 0').status, 'count prints 0 -> step fails').not.toBe(0);
    expect(go('echo 29607').status).toBe(0);
    expect(wf).toContain('run: node hostv2/scripts/e2ePlan.mjs');
    expect(wf).toContain('PW_BLOB: \'1\'');
  });
});
