// scripts/ciParity.sh reads its commands from .github/workflows/checks.yml (no second list). What can still slip past it is a NEW step
// or job its rules do not run. `--plan` prints every step it skips (group skip) and every job it does not read (group job); this test
// fails until each is named below, so nothing becomes invisible silently. The fixture tests prove the guard sees a fake job and a
// fake `npm ci ; newgate` step (they were red against the first version of the script).
import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, cpSync, readFileSync, writeFileSync, symlinkSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const planOf = (cwd) => execFileSync('sh', ['scripts/ciParity.sh', '--plan'], { cwd, encoding: 'utf8' })
  .trim().split('\n').map((l) => { const [group, dir, cmd] = l.split('\t'); return { group, dir, cmd }; });

// Everything not run, named whole and anchored. A new entry is a decision, made here.
const KNOWN_SKIPPED = [
  /^npm ci$/,
  /^node scripts\/ci-stamp-only\.mjs$/,
  /^node scripts\/ci-flag-only\.mjs$/,
  /^node hostv2\/scripts\/e2ePlan\.mjs$/,
  /^echo "::error::The fast checks did not pass \(result: \$\{\{ needs\.fast\.result \}\}\); the jest suites did not run\. See job 'fast'\." ; exit 1$/,
];
const KNOWN_JOBS = ['backend', 'e2e', 'e2e-shard', 'rls-postgres', 'webkit-critical'];
const unnamed = (plan) => [
  ...plan.filter((r) => r.group === 'skip' && !KNOWN_SKIPPED.some((re) => re.test(r.cmd))).map((r) => `skip: ${r.cmd}`),
  ...plan.filter((r) => r.group === 'job' && !KNOWN_JOBS.includes(r.cmd)).map((r) => `job: ${r.cmd}`),
];
const ran = (plan, g) => plan.filter((r) => r.group === g).map((r) => r.cmd);

// A scratch git repo holding the script and a doctored checks.yml; node_modules symlinked so js-yaml resolves.
const scratch = (edit) => {
  const d = mkdtempSync(join(tmpdir(), 'ciparity-'));
  mkdirSync(join(d, 'scripts')); mkdirSync(join(d, '.github/workflows'), { recursive: true });
  cpSync(join(ROOT, 'scripts/ciParity.sh'), join(d, 'scripts/ciParity.sh'));
  writeFileSync(join(d, '.github/workflows/checks.yml'), edit(readFileSync(join(ROOT, '.github/workflows/checks.yml'), 'utf8')));
  symlinkSync(join(ROOT, 'node_modules'), join(d, 'node_modules'));
  execFileSync('git', ['init', '-q'], { cwd: d });
  return d;
};

describe('ciParity.sh runs what checks.yml runs', () => {
  const plan = planOf(ROOT);
  it('every skipped step and every job it does not read is named here', () => {
    expect(unnamed(plan)).toEqual([]);
    expect(plan.filter((r) => r.group === 'job').map((r) => r.cmd).sort()).toEqual(KNOWN_JOBS);
  });
  it('the steps that need GitHub or plan shards are never RUN here', () => {
    expect(plan.filter((r) => !['skip', 'job'].includes(r.group) && /ci-stamp-only|ci-flag-only|e2ePlan/.test(r.cmd))).toEqual([]);
  });
  it('the fast job still runs its gates', () => {
    for (const c of ['npm run gate:knowledge', 'npm run test:unit:gated', 'npm run parity', 'npm run handoff:entries']) expect(ran(plan, 'gate')).toContain(c);
    expect(ran(plan, 'gate').some((c) => /react-scripts test .*spacingLadder/.test(c))).toBe(true);
  });
  it('jest, cra and the hostv2 build each run their one command', () => {
    expect(ran(plan, 'jest')).toEqual(['CI=true npx react-scripts test --watchAll=false']);
    expect(ran(plan, 'cra')).toEqual(['npm run gate:cra']);
    expect(ran(plan, 'build')).toEqual(['npm run build']);
    expect(ran(plan, 'tz').length).toBeGreaterThan(0);
  });
  it('a NEW job in checks.yml is printed, so the guard fails until it is named', () => {
    const d = scratch((y) => `${y.trimEnd()}\n  zzfake:\n    runs-on: ubuntu-latest\n    steps:\n      - run: echo hi\n`);
    try { expect(unnamed(planOf(d))).toEqual(['job: zzfake']); } finally { rmSync(d, { recursive: true, force: true }); }
  });
  it('a `run: |` step that starts with `npm ci` and adds a gate is printed whole, not read as npm ci', () => {
    const d = scratch((y) => y.replace('      - run: npm run handoff:entries', '      - run: |\n          npm ci\n          npm run zzNewGate\n      - run: npm run handoff:entries'));
    try { expect(unnamed(planOf(d))).toEqual(['skip: npm ci ; npm run zzNewGate']); } finally { rmSync(d, { recursive: true, force: true }); }
  });
  it('a step with its own env: is printed as a skip, not run without it', () => {
    const d = scratch((y) => y.replace('      - run: npm run handoff:entries', '      - run: npm run handoff:entries\n        env:\n          X: "1"'));
    try { expect(unnamed(planOf(d))).toEqual(['skip: env: npm run handoff:entries']); } finally { rmSync(d, { recursive: true, force: true }); }
  });
  it('a step with `npm ci` anywhere in it is never run (it would wipe the real node_modules through the symlink)', () => {
    const d = scratch((y) => y.replace('      - run: npm run handoff:entries', '      - run: npm ci && npm run zzNewGate\n      - run: npm run handoff:entries'));
    try { expect(unnamed(planOf(d))).toEqual(['skip: npm ci && npm run zzNewGate']); } finally { rmSync(d, { recursive: true, force: true }); }
  });
  it('a new `uses:` step in a job it reads is printed (checkout and setup-node are the known ones)', () => {
    const d = scratch((y) => y.replace('      - run: npm run handoff:entries', '      - uses: actions/zzfake@v1\n      - run: npm run handoff:entries'));
    try { expect(unnamed(planOf(d))).toEqual(['skip: uses: actions/zzfake@v1']); } finally { rmSync(d, { recursive: true, force: true }); }
  });
  it('--only refuses a name outside gate,cra,jest,tz,build (exit 2)', () => {
    for (const a of ['--only=gatee,build', '--only=', '--bogus']) {
      let status = 0; try { execFileSync('sh', ['scripts/ciParity.sh', a], { cwd: ROOT, stdio: 'pipe' }); } catch (e) { status = e.status; }
      expect(status, a).toBe(2);
    }
  });
});
