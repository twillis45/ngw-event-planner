// Owner 12/10 "needs parity" on the over-budget step; canvas MN4.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
describe('over budget finds a way back under (MN4)', () => {
  const shell = read('HostShellV2.jsx');
  it('reads the recovery engine, never invents a cut', () => {
    expect(shell).toContain("buildBudgetRecoveryPlan(event, foodPP.priceFactor) : null");
    expect(shell).toContain('<h3 className="neu-over-h">Find a way back under</h3>');
    expect(shell).toContain('x.estimatedSavings > 0');
  });
  it('is the depth look only, tokens only', () => {
    expect(shell).toContain('if (neuMode && cuts.length)');
    const css = read('neu-over.css').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
    for (const sel of css.split('}').map((r) => r.split('{')[0].trim()).filter(Boolean)) expect(sel).toMatch(/^\[data-neu\]/);
  });
});
