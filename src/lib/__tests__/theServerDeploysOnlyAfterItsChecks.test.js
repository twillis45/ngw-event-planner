// ─── THE SERVER DEPLOYS ONLY AFTER ITS CHECKS PASS (NT7, 12/30/2026) ───
//
// render.yaml said `autoDeploy: true`: every commit on the branch went live
// while the checks were still running. Render's Blueprint field for waiting is
// `autoDeployTrigger: checksPass` (render.com/docs/blueprint-spec, read
// 12/30/2026); left out, an existing service keeps whatever it had.
import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';

const ROOT = path.join(__dirname, '..', '..', '..');
const { services } = yaml.load(fs.readFileSync(path.join(ROOT, 'render.yaml'), 'utf8'));

test.each(services.map((s) => [s.name, s]))('%s waits for the checks', (_name, svc) => {
  expect(svc.autoDeployTrigger).toBe('checksPass');
  expect(svc).not.toHaveProperty('autoDeploy');
});

test('the branch Render deploys runs checks on push, or nothing would ever deploy', () => {
  const ci = yaml.load(fs.readFileSync(path.join(ROOT, '.github/workflows/checks.yml'), 'utf8'));
  const on = ci.on || ci[true];
  expect(on.push.branches).toContain('main');
});
