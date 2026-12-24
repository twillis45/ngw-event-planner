// scripts/ciParity.sh derives its commands from .github/workflows/checks.yml, so it cannot drift by COPYING. It can still
// lose parity two ways: its skip rule swallows a new CI step without anyone noticing, or a job it reads is renamed.
// This pins both: the steps it skips are exactly the known ones, and the guards each job exists for still run.
import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const plan = execFileSync('sh', ['scripts/ciParity.sh', '--plan'], { cwd: ROOT, encoding: 'utf8' })
  .trim().split('\n').map((l) => { const [group, dir, cmd] = l.split('\t'); return { group, dir, cmd }; });
const ran = (g) => plan.filter((r) => r.group === g).map((r) => r.cmd);

describe('ciParity.sh runs what checks.yml runs', () => {
  it('skips only installs, the GitHub-only steps, the shard planner and the job-failed echo', () => {
    const skipped = plan.filter((r) => r.group === 'skip').map((r) => r.cmd);
    const known = (c) => c === 'npm ci' || /ci-stamp-only|ci-flag-only|e2ePlan/.test(c) || /^echo "::error::The fast checks did not pass/.test(c);
    expect(skipped.filter((c) => !known(c))).toEqual([]);
    expect(skipped.length).toBeGreaterThan(0);
    // and the converse: the steps that need GitHub or plan shards are never RUN here
    expect(plan.filter((r) => r.group !== 'skip' && /ci-stamp-only|ci-flag-only|e2ePlan/.test(r.cmd))).toEqual([]);
  });
  it('the fast job still runs its gates', () => {
    for (const c of ['npm run gate:knowledge', 'npm run test:unit:gated', 'npm run parity', 'npm run handoff:entries']) expect(ran('gate')).toContain(c);
    expect(ran('gate').some((c) => /react-scripts test .*spacingLadder/.test(c))).toBe(true);
  });
  it('jest, cra and the hostv2 build each run their one command', () => {
    expect(ran('jest')).toEqual(['CI=true npx react-scripts test --watchAll=false']);
    expect(ran('cra')).toEqual(['npm run gate:cra']);
    expect(ran('build')).toEqual(['npm run build']);
    expect(ran('tz').length).toBeGreaterThan(0);
  });
});
