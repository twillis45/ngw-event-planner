// ─── THE SELECTED GLOW MAY NOT TINT THE FACE UNDER THE LABEL (owner 12/24/2026 "Go with A for the glow"; floors owner 12/15/2026 19:24, selectedInkFloor.mjs) ───
// Variant A paints an INWARD glow (neuTokens.selGlow: blur px, spread px, glowMix %) on a selected rail tile, rail place and Your plan row. The label's ink is --neu-c-selected-ink on
// the pressed face (the well plate + the press shadows). In light the glow is the deeper blue (accentInk) over a pale face, so every point of tint under the label costs ink contrast:
// measured 12/25/2026, container Chromium, theSelectedTileIsOneBlue: 4.04 to 4.08 against the 4.2 floor, with the glow at blur 16 / spread -3 / mix 60.
// This test derives the same face from the tokens and holds the RELATIONSHIP: at the two depths the e2e specs sample (10px in from the left edge, 8px in from the right edge) the glow
// must cost the ink less than one 8-bit level of the face, or the face must still clear the floor with it. The absolute floors stay with the e2e cells (they measure painted pixels);
// what is pinned here is the one thing the glow tokens control. Model check: at blur 16 / spread -3 / mix 60 it gives (214,220,228) at 10px in, the browser painted (215,220,228).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { SELECTED_INK_FLOOR } from '../e2e/selectedInkFloor.mjs';

const T = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'neuTokens.json'), 'utf8'));
const G = T.selGlow;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (c) => { const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const erf = (x) => { const s = Math.sign(x), t = 1 / (1 + .3275911 * Math.abs(x)); x = Math.abs(x); return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x)); };
const Phi = (z) => .5 * (1 + erf(z / Math.SQRT2));
const over = (base, col, a) => base.map((v, i) => v * (1 - a) + col[i] * a);
// one blurred inset shadow, 1-D: the share of the shadow color at `depth` px inside the edge it comes from. A CSS blur of B px is a gaussian of sigma B/2; the hole's edge sits
// `edge` px inside the box (a positive spread or offset moves it in, a negative one out).
const share = (depth, edge, blur) => 1 - Phi((depth - edge) / (blur / 2));
// the press token, read from its own string: "inset <x>px <y>px <blur>px {shDark}, inset -<x>px -<y>px <blur>px {shLight}"
const [, PX, PBLUR] = /inset (\d+)px \d+px (\d+)px/.exec(T.shadow.press);
const PRESS = { off: Number(PX), blur: Number(PBLUR) };
// the depths the e2e specs sample (theSelectedTileIsOneBlue / railSelectedIsClear): 10px in from the left edge, 8px in from the right edge
const DEPTHS = { left: 10, right: 8 };
const face = (th, depth, side, withGlow) => {
  const C = T.color[th];
  let c = hex(C.well);
  const inner = side === 'left' ? 1 : -1;                                                   // the dark press shadow hugs the top-left, the light one the bottom-right
  c = over(c, hex(C.shDark), share(depth, inner * PRESS.off, PRESS.blur));
  c = over(c, hex(C.shLight), share(depth, -inner * PRESS.off, PRESS.blur));
  if (withGlow) c = over(c, hex(C[G.color[th]]), (G.glowMix[th] / 100) * share(depth, G.spread[th], G.blur[th]));
  return c;
};
// the smallest cost a painted pixel can show: one 8-bit level of the face (the browser rounds the tint away below it), in ink contrast, derived from the face itself
const quantum = (ink, c) => Math.abs(contrast(ink, c) - contrast(ink, c.map((v) => v + 1)));

// NOTE (12/25/2026 review): this passes at light spread -8 and -9 too, because a cost under one 8-bit level is allowed (EPS above), so it does not pin -10. The e2e floor
// (theSelectedTileIsOneBlue, railSelectedIsClear) is what holds the last painted level: one level of green is enough to fail 4.2. The threshold is right as is; DEPTHS is a copy of those specs' sample points.
describe('the glow costs the selected label no ink contrast under the label', () => {
  for (const th of ['light', 'dark']) for (const side of ['left', 'right']) {
    it(`${th}, ${DEPTHS[side]}px in from the ${side}: the glow-free face clears the floor or the glow costs less than one 8-bit level`, () => {
      const ink = hex(T.color[th].selectedInk || T.color[th].accentInk), d = DEPTHS[side];
      const without = contrast(ink, face(th, d, side, false)), withGlow = contrast(ink, face(th, d, side, true));
      const cost = without - withGlow, EPS = quantum(ink, face(th, d, side, false));
      console.log(th, side, 'ink vs face: without glow', without.toFixed(3), 'with', withGlow.toFixed(3), 'cost', cost.toFixed(3), 'floor', SELECTED_INK_FLOOR[th]);
      expect(withGlow >= SELECTED_INK_FLOOR[th] || cost < EPS, `${th} ${side}: with ${withGlow.toFixed(3)} (floor ${SELECTED_INK_FLOOR[th]}), the glow costs ${cost.toFixed(3)}, one 8-bit level is ${EPS.toFixed(3)}`).toBe(true);
    });
  }
});
