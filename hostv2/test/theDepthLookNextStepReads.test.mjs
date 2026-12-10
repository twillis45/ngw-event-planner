// ─── NEXT STEP: THE RUNWAY'S END AND THE MONEY PANEL (owner screenshot 12/9/2026 13:03: "looks weird") ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const NEU = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');
const part = NEU.slice(NEU.indexOf("── NEXT STEP: THE RUNWAY'S END"));
const sect = (css, head) => { const a = css.indexOf(head); const b = css.indexOf('/* ── ', a + head.length); return css.slice(a, b < 0 ? undefined : b); };
const NEU = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');
const part = sect(NEU, "── NEXT STEP: THE RUNWAY'S END");

describe("Next step's runway end and money panel in the depth look", () => {
  it('every rule is behind the flag; no literal, gradient or accent', () => {
    const sel = part.split('\n').filter(l => l.includes('{') && !l.startsWith('@') && !l.startsWith(' '));
    expect(sel.length).toBeGreaterThan(10);
    for (const l of sel) expect(l).toMatch(/^\[data-neu\]/);
    expect(part).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient\(|accent/);
  });
  it('"Today" never sits under the day; the day bead sits past the last mark; marks are ink', () => {
    expect(part).toContain('[data-neu] .pulse-rw > .pulse-ends > span:first-child{ display:none; }');
    expect(part).toContain('[data-neu] .pulse-day{ right:-24px; width:12px; height:12px; border-radius:50%; }');
    expect(part).toContain('[data-neu] .pulse-mk{ background:var(--neu-c-ink2); box-shadow:none; }');
  });
  it('the over-budget line is ink with an amber LED, never amber text', () => {
    expect(part).toContain('[data-neu] .bop-head{ color:var(--neu-c-ink);');
    expect(part).toContain('[data-neu] .bop-head::before{');
    expect(part).toContain('[data-neu] .bop-bar{ height:12px; padding:2px; background:var(--neu-c-page); box-shadow:var(--neu-carve); }');
  });
  it('a key not ready is never lit; size choices are keys, the one in use pressed', () => {
    const ALL = NEU.slice(NEU.indexOf("── A CARD'S CHOICES"));
    const ALL = sect(NEU, "── A CARD'S CHOICES");
    expect(ALL).toContain('[data-neu] .cta:disabled::after{ display:none; }');
    expect(ALL).toContain('[data-neu] .tier-row[aria-pressed="true"]{ box-shadow:var(--neu-press); }');
    const KIT = fs.readFileSync(path.join(__dirname, '..', 'src', 'parity', 'askKit.jsx'), 'utf8');
    expect(KIT).toContain('<button className="tier-row" aria-pressed={!!selected}');
  });
  it('status is plain words, and a banner that needs you carries one LED, not amber', () => {
    const ALL = NEU.slice(NEU.indexOf('── STATUS IS WORDS'));
    const ALL = sect(NEU, '── STATUS IS WORDS');
    expect(ALL).toContain('[data-neu][data-neu] .yp-st.is-done{ color:var(--neu-c-ink2); }');
    expect(ALL).toContain('[data-neu] .sweepcard::before{ display:none; }');
    expect(ALL).toContain('[data-neu] .sweepcard .sc-eyebrow::before{');
    expect(ALL).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient\(|accent/);
  });
});
