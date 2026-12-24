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
const layer = (th, key) => { const plate = hex(T.color[th].page), bar = hex(T.color[th][G.color[th]]); const e = mix(bar, plate, G[key][th]); return { sat: sat(e), contrast: contrast(e, plate), rgb: e.map(Math.round) }; };
export const edge = (th) => layer(th, 'ringMix');   // the 1px ring: the strongest pixel of the glow's edge
export const glow = (th) => layer(th, 'glowMix');   // the soft inner layer at full strength
const FLOOR = 3;                                      // WCAG non-text contrast (1.4.11); the old 3px bar was 6.21:1 in dark

describe('the big control glow: one token block, built by theme.js, picked in one place', () => {
  it('(premise) the block carries both themes for every number that differs', () => {
    for (const k of ['ringMix', 'blur', 'spread', 'glowMix']) { expect(typeof G[k].light, k).toBe('number'); expect(typeof G[k].dark, k).toBe('number'); }
    expect(G.ring).toBeGreaterThan(0);
  });
  it('both themes clear 3:1 against the plate, on the ring AND on the glow layer (non-text floor)', () => {
    for (const th of ['dark', 'light']) for (const [n, f] of [['ring', edge], ['glow', glow]]) expect(f(th).contrast, th + ' ' + n + ' contrast ' + JSON.stringify(f(th))).toBeGreaterThanOrEqual(FLOOR);
  });
  it('light is at least as strong as dark on EACH number (ring mix, glow mix, blur, ring and glow contrast) and more saturated (owner: "more saturated for light")', () => {
    const [le, de, lg, dg] = [edge('light'), edge('dark'), glow('light'), glow('dark')];
    console.log('ring dark', JSON.stringify(de), 'light', JSON.stringify(le), '| glow dark', JSON.stringify(dg), 'light', JSON.stringify(lg));
    expect(G.ringMix.light, 'ringMix').toBeGreaterThanOrEqual(G.ringMix.dark);
    expect(G.glowMix.light, 'glowMix').toBeGreaterThanOrEqual(G.glowMix.dark);
    expect(G.blur.light, 'blur').toBeGreaterThanOrEqual(G.blur.dark);
    expect(le.contrast, 'ring contrast').toBeGreaterThanOrEqual(de.contrast);
    expect(lg.contrast, 'glow contrast').toBeGreaterThanOrEqual(dg.contrast);
    expect(le.sat, 'ring saturation: MORE, not merely equal').toBeGreaterThan(de.sat);
    expect(lg.sat, 'glow saturation: MORE, not merely equal').toBeGreaterThan(dg.sat);
  });
  it('theme.js builds --neu-sel-glow from the block (the palette key it names), neu-selected.css builds --neu-sel-big where --neu-press resolves', () => {
    const t = read('theme.js');
    expect(t).toContain("set('--neu-sel-glow'"); expect(read('neu-selected.css')).toContain('[data-neu]{ --neu-sel-big: var(--neu-sel-glow), var(--neu-press); }');
    expect(t).toMatch(/NEU_TOKENS\.selGlow/); expect(t).toContain('NEU[G.color[th]]');
  });
  it('the big controls are picked in neu-selected.css only; the rail and Your plan draw the glow from the token, not a bar or a literal', () => {
    const sel = read('neu-selected.css');
    const m = sel.match(/\[data-neu\] :is\((.*?)\)\{ --neu-sel: var\(--neu-sel-big\); \}/); expect(m, 'the one BIG rule').toBeTruthy();
    const list = m[1].split(',').map((x) => x.trim());
    expect(list.some((x) => x.includes('[class*=')), 'no wildcard: every big control is named').toBe(false);
    for (const k of ['.srail-place', '.srail-row', '.yp-row', '.neu-g-seg > button', '.neu-af-seg > button', '.neu-iv-segkey', '.neu-bd-segb', '.nsp-segkey', '[data-neu-day-preview] > .picker > button', '[data-sel-big]']) expect(list, k).toContain(k);
    for (const k of ['.ged-seg-b', '.neu-fl-segbtn']) expect(list.join(' '), k + ' stays small').not.toContain(k);
    for (const [f, k] of [['neu-vp-shell.css', '.srail-place.on::before{'], ['neu-vp-shell.css', '.srail-row.on::before{'], ['neu-dp.css', '.yp-row[data-yp-sel]::before{']]) {
      const s = read(f), i = s.indexOf(k); expect(i, f + ' ' + k).toBeGreaterThan(-1);
      const body = s.slice(i + k.length, s.indexOf('}', i));
      expect(body, f + ' ' + k).toContain('box-shadow:var(--neu-sel-glow)');
      expect(body, f + ' ' + k + ' no left bar').not.toMatch(/railMark|var\(--neu-c-bar\)|#[0-9a-f]{3,6}|\d+px/i);
    }
  });
});
