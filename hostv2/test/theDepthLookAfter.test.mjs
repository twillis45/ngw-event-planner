// ─── AFTER IN THE DEPTH LOOK (owner 12/9/2026 12:45: "do the recommended"; phone screens in order) ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const NEU = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');
const part = NEU.slice(NEU.indexOf('── AFTER'));
const sect = (css, head) => { const a = css.indexOf(head); const b = css.indexOf('/* ── ', a + head.length); return css.slice(a, b < 0 ? undefined : b); };
const NEU = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');
const part = sect(NEU, '── AFTER');

describe('After in the depth look', () => {
  it('every rule is behind the flag; no literal, gradient or accent', () => {
    const sel = part.split('\n').filter(l => l.includes('{') && !l.startsWith('@') && !l.startsWith(' '));
    expect(sel.length).toBe(4);
    for (const l of sel) expect(l).toMatch(/^\[data-neu\]/);
    expect(part).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient\(|accent/);
  });
  it('the total is a raised line, not a hairline; the preview is a well', () => {
    expect(part).toContain('[data-neu] .line.total{ border-top:0;');
    expect(part).toContain('[data-neu] .recap-preview{ border:0; border-radius:22px; background:var(--neu-c-page); box-shadow:var(--neu-carve); }');
  });
});
