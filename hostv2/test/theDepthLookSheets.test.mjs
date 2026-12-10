// ─── SHEETS IN THE DEPTH LOOK (owner 12/9/2026 12:45: "do the recommended"; phone screens in order) ──
// Behind ?neu=1 a sheet is the plate: no glow, no hairlines; a carved grabber; Done and close are raised ink keys;
// the docked foot meets the body with a shadow; a part's sheet groups are wells.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const NEU = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');
const part = NEU.slice(NEU.indexOf('── SHEETS'));
const sect = (css, head) => { const a = css.indexOf(head); const b = css.indexOf('/* ── ', a + head.length); return css.slice(a, b < 0 ? undefined : b); };
const NEU = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');
const part = sect(NEU, '── SHEETS');

describe('sheets in the depth look', () => {
  it('every rule is behind the flag', () => {
    const sel = part.split('\n').filter(l => l.includes('{') && !l.startsWith('@') && !l.startsWith(' '));
    expect(sel.length).toBeGreaterThan(10);
    for (const l of sel) expect(l).toMatch(/^\[data-neu\]/);
  });
  it('the sheet is the plate, with no glow and no hairlines', () => {
    expect(part).toContain('[data-neu] .sheet{ background-color:var(--neu-c-page); background-image:none; }');
    expect(part).toContain('[data-neu] .sheet .vrow{ border-top:0; }');
    expect(part).toContain('[data-neu] .sheet-foot{ background:var(--neu-c-page); border-top:0;');
  });
  it('Done is a raised ink key, pressed on touch; no accent', () => {
    expect(part).toContain('[data-neu] .sheet-done{ color:var(--neu-c-ink);');
    expect(part).toContain('[data-neu] .sheet-done:active, [data-neu] .sheet-x:active{ box-shadow:var(--neu-press); }');
    expect(part).not.toMatch(/accent/);
  });
  it('no colour literal and no gradient', () => {
    expect(part).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient\(/);
  });
});
