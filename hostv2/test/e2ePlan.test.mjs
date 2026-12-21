// ─── THE E2E SHARD PLAN AND THE PARTIAL RUN, PROVED WITHOUT A BROWSER (12/21/2026) ───
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { plan } from '../scripts/e2ePlan.mjs';
import { stampWhatsNew, PLACEHOLDER_THROUGH } from '../../scripts/calver.mjs';
import { decide, REQUIRED, FILE } from '../../scripts/ci-stamp-only.mjs';

describe('e2ePlan: full matrix by default, one shard for named specs, no flags', () => {
  it('empty specs -> shards 1..36, unchanged', () => {
    const p = plan('');
    expect(p.shards).toEqual(Array.from({ length: 36 }, (_, i) => i + 1));
    expect(p.shardCount).toBe(36);
    expect(p.specs).toBe('');
  });
  it('named specs -> one shard, specs normalized', () => {
    const p = plan('  e2e/a.spec.mjs   e2e/b-c_d.spec.mjs ');
    expect(p).toEqual({ shards: [1], shardCount: 1, specs: 'e2e/a.spec.mjs e2e/b-c_d.spec.mjs' });
  });
  it('rejects flags, other paths, traversal and shell characters', () => {
    for (const bad of ['--list', '--grep-invert=.', 'e2e/a.spec.mjs --list', 'src/App.js', 'e2e/../x.spec.mjs', 'e2e/a.spec.mjs;rm', 'a.spec.mjs', 'e2e/a.spec.js']) {
      expect(() => plan(bad), bad).toThrow(/rejected/);
    }
  });
});

describe('a targeted run cannot count as the full e2e', () => {
  const wf = fs.readFileSync(new URL('../../.github/workflows/checks.yml', import.meta.url), 'utf8');
  it('the verdict job is renamed when specs is set, and the partial run has its own concurrency group', () => {
    expect(wf).toContain("name: ${{ needs.fast.outputs.specs == '' && 'e2e' || 'e2e (partial)' }}");
    expect(wf).toMatch(/inputs\.specs != '' && '-partial'/);
  });
  it('ci-stamp-only does not accept a previous head whose only e2e check is "e2e (partial)"', () => {
    const beforeText = `[\n  { "date": "2026-12-07", "through": "${PLACEHOLDER_THROUGH}", "headline": "H", "bullets": ["B."] }\n]\n`;
    const afterText = stampWhatsNew(beforeText, 'v2026.12.07.4').text;
    const args = (name) => ({ event: 'pull_request', before: 'a'.repeat(40), files: [FILE], beforeText, afterText, runs: REQUIRED.map((n) => ({ name: n === 'e2e' ? name : n, status: 'completed', conclusion: 'success' })) });
    expect(decide(args('e2e'))[0], 'control: a real e2e success is accepted').toBe(true);
    const [ok, why] = decide(args('e2e (partial)'));
    expect(ok).toBe(false);
    expect(why).toContain('"e2e" is missing');
  });
});
