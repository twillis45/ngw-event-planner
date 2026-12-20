// ─── THE CALM ENTRY ON BIG SCREENS (canvas QE-IL, QE-D; owner's list 12/9/2026, item 2) ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');

describe('on a big screen the calm entry shows when you are ready, from the plan’s own order', () => {
  it('a right pane with the lead and the next three, each one tap from the plan', () => {
    const C = read('NeuCalmEntry.jsx');
    expect(C).toContain('<aside className="neu-calm-side" data-neu-calm-side aria-label="When you’re ready">');
    expect(C).toContain('{then.slice(0, 3).map((t, i) => (');
    expect(read('HostShellV2.jsx')).toContain('then={queue.slice(1, 4).map((a, i) => ({ go: calmGo(a, i + 1),');
  });
  it('drawn only from 1024px; the phone is unchanged', () => {
    const N = read('neu.css');
    expect(N).toContain('.neu-calm-side{ display:none; }');
    expect(N).toMatch(/@media \(min-width:1024px\)\{\n  \.neu-calm\{ flex-direction:row;/);
  });
});
