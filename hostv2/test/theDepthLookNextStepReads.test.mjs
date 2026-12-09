// ─── NEXT STEP: THE RUNWAY'S END AND THE MONEY PANEL (owner screenshot 12/9/2026 13:03: "looks weird") ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const NEU = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');
const part = NEU.slice(NEU.indexOf("── NEXT STEP: THE RUNWAY'S END"));

describe("Next step's runway end and money panel in the depth look", () => {
  it('every rule is behind the flag; no literal, gradient or accent', () => {
    const sel = part.split('\n').filter(l => l.includes('{') && !l.startsWith('@') && !l.startsWith(' '));
    expect(sel.length).toBeGreaterThan(10);
    for (const l of sel) expect(l).toMatch(/^\[data-neu\]/);
    expect(part).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient\(|accent/);
  });
  it('"Today" never sits under the day; the day bead sits past the last mark; marks are ink', () => {
    expect(part).toContain('[data-neu] .pulse-rw > .pulse-ends > span:first-child{ display:none; }');
    expect(part).toContain('[data-neu] .pulse-day{ right:-16px; width:10px; height:10px; border-radius:50%; }');
    expect(part).toContain('[data-neu] .pulse-mk{ background:var(--neu-c-ink2); box-shadow:none; }');
  });
  it('the over-budget line is ink with an amber LED, never amber text', () => {
    expect(part).toContain('[data-neu] .bop-head{ color:var(--neu-c-ink);');
    expect(part).toContain('[data-neu] .bop-head::before{');
    expect(part).toContain('[data-neu] .bop-bar{ height:12px; padding:2px; background:var(--neu-c-page); box-shadow:var(--neu-carve); }');
  });
});
