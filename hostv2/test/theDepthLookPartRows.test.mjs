// ─── A PART'S ROWS AND STEPS IN THE DEPTH LOOK (owner 12/9/2026 12:45: "do the recommended"; phone screens first) ──
// Behind ?neu=1, on a part's own page: groups sink into one well, rows lose their hairlines, a done step is pressed,
// the step that is now stands up, and the action key is the page's one light (now-dot, picked radio, our pick: ink).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const sect = (css, head) => { const a = css.indexOf(head); const b = css.indexOf('/* ── ', a + head.length); return css.slice(a, b < 0 ? undefined : b); };
const NEU = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');
const part = sect(NEU, "A PART'S OWN PAGE");

describe("a part's rows and steps in the depth look", () => {
  it('every rule is behind the flag and scoped to the kit (parts, Guests room, invite)', () => {
    const sel = part.split('\n').filter(l => l.includes('{') && !l.startsWith('@') && !l.startsWith(' '));
    expect(sel.length).toBeGreaterThan(10);
    for (const l of sel) expect(l).toMatch(/^\[data-neu\]/);
    for (const l of sel) expect(l).toMatch(/\.gk\.gk-v2/);
  });
  it('groups are wells and rows have no hairlines', () => {
    expect(part).toContain('[data-neu] .gk.gk-v2 .grp{ background:var(--neu-c-page); border-radius:22px; padding:8px; box-shadow:var(--neu-carve);');
    expect(part).toContain('[data-neu] .gk.gk-v2 .row + .row::before{ display:none; }');
  });
  it('done is pressed, now stands up, and the action key is the one light', () => {
    expect(part).toContain('[data-neu] .gk.gk-v2 .step.s-done{ box-shadow:var(--neu-press); }');
    expect(part).toContain('.step.s-now{ background:var(--neu-c-page); box-shadow:var(--neu-raise-sm); }');
    expect(part).toContain('.primary{ background:var(--neu-c-page); color:var(--neu-c-ink); border-radius:20px; box-shadow:var(--neu-lit); }');
    expect(part).not.toMatch(/var\(--accent\)|var\(--neu-c-accent\)/);
  });
  it("the kit's chips, fields and segmented keys are keys and wells, not tints", () => {
    expect(part).toContain('.gk-chips button[aria-pressed="true"]{ background:var(--neu-c-page); box-shadow:var(--neu-press); font-weight:700; }');
    expect(part).toContain('.gk-field{ background-color:var(--neu-c-page); border-color:transparent; border-radius:var(--r-lg); box-shadow:var(--neu-carve); }');
    expect(part).toContain('.seg button[aria-pressed="true"]{ background:var(--neu-c-page); color:var(--neu-c-ink); font-weight:700; }');
  });
  it("a guest's swipe actions are raised ink keys, Remove with an amber dot (12/26/2026 remove red), not an amber slab", () => {
    expect(part).toContain('[data-neu] .gk.gk-v2 .acts .a{ border-radius:14px; background:var(--neu-c-page); color:var(--neu-c-ink); box-shadow:var(--neu-raise-sm);');
    // owner 12/26/2026, "remove red": Remove is amber. Its dot is the needs dot (neu-dot.css), never the danger red.
    expect(part).not.toMatch(/\.acts \.a\.rm::before\{[^}]*led-danger/);
    expect(fs.readFileSync(path.join(__dirname, '..', 'src', 'neu-dot.css'), 'utf8')).toMatch(/\.acts \.a\.rm::before,(?:(?!\{)[\s\S])*\{ background-color:var\(--neu-dot-needs\)/);
  });
  it('no colour literal and no gradient', () => {
    expect(part).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient\(/);
  });
});
