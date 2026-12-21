// ─── THE FAST GATE, THE NIGHTLY, AND THE STAMP SKIP (owner, 12/7/2026) ───────
//
// checks.yml job `fast` runs the cheap checks once, and the 36 e2e shards and
// the 3-zone jest wait for it. A SKIPPED job reports as passing to branch
// protection, so what must hold is not only "they wait" but "a failed gate
// still turns something required red" and "only a verified stamp-only push may
// skip the heavy jobs". These pin the wiring; ci-stamp-only.mjs's decision
// table is pinned in hostv2/test/whatsNewStamp.test.mjs.
import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';

const ROOT = path.join(__dirname, '..', '..', '..');
const text = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'checks.yml'), 'utf8');
const wf = yaml.load(text);

// The shard list is no longer written in the matrix: the matrix reads `fast`'s plan step (hostv2/scripts/e2ePlan.mjs, 36 shards or one
// for a targeted run). Resolve it the way the workflow does, by running that step's script.
const planOf = (wf, specs = '') => {
  const step = wf.jobs.fast.steps.find((s) => s.id === 'plan');
  expect(step && step.run).toMatch(/hostv2\/scripts\/e2ePlan\.mjs/);
  const out = path.join(require('os').tmpdir(), `plan-${process.pid}-${Math.random().toString(36).slice(2)}`);
  fs.writeFileSync(out, '');
  require('child_process').execFileSync('node', [path.join(ROOT, 'hostv2', 'scripts', 'e2ePlan.mjs')], { env: { ...process.env, SPECS: specs, GITHUB_OUTPUT: out }, stdio: 'pipe' });
  const o = Object.fromEntries(fs.readFileSync(out, 'utf8').split('\n').filter(Boolean).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
  return { shards: JSON.parse(o.shards), count: Number(o.shard_count) };
};
const MATRIX = "${{ fromJSON(needs.fast.outputs.shards) }}";
const on = wf.on || wf[true];
const needs = (j) => [].concat(wf.jobs[j].needs || []);
// Every job but the gate itself is heavy, read from the workflow rather than
// listed by name: a job added later without `needs: fast` fails here, and this
// file never names a hostv2 path, so it is not a hostv2 text gate (the ratchet
// in textGateRatchet.test.js counts any code that says "hostv2").
// The one exception is chosen, not forgotten: rls-postgres is its own cheap job
// that neither waits on the gate nor skips on a stamp-only push (checks.yml says
// why above the job), so it is not a required check the stamp skip reads.
const INDEPENDENT = ['rls-postgres'];
const HEAVY = Object.keys(wf.jobs).filter((j) => j !== 'fast' && !INDEPENDENT.includes(j));

describe('the fast gate', () => {
  test('an independent job really is independent: no gate to wait on, no skip to hide behind', () => {
    for (const j of INDEPENDENT) {
      expect(needs(j)).toEqual([]);
      expect(wf.jobs[j].if).toBeUndefined();
    }
  });

  test('every job but the gate and the independent ones is heavy (the premise of the list below)', () => {
    expect(HEAVY).toEqual(expect.arrayContaining(['jest', 'e2e-shard', 'e2e', 'backend', 'cra-build', 'webkit-critical']));
  });

  test('exists, and holds the checks that used to fail late', () => {
    const runs = wf.jobs.fast.steps.map((s) => s.run || '').join('\n');
    for (const c of ['npm run gate:knowledge', 'npm run test:unit', 'spacingLadder', 'outwardLinesFixture', 'npm run parity']) expect(runs).toContain(c);
  });

  test('the 36 shards and the 3-zone jest wait for it', () => {
    expect(needs('e2e-shard')).toContain('fast');
    expect(needs('jest')).toContain('fast');
    expect(wf.jobs['e2e-shard'].strategy.matrix.shard).toBe(MATRIX);
    expect(planOf(wf).shards).toHaveLength(36);
  });

  test('every heavy job reads stamp_only, and none can start before the gate', () => {
    for (const j of HEAVY) {
      expect(needs(j)).toContain('fast');
      expect(String(wf.jobs[j].if)).toContain("needs.fast.outputs.stamp_only != 'true'");
    }
  });

  test('a failed gate turns REQUIRED checks red, not skipped (skipped passes protection)', () => {
    // jest: runs on a failed gate and fails in its first step.
    expect(String(wf.jobs.jest.if)).toMatch(/!cancelled\(\)/);
    const first = wf.jobs.jest.steps[0];
    expect(String(first.if)).toContain("needs.fast.result != 'success'");
    expect(first.run).toMatch(/exit 1/);
    // e2e: runs on a failed gate (always) and its verdict step fails.
    expect(String(wf.jobs.e2e.if)).toMatch(/always\(\)/);
    const verdict = wf.jobs.e2e.steps.find((s) => s.name === 'Verdict');
    // A skipped matrix (failed gate) lands here and fails; so do cancelled and zero blobs.
    expect(String(verdict.if)).toContain("needs.e2e-shard.result == 'skipped'");
    expect(String(verdict.if)).toContain("needs.e2e-shard.result == 'cancelled'");
  });

  test('the vitest seam runs once, in the gate, and not in every shard', () => {
    const shardRuns = wf.jobs['e2e-shard'].steps.map((s) => s.run || '').join('\n');
    expect(shardRuns).not.toContain('test:unit');
  });

  test('the placeholder What\'s new `through` is accepted on a pull_request run only', () => {
    expect(wf.jobs.fast.env.WHATS_NEW_PLACEHOLDER_OK).toMatch(/github\.event_name == 'pull_request' && '1' \|\| ''/);
    for (const j of Object.keys(wf.jobs)) {
      if (j !== 'fast') expect(JSON.stringify(wf.jobs[j])).not.toContain('WHATS_NEW_PLACEHOLDER_OK');
    }
    expect(JSON.stringify(wf.env || {})).not.toContain('WHATS_NEW_PLACEHOLDER_OK');
  });

  test('ci-stamp-only.mjs lists exactly the required check names this file defines', () => {
    const src = fs.readFileSync(path.join(ROOT, 'scripts', 'ci-stamp-only.mjs'), 'utf8');
    const listed = JSON.parse(/export const REQUIRED = (\[.*?\]);/.exec(src)[1].replace(/'/g, '"'));
    // e2e-shard is a matrix of the e2e check, not a required check of its own.
    // `e2e` is named by an expression (12/21/2026): `e2e` on a full run, `e2e (partial)` on a targeted manual run, which therefore never
    // satisfies the stamp-only list. Resolve it to its full-run name, and require the partial name to differ.
    const E2E_NAME = "${{ needs.fast.outputs.specs == '' && 'e2e' || 'e2e (partial)' }}";
    expect(wf.jobs.e2e.name).toBe(E2E_NAME);
    const names = HEAVY.filter((j) => j !== 'e2e-shard').map((j) => (j === 'e2e' ? 'e2e' : wf.jobs[j].name || j));
    expect(listed.sort()).toEqual(names.sort());
  });
});

describe('the nightly', () => {
  test('is this workflow on a schedule, just after midnight Eastern, never a copy', () => {
    expect(on.schedule).toEqual([{ cron: '7 5 * * *' }]);
    // 05:07 UTC = 00:07 EST (UTC-5). Not 04:07, which is 11:07 PM EST.
    expect(Object.keys(wf.jobs)).toEqual(expect.arrayContaining(['fast', 'jest', 'e2e', 'e2e-shard']));
  });

  test('has its own concurrency group, so it and a merge never cancel each other', () => {
    expect(wf.concurrency.group).toMatch(/github\.event_name == 'schedule' && '-nightly'/);
    expect(wf.concurrency['cancel-in-progress']).toBe(true);
  });

  test('never deploys: the deploy takes only a push run of Checks', () => {
    const deploy = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'pages-from-source.yml'), 'utf8');
    expect(deploy.replace(/\s+/g, ' ')).toMatch(/github\.event\.workflow_run\.event == 'push'/);
  });
});
