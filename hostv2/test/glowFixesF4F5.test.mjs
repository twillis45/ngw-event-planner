// ─── GLOW ROUND 2, F4 AND F5 (owner 12/24/2026 "do the fixes"; Opus + Fable neumorphism reviews) ───
//  F4a the Day dial's inlay is black glass in BOTH themes: no light-only neumorphic rim (it painted a white inner shadow on the disc and a pale square round the initial)
//  F4b a scroller that clips at its box is padded by a raised plate's shadow reach (and pulled back by the same margin), so a plate flush with its edge keeps its halo
//  F5  the dark bottom lip is not one dark run with the cast shadow: a catch line sits between them, measured in luminance steps from the tokens
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
const SRC = path.join(__dirname, '..', 'src');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');
const T = JSON.parse(read('neuTokens.json'));
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const Y = (h) => { const [r, g, b] = hex(h); return .2126 * r + .7152 * g + .0722 * b; };   // luminance in 0..255 steps, the unit the lip gate uses
const reach = (s) => { const m = s.match(/^(\d+)px (\d+)px (\d+)px/); return +m[1] + +m[3]; };

describe('F4a the dial inlay has no light-only carved-well rim', () => {
  it('neu.css carries no [data-neu-light] rule for .neu-dial-well or .neu-dial-av; neu-dial.css draws the glass', () => {
    expect(read('neu.css')).not.toMatch(/\[data-neu-light\] \.neu-dial-well/);
    expect(read('neu-dial.css')).toContain('THE INLAY IS A NEST FACE');
  });
});
describe('F4b a clipping scroller has room for a raised plate\'s shadow', () => {
  it('the reach tokens are the raise offsets plus blurs (a relationship, not a number)', () => {
    expect(T.size.raiseReach).toBeGreaterThanOrEqual(reach(T.shadow.raise)); expect(T.size.raiseSmReach).toBeGreaterThanOrEqual(reach(T.shadow.raiseSm));
  });
  it('the side-rail .app is padded and pulled back by the token, and the guest row\'s swipe clips at the small reach', () => {
    const css = read('neu-vp-shell.css');
    // top, right and left only (owner 12/24/2026 item 5): a bottom reach lets the scroller's last line (the keyboard hint) show half-clipped at the stage's foot, and made the page 20px taller
    expect(css).toMatch(/\[data-rail="1"\] > \.app\{ box-sizing:border-box; margin:calc\(-1 \* var\(--neu-sz-raiseReach\)\) calc\(-1 \* var\(--neu-sz-raiseReach\)\) 0; padding:var\(--neu-sz-raiseReach\) var\(--neu-sz-raiseReach\) 0; height:calc\(100% \+ var\(--neu-sz-raiseReach\)\); \}/);
    expect(read('neu-guest-rows.css')).toMatch(/\.swipe\{ overflow:clip; overflow-clip-margin:var\(--neu-sz-raiseSmReach\)/);
  });
});
describe('F5 the dark lip reads apart from the cast shadow', () => {
  const D = T.color.dark, B = T.rim.dark.bottom, STEP = 8;
  it('the lip is the band (shDeep) with a 1px catch line listed first (painted on top), the band as wide as the widest entry', () => {
    expect(B[0][0]).toBe(1); expect(B.map((b) => b[1])).toContain('shDeep');
    expect(read('theme.js')).toContain('Math.max(...R.bottom.map(([d]) => d))');
  });
  it('the catch line differs from the band and from the cast shadow\'s edge (shDark) by at least 8 luminance steps; the band stays darker than the face', () => {
    const line = Y(D[B[0][1]]), band = Y(D.shDeep), cast = Y(D.shDark);
    console.log('lip luminance: catch line', line.toFixed(1), 'band', band.toFixed(1), 'cast shadow edge', cast.toFixed(1), 'page', Y(D.page).toFixed(1));
    expect(line - band).toBeGreaterThanOrEqual(STEP); expect(line - cast).toBeGreaterThanOrEqual(STEP); expect(Y(D.page) - band).toBeGreaterThanOrEqual(12);
  });
});
