// ─── THE BIG CONTROL'S SELECTED GLOW IS ONE TOKEN, STRONGER IN LIGHT (owner 12/19/2026: "Glow B on big controls", "and more saturated for light") ───
// neuTokens.selGlow holds the numbers; theme.js builds --neu-sel-glow / --neu-sel-big; neu-selected.css decides which controls are BIG in one place;
// the rail and Your plan draw the glow on their ::before from --neu-sel-glow. Nothing hardcodes a px or a color for it.
// The saturation check composites the glow edge (the 1px ring, the strongest pixel of the glow) over the page plate and measures HSV saturation and the
// luminance contrast against the bare plate, light and dark, from the same tokens the app reads. Light must be >= dark on both.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(__dirname, '..', 'src');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');
const T = JSON.parse(read('neuTokens.json'));
const G = T.selGlow;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, pct) => a.map((v, i) => v * pct / 100 + b[i] * (100 - pct) / 100);
const sat = ([r, g, b]) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mx ? (mx - mn) / mx : 0; };
const lum = (c) => { const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
export const edge = (th) => { const plate = hex(T.color[th].page), bar = hex(T.color[th][G.color[th]]); const e = mix(bar, plate, G.ringMix[th]); return { sat: sat(e), contrast: contrast(e, plate), rgb: e.map(Math.round) }; };

describe('the big control glow: one token block, built by theme.js, picked in one place', () => {
  it('(premise) the block carries both themes for every number that differs', () => {
    for (const k of ['ringMix', 'blur', 'spread', 'glowMix']) { expect(typeof G[k].light, k).toBe('number'); expect(typeof G[k].dark, k).toBe('number'); }
    expect(G.ring).toBeGreaterThan(0);
  });
  it('light is more saturated than dark at the glow edge, and no weaker against the plate (owner: "more saturated for light")', () => {
    const l = edge('light'), d = edge('dark');
    console.log('glow edge dark', JSON.stringify(d), 'light', JSON.stringify(l));
    expect(l.sat, 'saturation of the glow edge, light vs dark').toBeGreaterThanOrEqual(d.sat);
    expect(l.sat, 'light is MORE saturated, not merely equal').toBeGreaterThan(d.sat);
    expect(l.contrast, 'luminance contrast of the glow edge against the plate, light vs dark').toBeGreaterThanOrEqual(d.contrast);
    expect(G.ringMix.light).toBeGreaterThanOrEqual(G.ringMix.dark);
    expect(G.blur.light).toBeGreaterThanOrEqual(G.blur.dark);
  });
  it('theme.js builds --neu-sel-glow from the block (the palette key it names), neu-selected.css builds --neu-sel-big where --neu-press resolves', () => {
    const t = read('theme.js');
    expect(t).toContain("set('--neu-sel-glow'"); expect(read('neu-selected.css')).toContain('[data-neu]{ --neu-sel-big: var(--neu-press), var(--neu-sel-glow); }');
    expect(t).toMatch(/NEU_TOKENS\.selGlow/); expect(t).toContain('NEU[G.color[th]]');
  });
  it('the big controls are picked in neu-selected.css only; the rail and Your plan draw the glow from the token, not a bar or a literal', () => {
    const sel = read('neu-selected.css');
    expect(sel).toMatch(/\[data-neu\] :is\(\[class\*="seg"\] > button, button\[class\*="seg"\], \[data-sel-big\], \[data-neu-day-preview\] > \.picker > button\)\{ --neu-sel: var\(--neu-sel-big\); \}/);
    for (const [f, k] of [['neu-vp-shell.css', '.srail-place.on::before{'], ['neu-vp-shell.css', '.srail-row.on::before{'], ['neu-dp.css', '.yp-row[data-yp-sel]::before{']]) {
      const s = read(f), i = s.indexOf(k); expect(i, f + ' ' + k).toBeGreaterThan(-1);
      const body = s.slice(i + k.length, s.indexOf('}', i));
      expect(body, f + ' ' + k).toContain('box-shadow:var(--neu-sel-glow)');
      expect(body, f + ' ' + k + ' no left bar').not.toMatch(/railMark|var\(--neu-c-bar\)|#[0-9a-f]{3,6}|\d+px/i);
    }
  });
});
