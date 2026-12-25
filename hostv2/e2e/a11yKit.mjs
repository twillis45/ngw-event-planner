// Shared by the accessibility specs (theDepthLookIsAccessible, theDepthLookReadsAloud): one boot, and the measuring. Contrast, and a
// focus ring against the pixel just outside it. Not a spec itself.
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { expect, settled, dateIn } from './fixtures.mjs';

export { PNG };
export const SHOTS = new URL('../review-shots/a11y-fix/', import.meta.url).pathname;
export const SHOTS2 = new URL('../review-shots/a11y-fix2/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
fs.mkdirSync(SHOTS2, { recursive: true });

export const guestsOf = (n) => Array.from({ length: n }, (_, i) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp: 'Yes', email: 'g' + i + '@example.com' }));
export const planOf = (over = {}) => ({
  id: 'e2e-a11y', name: 'Rosa’s Harvest Dinner', type: 'Dinner Party', createdAt: '2026-10-01', date: dateIn(-2), startTime: '18:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  guests: guestsOf(12), vendors: [], budget: [], timeline: [], ...over,
});

export const boot = async (page, { vp = { width: 390, height: 844 }, theme = 'dark', plan = planOf(), url = '?elegant=1&neu=1' } = {}) => {
  await page.setViewportSize(vp);
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, plan);
  await page.goto(url + '&theme=' + theme); await settled(page);
};

// ── contrast ──
const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
export const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
export const rgbOf = (s) => (String(s).match(/[\d.]+/g) || []).slice(0, 3).map(Number);

// What the focused element draws as its ring: the outline, or a zero-blur spread shadow (the field's). `out` is how far past the border box it reaches.
const ringProbe = (el) => {
  const c = getComputedStyle(el), r = el.getBoundingClientRect();
  // the element's own box about its centre: a dot on the turning dial is rotated, and its bounding box would be a larger square than the circle it draws
  const ow = el.offsetWidth || r.width, oh = el.offsetHeight || r.height, cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const box = { l: cx - ow / 2, t: cy - oh / 2, w: ow, h: oh };
  if (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0) {
    return { kind: 'outline', color: c.outlineColor, width: parseFloat(c.outlineWidth), out: parseFloat(c.outlineOffset) + parseFloat(c.outlineWidth), r: box };
  }
  const list = c.boxShadow.split(/,(?![^(]*\))/).map((s) => s.trim());
  let ring = null;
  for (const s of list) {
    if (/inset/.test(s)) continue;
    const col = (s.match(/rgba?\([^)]*\)/) || [])[0]; const nums = (s.replace(/rgba?\([^)]*\)/, '').match(/-?[\d.]+px/g) || []).map(parseFloat);
    if (col && nums[0] === 0 && nums[1] === 0 && !nums[2] && nums[3] > 0) ring = { color: col, width: nums[3] };
  }
  return ring ? { kind: 'shadow', color: ring.color, width: ring.width, out: ring.width, r: box } : { kind: 'none', color: '', width: 0, out: 0, r: box, shadow: c.boxShadow };
};

// Focus `loc` the way a keyboard does, then measure the ring against the pixel 2px outside it on each side that is on screen.
export const ringContrast = async (page, loc, name) => {
  await loc.scrollIntoViewIfNeeded();
  await page.keyboard.press('Shift');
  await loc.focus();
  await page.waitForTimeout(250);
  const p = await loc.evaluate(ringProbe);
  if (p.kind === 'none') return { name, min: 0, vals: [], ring: 'NO RING', kind: 'none', painted: 999 };
  const png = PNG.sync.read(await page.screenshot());
  const vw = await page.evaluate(() => window.innerWidth), vh = await page.evaluate(() => window.innerHeight);
  const dpr = png.width / vw;
  const at = (x, y) => { const i = (Math.round(y * dpr) * png.width + Math.round(x * dpr)) * 4; return [png.data[i], png.data[i + 1], png.data[i + 2]]; };
  const { l, t, w, h } = p.r, d = p.out + 2, ring = rgbOf(p.color);
  const pts = { top: [l + w / 2, t - d], bottom: [l + w / 2, t + h + d], left: [l - d, t + h / 2], right: [l + w + d, t + h / 2] };
  const vals = Object.entries(pts).filter(([, [x, y]]) => x >= 0 && y >= 0 && x < vw && y < vh).map(([k, [x, y]]) => ({ k, c: ratio(ring, at(x, y)) }));
  // the ring is really painted: some pixel on its band, at the top or bottom edge, is the ring's colour
  const bands = [t - p.out + p.width / 2, t + h + p.out - p.width / 2].filter((y) => y >= 0 && y < vh).map((y) => at(l + w / 2, y));
  const painted = Math.min(...bands.map((px) => Math.max(...ring.map((c, i) => Math.abs(c - px[i])))));
  return { name, min: Math.min(...vals.map((v) => v.c)), vals, ring: p.color, kind: p.kind, painted };
};

// THE SELECTED RING, ONE RECIPE (owner 12/19/2026 "Glow B on big controls"; 12/24/2026 "Go with A for the glow": an inward-only ring, selected keys flat in tracks).
// A BIG selected control (rail tile or row, Your plan row) no longer draws a 3px bar on its ::before: it draws the ring, box-shadow var(--neu-sel-glow), the ONE token
// theme.js builds from neuTokens.selGlow (the same source test/everyBarReadsTheBarToken and e2e/everySelectedIsOneRecipe read). Pass to locator.evaluate(selectedRingOf):
// `onPseudo` is true when the ::before paints exactly the token's resolved layers over a transparent fill (both checked), so a second copy of the look (a hex, a bar) cannot pass.
// `noCue` is the unselected side: the ::before is not drawn, or it paints no shadow and no fill, so a leftover bar or ring (the token's or a near copy) fails.
export const selectedRingOf = (el) => {
  const root = el.closest('[data-neu]') || document.body, p = document.createElement('div');
  p.style.cssText = 'position:absolute;left:-999px;top:0;box-shadow:var(--neu-sel-glow)'; root.appendChild(p);
  const glow = getComputedStyle(p).boxShadow; p.remove();
  const b = getComputedStyle(el, '::before'), drawn = b.content !== 'none' && b.content !== 'normal';
  // the first layer is the weak (top and left) ring line: its x offset is the ring's width (the computed value reads "<color> 1px 1px 0px 0px inset")
  const first = (glow.split(/,(?![^(]*\))/)[0] || '').replace(/(rgba?|color)\([^)]*\)/g, '').trim();
  const transparent = /rgba\(0, 0, 0, 0\)|transparent/.test(b.backgroundColor) && b.backgroundImage === 'none';
  return { glow, own: b.boxShadow, drawn, transparent, onPseudo: drawn && glow !== 'none' && b.boxShadow === glow && transparent, noCue: !drawn || (b.boxShadow === 'none' && transparent), firstLayer: first };
};

// The selected tile's ink floor is ONE value, in a file with no imports so vitest can read it too (a11yKit pulls in playwright).
export { SELECTED_INK_FLOOR } from './selectedInkFloor.mjs';
