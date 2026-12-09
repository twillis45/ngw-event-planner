// ─── THE DAY IN THE DEPTH LOOK (owner 12/9/2026 12:45: "do the recommended"; phone screens in order) ──
// Behind ?neu=1: the moment that is now is a raised plate, later rows lose hairlines, small keys are raised ink keys
// pressed on touch, a tick box is a carved square.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const NEU = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');
const part = NEU.slice(NEU.indexOf('── THE DAY'));

describe('The Day in the depth look', () => {
  it('every rule is behind the flag', () => {
    const sel = part.split('\n').filter(l => l.includes('{') && !l.startsWith('@') && !l.startsWith(' '));
    expect(sel.length).toBeGreaterThan(6);
    for (const l of sel) expect(l).toMatch(/^\[data-neu\]/);
  });
  it('now is a raised plate; later has no hairline; keys press', () => {
    expect(part).toContain('[data-neu] .now-card{ background:var(--neu-c-page); border-color:transparent; border-radius:28px; box-shadow:var(--neu-raise); }');
    expect(part).toContain('[data-neu] .later-row{ border-top:0;');
    expect(part).toContain('[data-neu] .mini:active{ transform:none; box-shadow:var(--neu-press); }');
    expect(part).toContain('[data-neu] .fcheck{ border-color:transparent; border-radius:7px; box-shadow:var(--neu-carve); }');
  });
  it('no colour literal, no gradient, no accent', () => {
    expect(part).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient\(|accent/);
  });
});
