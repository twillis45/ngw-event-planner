// ─── GLYPHS THAT MOVE (canvas FL1; owner's list 12/9/2026, item 5) ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const PAGE = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'guestsKit', 'PartPage.jsx'), 'utf8');
const NEU = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');

describe('one move, at the change, then rest', () => {
  it('only a step that turned done while the page was open draws its tick, with the tick haptic', () => {
    expect(PAGE).toContain("const justDone = seen.current ? Object.keys(nowStates).filter((k) => nowStates[k] === 'done' && seen.current[k] && seen.current[k] !== 'done') : [];");
    expect(PAGE).toContain('navigator.vibrate([8, 40, 8])');
    expect(NEU).toContain('[data-neu] .gk .step .mark.just-done{ display:inline-block; animation:neu-tick-draw 280ms');
  });
  it('the lens sweeps once when pressed; reduced motion moves nothing', () => {
    expect(NEU).toContain('@keyframes neu-lens{');
    expect(NEU).toMatch(/@media \(prefers-reduced-motion:reduce\)\{ \[data-neu\] \.gk \.step \.mark\.just-done[^}]*animation:none; \}/);
  });
});
