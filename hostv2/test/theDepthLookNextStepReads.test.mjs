// ─── NEXT STEP: THE RUNWAY'S END AND THE MONEY PANEL (owner screenshot 12/9/2026 13:03: "looks weird") ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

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
    // the day is the one inlaid dot, at its size (owner 1/1/2027, "approve the inlaid lighter-blue dots"; was 12px)
    expect(part).toContain('[data-neu] .pulse-day{ right:calc(-1 * var(--sp-6)); width:var(--neu-dot-mark-size); height:var(--neu-dot-mark-size); border-radius:50%; }');
    expect(part).toContain('[data-neu] .pulse-mk{ background:var(--neu-c-ink2); box-shadow:none; }');
  });
  it('the over-budget line is ink with an amber LED, never amber text', () => {
    expect(part).toContain('[data-neu] .bop-head{ color:var(--neu-c-ink);');
    expect(part).toContain('[data-neu] .bop-head::before{');
    expect(part).toContain('[data-neu] .bop-bar{ height:12px; padding:2px; background:var(--neu-c-page); box-shadow:var(--neu-carve); }');
  });
  it('a key not ready is never lit; size choices are keys, the one in use pressed', () => {
    const ALL = sect(NEU, "── A CARD'S CHOICES");
    expect(ALL).toContain('[data-neu] .cta:disabled::after{ display:none; }');
    // The one in use is pressed in, but no longer by a hand-written `.tier-row[aria-pressed="true"]` rule: since the one-selected
    // recipe (owner 12/16/2026, neu-selected.css; the rule was dropped from neu.css in 37f245f8f) every aria-pressed="true" control
    // takes --neu-sel, which is the press token plus the ring (owner 12/28/2026). So: the hand-rolled rule must stay gone, the TierRow must still say
    // aria-pressed (asserted below), and the one recipe must still cover aria-pressed and be built on --neu-press.
    expect(ALL).not.toContain('.tier-row[aria-pressed="true"]');
    const SEL = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu-selected.css'), 'utf8');
    expect(SEL).toMatch(/\[data-neu\] :where\(button, [^{]*\)\{ --neu-sel: var\(--neu-sel-big\); \}/);
    expect(SEL).toContain('[data-neu]{ --neu-sel-big: var(--neu-sel-glow), var(--neu-press); }');
    expect(SEL).toMatch(/:is\(\[aria-pressed="true"\][^{]*\{\s*box-shadow:var\(--neu-sel\) !important;/);
    const KIT = fs.readFileSync(path.join(__dirname, '..', 'src', 'parity', 'askKit.jsx'), 'utf8');
    expect(KIT).toContain('<button className="tier-row" aria-pressed={!!selected}');
  });
  it('status is plain words, and a banner that needs you carries one LED, not amber', () => {
    const ALL = sect(NEU, '── STATUS IS WORDS');
    expect(ALL).toContain('[data-neu][data-neu] .yp-st.is-done{ color:var(--neu-c-ink2); display:inline-flex; align-items:center; gap:6px; }');
    expect(ALL).toContain('[data-neu] .sweepcard::before{ display:none; }');
    expect(ALL).toContain('[data-neu] .sweepcard .sc-eyebrow::before{');
    expect(ALL).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient\(|accent/);
  });
});
