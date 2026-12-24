// ─── THE SHARD PLAN COVERS EVERY TEST EXACTLY ONCE, AND NO SHARD IS FAR OVER THE MEAN (12/24/2026) ───
// scripts/e2eShards.mjs replaces `--shard=N/36` (equal test COUNTS, minutes from 18 to 66) with a plan dealt by recorded duration
// (test/e2eDurations.json) and handed to Playwright's own `--test-list` filter. Two ways that can go wrong silently, both held here:
//   1. a test in no shard (never runs; every job green) or in two (runs twice, doubles a red), and
//   2. a plan that has drifted back to lumpy (a stale table, a unit that cannot be cut).
// The enumeration is the REAL `playwright test --list` (no browser, ~30 s), not a fixture, so a new spec file is covered the day it lands.
// `scripts/e2eShards.mjs check` proves the same thing through Playwright's own filter, shard by shard (slower; run when the script changes).
import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { enumerate, buildPlan, keysOf, listFor, problems, legacyPartition, readTable, wallMs, FULL, MAX_OVER_MEAN, SPLIT_MIN_MS } from '../scripts/e2eShards.mjs';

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
  it('covers every enumerated test exactly once across the 36 shards', () => {
    expect(problems({ tests, lists, shardMs }).filter((p) => !p.startsWith('skew'))).toEqual([]);
    expect(lists.reduce((n, l) => n + l.length, 0)).toBe(tests.length);
  });
  it(`no shard plans more than ${MAX_OVER_MEAN * 100}% over the mean minutes`, () => {
    expect(problems({ tests, lists, shardMs })).toEqual([]);
  });
  it('a test the table has never seen is still in exactly one shard, at the median weight', () => {
    const extra = { file: 'brandNewSpec.spec.mjs', project: 'mobile', titlePath: ['a new test'], skipped: false, results: [], order: 1e9 };
    const p2 = buildPlan({ tests: [...tests, extra], table, total: FULL, readFile: (f) => (f === extra.file ? '' : fs.readFileSync(path.join(import.meta.dirname, '..', 'e2e', f), 'utf8')) });
    const l2 = p2.shards.map((_, i) => keysOf(p2, i + 1));
    expect(problems({ tests: [...tests, extra], lists: l2, shardMs: p2.shards.map((s) => s.ms) })).toEqual([]);
    expect(l2.filter((l) => l.includes(key(extra))).length).toBe(1);
    expect(p2.shards.flatMap((s) => s.units).find((u) => u.keys.includes(key(extra))).ms).toBe(table.defaultTestMs);
  }, 60_000); // a second plan build, ~4 s alone: the 5 s default flaked red under the full run's load (known-red step, 12/24)
  it('never cuts a file whose tests share state, and a cut group is a group of independent tests over the bound', () => {
    for (const u of plan.shards.flatMap((s) => s.units)) {
      const [file] = u.key.split('|');
      if (u.key.split('|').length > 2) {
        expect(fs.readFileSync(path.join(import.meta.dirname, '..', 'e2e', file), 'utf8'), `${file} is cut per test`).not.toMatch(/describe\.serial|mode:\s*['"]serial['"]|describe\.configure|test\.(beforeAll|afterAll)\b/);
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
  it('the estimated wall of the slowest shard sits within a few minutes of the fastest (2 workers, Playwright\'s order)', () => {
    const w = plan.shards.map((s) => wallMs(s.units) / 60000);
    expect(Math.max(...w) - Math.min(...w)).toBeLessThan(6);
  });
});

describe('RED-PROOF: the checks fail on a plan that is wrong', () => {
  it('a skewed plan (shard 2 emptied onto shard 1) is named as skew', () => {
    const l = lists.map((x) => [...x]); l[0] = [...l[0], ...l[1]]; l[1] = [];
    const m = [...shardMs]; m[0] += m[1]; m[1] = 0;
    const p = problems({ tests, lists: l, shardMs: m });
    expect(p.some((x) => x.startsWith('skew: shard 1'))).toBe(true);
    expect(p.filter((x) => !x.startsWith('skew'))).toEqual([]);
  });
  it('a test dropped from every shard is named as missing', () => {
    const l = lists.map((x) => [...x]); const gone = l[5].pop();
    expect(problems({ tests, lists: l, shardMs })).toEqual([`missing: ${gone} is in no shard`]);
  });
  it('a test in two shards is named as a duplicate', () => {
    const l = lists.map((x) => [...x]); l[7].push(l[3][0]);
    expect(problems({ tests, lists: l, shardMs }).join('\n')).toMatch(/duplicate: .* is in shard 4 and shard 8/);
  });
  it('a planned test that was never enumerated is named as phantom', () => {
    const l = lists.map((x) => [...x]); l[0].push('ghost.spec.mjs|mobile|nothing');
    expect(problems({ tests, lists: l, shardMs }).join('\n')).toMatch(/phantom: ghost/);
  });
  it('the OLD partition (--shard by test count, same table weights) fails the same bound', () => {
    const old = legacyPartition(tests, FULL);
    const ms = old.map((g) => g.reduce((a, k) => { const [f, p] = k.split('|'); return a + (table.groups[f]?.[p]?.ms || 0); }, 0));
    const p = problems({ tests, lists: plan.shards.map((_, i) => keysOf(plan, i + 1)), shardMs: ms });
    expect(p.filter((x) => x.startsWith('skew')).length, 'the old split should be far over the mean on several shards').toBeGreaterThan(5);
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
    expect(wf).toContain('run: node hostv2/scripts/e2ePlan.mjs');
    expect(wf).toContain('PW_BLOB: \'1\'');
  });
});
