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
// the surfaces a selected control sits on: the page plate and the carved well; the ring must clear 3:1 on the WORSE of the two
const surfaces = (th) => [hex(T.color[th].page), hex(T.color[th].well)];
const ringSide = (th, side) => { const bar = hex(T.color[th][G.color[th]]); const sfs = surfaces(th); const e = mix(bar, sfs[0], G.ringMix[th][side]);
  return { sat: sat(e), contrast: Math.min(...sfs.map((s) => contrast(mix(bar, s, G.ringMix[th][side]), s))), rgb: e.map(Math.round) }; };
export const weak = (th) => ringSide(th, 'weak');       // the ring's dimmer side: top and left, the side the light comes from
export const strong = (th) => ringSide(th, 'strong');   // the brighter side: bottom and right
export const glow = (th) => { const plate = hex(T.color[th].page), bar = hex(T.color[th][G.color[th]]); const e = mix(bar, plate, G.glowMix[th]); return { sat: sat(e), contrast: contrast(e, plate) }; };
const FLOOR = 3;                                      // WCAG non-text contrast (1.4.11); the old 3px bar was 6.21:1 in dark

describe('the big control glow: one token block, built by theme.js, picked in one place', () => {
  it('(premise) the block carries both themes for every number that differs', () => {
    for (const k of ['blur', 'spread', 'glowMix']) { expect(typeof G[k].light, k).toBe('number'); expect(typeof G[k].dark, k).toBe('number'); }
    for (const th of ['dark', 'light']) for (const side of ['weak', 'strong']) expect(typeof G.ringMix[th][side], th + ' ringMix ' + side).toBe('number');
    for (const k of ['blur', 'spread', 'mix']) expect(typeof G.spill[k], 'spill ' + k).toBe('number');
    expect(G.ring).toBeGreaterThan(0);
  });
  it('the ring is DIRECTIONAL (owner 12/24/2026, Opus + Fable neumorphism reviews): dimmer top and left, brighter bottom and right, in both themes', () => {
    for (const th of ['dark', 'light']) expect(G.ringMix[th].strong, th + ' strong side brighter').toBeGreaterThan(G.ringMix[th].weak);
  });
  it('the ring\'s WEAKEST side clears 3:1 on the page plate AND the carved well, both themes (non-text floor; measured from the tokens)', () => {
    for (const th of ['dark', 'light']) expect(weak(th).contrast, th + ' weakest ring side ' + JSON.stringify(weak(th))).toBeGreaterThanOrEqual(FLOOR);
  });
  it('light is at least as strong as dark on the ring (weakest side, strongest side, mix numbers) and more saturated; the light glow layer is cut to 60 (Opus: "glowMix 100 -> ~60")', () => {
    console.log('ring weak dark', JSON.stringify(weak('dark')), 'light', JSON.stringify(weak('light')), '| strong dark', JSON.stringify(strong('dark')), 'light', JSON.stringify(strong('light')));
    for (const side of ['weak', 'strong']) expect(G.ringMix.light[side], 'ringMix ' + side).toBeGreaterThanOrEqual(G.ringMix.dark[side]);
    expect(G.blur.light, 'blur').toBeGreaterThanOrEqual(G.blur.dark);
    expect(weak('light').contrast, 'weakest-side contrast').toBeGreaterThanOrEqual(weak('dark').contrast);
    expect(strong('light').contrast, 'strongest-side contrast').toBeGreaterThanOrEqual(strong('dark').contrast);
    expect(weak('light').sat, 'ring saturation: MORE, not merely equal').toBeGreaterThan(weak('dark').sat);
    expect(G.glowMix.light, 'light glowMix cut (the rendered glow washed the light plate)').toBe(60);
    expect(G.glowMix.light, 'the glow layer is decoration, not an edge: it carries no 3:1 floor').toBeLessThan(G.glowMix.dark);
  });
  it('the optional outward SPILL (variant B): off is blur 0; on, it is 6 to 10 px at no more than 40%', () => {
    if (G.spill.blur === 0) return;
    expect(G.spill.blur).toBeGreaterThanOrEqual(6); expect(G.spill.blur).toBeLessThanOrEqual(10); expect(G.spill.mix).toBeLessThanOrEqual(40);
  });
  it('theme.js builds --neu-sel-glow from the block (the palette key it names), neu-selected.css builds --neu-sel-big where --neu-press resolves', () => {
    const t = read('theme.js');
    expect(t).toContain("set('--neu-sel-glow'"); expect(read('neu-selected.css')).toContain('[data-neu]{ --neu-sel-big: var(--neu-sel-glow), var(--neu-press); }');
    expect(t).toMatch(/NEU_TOKENS\.selGlow/); expect(t).toContain('NEU[G.color[th]]');
    // directional: the weak mix paints the top-left line (positive offsets), the strong mix the bottom-right line (negative offsets); the spill layer is outward (no inset) and only when blur > 0
    expect(t).toContain('inset ${G.ring}px ${G.ring}px 0 0 ${cm(G.ringMix[th].weak)}'); expect(t).toContain('inset -${G.ring}px -${G.ring}px 0 0 ${cm(G.ringMix[th].strong)}');
    expect(t).toContain('G.spill.blur > 0');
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
