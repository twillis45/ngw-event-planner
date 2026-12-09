// A FLAG-ONLY PR TAKES THE SHORT PATH (owner, 12/9/2026): a PR that changes only
// the ?neu=1 CSS skips the heavy jobs except the app build; main runs all.
import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';

const ROOT = path.join(__dirname, '..', '..', '..');
const wf = yaml.load(fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'checks.yml'), 'utf8'));

describe('the flag-only short path', () => {
  test('the gate decides it, on a pull_request only', () => {
    const steps = wf.jobs.fast.steps.filter((s) => s.id === 'flag');
    expect(steps).toHaveLength(1);
    expect(steps[0].run).toBe('node scripts/ci-flag-only.mjs');
    expect(wf.jobs.fast.outputs.flag_only).toContain('steps.flag.outputs.flag_only');
  });
  test('the heavy jobs skip on it; the one app build that compiles the CSS never does', () => {
    for (const j of ['jest', 'e2e-shard', 'e2e', 'backend', 'cra-build', 'webkit-critical']) {
      expect(String(wf.jobs[j].if)).toContain("needs.fast.outputs.flag_only != 'true'");
    }
    const kept = Object.keys(wf.jobs).filter((j) => j !== 'fast' && String(wf.jobs[j].if || '').includes('stamp_only') && !String(wf.jobs[j].if).includes('flag_only'));
    expect(kept).toHaveLength(1);
    expect(kept[0]).toMatch(/-build$/);
    expect(kept[0]).not.toBe('cra-build');
  });
  test('the decision: only flag CSS (with its tests and notes) is a yes, on a PR or a push to main; anything else is a no', async () => {
    const src = fs.readFileSync(path.join(ROOT, 'scripts', 'ci-flag-only.mjs'), 'utf8');
    // The rules, read from the script itself (it is an ES module the jest run does not import).
    expect(src).toContain('neu(-[a-z]+)?\\.css$/');
    expect(src).toContain("if (event !== 'pull_request' && event !== 'push') return [false, 'not a pull_request or push run'];");
    // A push reads its own range; a new branch's all-zero "before" is no range at all.
    expect(src).toContain('/^0+$/.test(x)');
    const wf = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'checks.yml'), 'utf8');
    expect(wf).toContain('BASE: ${{ github.event.pull_request.base.sha || github.event.before }}');
  });
});
