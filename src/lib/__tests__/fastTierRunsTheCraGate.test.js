// ─── A WARNING THAT LANDS IS A WARNING THAT FAILS LATER ────────────────────
//
// The CRA warning gate (`npm run gate:cra`, scripts/cra-build-gate.mjs) lived
// only in the `cra-build` job and in `verify:push`. A change that introduced an
// ESLint warning therefore passed the fast tier and failed after landing (the
// 155cbf32a fix was exactly that). The fast tier now runs the SAME script, so
// the failure arrives with the change that caused it.
//
// One source: the step calls the package.json script; it does not restate the
// build or the baseline. A source-text gate is direct evidence here (the claim
// is "this job declares this step"), see seamRunsInCi.test.js.
import fs from 'fs';
import path from 'path';

const ROOT = path.join(__dirname, '..', '..', '..');
const yml = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'checks.yml'), 'utf8');

// The text of one top-level job: from `  <id>:` to the next job at the same indent.
function job(id) {
  const m = yml.match(new RegExp(`^  ${id}:\\n([\\s\\S]*?)(?=^  [a-z0-9-]+:\\n|(?![\\s\\S]))`, 'm'));
  return m ? m[1] : '';
}
const runs = (text) => text.split('\n')
  .map((l) => l.match(/^\s*-?\s*run:\s*(.+)$/)).filter(Boolean).map((m) => m[1].trim());

describe('the fast tier runs the CRA warning gate', () => {
  test('the fast job runs `npm run gate:cra`, the same script as verify:push', () => {
    expect(runs(job('fast'))).toContain('npm run gate:cra');
  });
  test('and the script exists, once, in package.json', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    expect(pkg.scripts['gate:cra']).toMatch(/cra-build-gate\.mjs/);
  });
});
