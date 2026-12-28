// ─── AN AMBER TILE WEARS ONE AMBER (owner 12/15/2026 18:58: "if tile is amber the icon and copy should match lip and dot") ───
// A plan tile whose status is AMBER ("Needs you": the rail tile, the Your plan tile, the phone tile) has an amber dot and an amber lip. Its icon and its
// copy (the key word, and the "Before the day" note when it reads as status) were the neutral ink. The fix is ONE ink role in the STATUS source
// (statusLegend.js STATUS.needs.ink, set by theme.js from neuTokens.status.ink.needs); the icon and the copy read it, no tile writes its own.
// Measured here, per theme, at 1440, 820 and 390, on Brunch, Couples Trip and Wedding, from computed style in the page:
//   1. icon color === label color === the ink token, on every unselected amber tile.
//   2. the ink is in the dot's and the ring's and the lip's hue family: hue angle difference <= HUE_TOL degrees, each from computed colors
//      (the dot's fill, the dot's rim ring, and the amber in the tile's own box-shadow = its lip, checked on every tile that has one: a tile that is not lifted wears the dot only).
//   3. icon contrast against the tile face >= 3:1 (non-text, WCAG 1.4.11).
//   4. the LABEL (owner ruling 12/16 02:41, the light amber hairline "reads as a dirty double-outlined smear"; "copy in bold black should be ok"): where the amber
//      ink reads as text on the plate (>= 4.5:1: dark, 7.57) the label wears it; where it does not (light #B06400, 3.69) the label is the NORMAL TILE INK, the
//      same color as a neighboring tile's label, with NO text stroke and NO text shadow (no hairline), and it clears 7:1 on the face. Only the dot, the lip
//      and (rows 1 to 3) the icon carry amber there. Gate: theme.js lists a state in html[data-status-ink-text] only if its ink clears inkTextMin.
//   5. every NON-amber tile (done, open, next-up) draws icon and label in the colors recorded before this change (e2e/amberInkBaseline.json): done is green
//      DOT only, nothing else is colored.
//   6. a SELECTED amber tile keeps the selected treatment (accent ink), not amber.
// STATUS TILES in general (owner 19:00): next, open and done have an ink too (neuTokens.status.ink) and ship OFF (inkOn); their contrast is printed (AMBERINK_ALL).
// Red-proof: set neuTokens.status.ink.needs to "ink2" (neutral) and the hue rows (2) fail; set inkTextMin to 0 and the light label is amber again, so the neighbor-color row (4) fails; put a text-stroke back on the copy and the no-hairline row fails.
// AMBER_RECORD=1 writes the baseline of the non-amber tiles (run it on the build BEFORE the change).
import { test, expect } from './fixtures.mjs';
import fs from 'node:fs';
import { EVENT, AT, open, toPlan } from './dotDomeFixture.mjs';
import { SIDEBAR_DOORS } from '../src/planDoorIds.js';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));

const HUE_TOL = 8;   // degrees; the dot is #F0A12E (36.5) and the ring #B06400 (35.5) on light, #E3A54A (37.1) on dark
const VPS = [{ name: 'D', width: 1440, height: 900 }, { name: 'T', width: 820, height: 1180 }, { name: 'P', width: 390, height: 844 }];
const TYPES = ['Brunch', 'Couples Trip', 'Wedding'];
const BASE = new URL('./amberInkBaseline.json', import.meta.url).pathname;
const base = fs.existsSync(BASE) ? JSON.parse(fs.readFileSync(BASE, 'utf8')) : {};
const found = {};

const readTiles = () => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const rgb = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3]]; };
  const hueOf = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return null; const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return ((h * 60) + 360) % 360; };
  const sat = ([r, g, b]) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mx ? (mx - mn) / mx : 0; };
  const face = (el) => { for (let n = el; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (!/rgba?\(.*,\s*0\)$|transparent/.test(c)) return rgb(c); } return [255, 255, 255, 255]; };
  const vis = (e) => e.getClientRects().length > 0;
  const probe = (v) => { const p = document.createElement('i'); p.style.cssText = 'position:fixed;color:var(' + v + ')'; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return rgb(c); };
  const out = [];
  const sels = ['.board[data-shell-view="plan"] .yp-row', '.srail .srail-g:has(.srail-prog) > .srail-row'];
  for (const row of document.querySelectorAll(sels.join(','))) {
    if (!vis(row)) continue;
    const kind = row.closest('.srail') ? 'rail' : 'plan';
    const needs = row.hasAttribute('data-before-day') || !!row.querySelector('.yp-st.is-now');
    const state = needs ? 'needs' : row.querySelector('.yp-st.is-done') ? 'done' : row.querySelector('.yp-st.is-open') ? 'open' : row.hasAttribute('data-yp-next') ? 'next' : 'other';
    const selected = row.classList.contains('on') || row.hasAttribute('data-yp-sel') || row.hasAttribute('data-yp-open');
    const icon = row.querySelector('.srail-i, svg'); const ics = icon && getComputedStyle(icon);
    const labs = [...row.querySelectorAll('.neu-yp-key, .neu-yp-why')].filter(vis).map((e) => ({ cls: e.className, color: rgb(getComputedStyle(e).color), strokeW: parseFloat(getComputedStyle(e).webkitTextStrokeWidth) || 0, shadow: getComputedStyle(e).textShadow, stroke: rgb(getComputedStyle(e).webkitTextStrokeColor) }));
    const af = getComputedStyle(row, '::after'); const tile = getComputedStyle(row);
    const colorsIn = (s) => (s.match(/(?:rgba?|color|oklab|oklch|lab|lch)\([^)]*\)/g) || []).map(rgb).filter((c) => c[3] > 40 && sat(c) > 0.35);
    out.push({
      kind, state, selected, name: row.getAttribute('data-yp-section') || row.getAttribute('data-yp-part') || row.getAttribute('data-side-section') || '?',
      face: face(row), icon: icon ? rgb(ics.color) : null, iconStroke: icon ? rgb(ics.stroke === 'none' || !ics.stroke.startsWith('rgb') ? ics.color : ics.stroke) : null, labels: labs,
      dot: rgb(af.backgroundColor), dotShadow: colorsIn(af.boxShadow), lip: colorsIn(tile.boxShadow), rawShadow: tile.boxShadow, hasKey: !!row.querySelector('.neu-yp-key'),
    });
  }
  const html = document.documentElement;
  return { tiles: out, iconOn: (html.getAttribute('data-status-ink-icon') || '').split(' ').includes('needs'), ink: probe('--neu-status-needs-ink'), textOn: (html.getAttribute('data-status-ink-text') || '').split(' ').includes('needs'), accentInk: probe('--neu-c-accent-ink'), inks: Object.fromEntries(['needs', 'next', 'open', 'done'].map((k) => [k, probe('--neu-status-' + k + '-ink')])) };
};

const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const hue = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return null; const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return ((h * 60) + 360) % 360; };
const dh = (a, b) => { const x = hue(a), y = hue(b); if (x == null || y == null) return 999; const d = Math.abs(x - y) % 360; return d > 180 ? 360 - d : d; };
const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
const r1 = (n) => +n.toFixed(2);

for (const theme of ['dark', 'light']) for (const vp of VPS) for (const type of TYPES) {
  test(`an amber tile wears one amber: ${theme} ${vp.width} ${type}`, async ({ browser }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    const ctx = await browser.newContext({ baseURL: ti.project.use.baseURL, hasTouch: vp.width < 1100 });
    const page = await ctx.newPage();
    const ev = { ...EVENT, id: 'e2e-amber-ink-' + type.replace(/\W/g, ''), type, ...(type === 'Couples Trip' ? { endDate: '2026-12-18' } : {}) };
    await open(page, vp, theme, ev);
    await toPlan(page, vp);
    await page.evaluate(() => { for (const a of document.getAnimations()) a.cancel(); });
    const got = await page.evaluate(readTiles);
    const amber = got.tiles.filter((t) => t.state === 'needs' && !t.selected && t.icon);
    const key = `${theme}|${vp.width}|${type}`;
    found[key] = { textOn: got.textOn, ink: got.ink, amber: amber.map((t) => ({ kind: t.kind, name: t.name, icon: t.icon, labels: t.labels.map((l) => l.color), face: t.face })) };
    const rows = [];
    expect(amber.length, `an amber tile is on screen (${key})`).toBeGreaterThan(0);
    for (const t of amber) {
      const w = `${key} ${t.kind} ${t.name}`;
      const inkRatioOnFace = ratio(got.ink, t.face);
      rows.push({ w, icon: r1(ratio(t.icon, t.face)), label: t.labels.map((l) => r1(ratio(l.color, t.face))), ink: r1(inkRatioOnFace), textOn: got.textOn });
      // 1. icon (the glyph's color and its stroke) is the ink token
      // (owner 12/17/2026, candidate F: where the ink does not clear inkIconMin (light, 3.69) the icon is the tile's normal ink and only the dot and lip are amber; e2e/anAmberTileIconReadsAsInk.spec.mjs owns that case)
      expect.soft(got.iconOn, `html[data-status-ink-icon] lists needs exactly where the ink clears 4.5 (${r1(inkRatioOnFace)})`).toBe(inkRatioOnFace >= 4.5);
      if (!got.iconOn) expect.soft(ratio(t.icon, t.face), `${w}: icon vs face`).toBeGreaterThanOrEqual(4.5);
      if (got.iconOn) expect.soft(same(t.icon, got.ink), `${w}: icon color ${t.icon} is the ink ${got.ink}`).toBe(true);
      if (got.iconOn) expect.soft(same(t.iconStroke, got.ink), `${w}: icon stroke ${t.iconStroke} is the ink ${got.ink}`).toBe(true);
      // 2. one hue family with the dot, its ring and the lip
      if (got.iconOn) expect.soft(dh(t.icon, t.dot), `${w}: icon vs dot hue`).toBeLessThanOrEqual(HUE_TOL);
      if (got.iconOn) for (const c of t.dotShadow.slice(0, 1)) expect.soft(dh(t.icon, c), `${w}: icon vs the dot's ring hue`).toBeLessThanOrEqual(HUE_TOL);
      if (got.iconOn && t.lip.length) expect.soft(t.lip.some((c) => dh(t.icon, c) <= HUE_TOL), `${w}: some lip color is in the icon's hue family (${JSON.stringify(t.lip)} from ${t.rawShadow})`).toBe(true);
      // 3. icon is seen
      expect.soft(ratio(t.icon, t.face), `${w}: icon vs face`).toBeGreaterThanOrEqual(3);
      // 4. the label: the ink where it reads as text, else the neighbor tile's label color; never a hairline
      const reads = inkRatioOnFace >= 4.5;
      expect.soft(got.textOn, `html[data-status-ink-text] lists needs exactly where the ink reads (${r1(inkRatioOnFace)})`).toBe(reads);
      // the normal tile ink is the OPEN tile's (a done tile's copy is ink2 by its own older rule, left alone)
      const nb = got.tiles.find((x) => x.kind === t.kind && x.state === 'open' && !x.selected && x.labels.some((l) => /neu-yp-key/.test(l.cls)));
      for (const l of t.labels) {
        expect.soft(l.strokeW, `${w}: ${l.cls} no text-stroke hairline`).toBe(0);
        expect.soft(l.shadow, `${w}: ${l.cls} no text-shadow`).toBe('none');
        if (reads) expect.soft(same(l.color, got.ink), `${w}: ${l.cls} label ${l.color} is the ink ${got.ink}`).toBe(true);
        else {
          // the key word is the neighbor tile's key word color; the "Before the day" note exists only on amber tiles (no neighbor has one), so it must be a neutral ink
          if (/neu-yp-key/.test(l.cls)) { const nbl = nb && nb.labels.find((x) => /neu-yp-key/.test(x.cls)); expect.soft(nbl, `${w}: a neighbor tile has a key word to compare`).toBeTruthy(); if (nbl) expect.soft(same(l.color, nbl.color), `${w}: ${l.cls} label ${l.color} is the neighbor's ${nbl && nbl.color}`).toBe(true); }
          else expect.soft(Math.max(...l.color.slice(0, 3)) - Math.min(...l.color.slice(0, 3)), `${w}: ${l.cls} note is a neutral ink, not amber`).toBeLessThanOrEqual(12);
          expect.soft(ratio(l.color, t.face), `${w}: ${l.cls} label vs face`).toBeGreaterThanOrEqual(7);
        }
      }
    }
    // 5. nothing else changed
    const others = got.tiles.filter((t) => t.state !== 'needs' && !t.selected && t.icon).map((t) => ({ kind: t.kind, state: t.state, name: t.name, icon: t.icon, labels: t.labels.map((l) => l.color) }));
    if (process.env.AMBER_RECORD) { base[key] = others; fs.writeFileSync(BASE, JSON.stringify(base)); }
    // Owner 12/26/2026, "Build the compact grid": beside the sidebar (1024 and up) Your plan draws no key for a door the sidebar has, so the
    // recorded row for that key is not expected there. Every other recorded tile still is.
    else if (base[key]) expect.soft(others, `${key}: done, open and next-up tiles draw as before`).toEqual(base[key].filter((t) => !(vp.width >= TOK.size.bxMin && t.kind === 'plan' && SIDEBAR_DOORS.includes(t.name))));
    if (process.env.AMBERINK_ALL) console.log('AMBERINK_ALL', JSON.stringify({ key, ratios: Object.fromEntries(Object.entries(got.inks).map(([k, c]) => [k, r1(ratio(c, amber[0].face))])), inks: got.inks }));
    console.log('AMBERINK', JSON.stringify({ key, ink: got.ink, textOn: got.textOn, rows }));
    await ctx.close();
  });
}

for (const theme of ['dark', 'light']) test(`a selected amber tile keeps the selected treatment: ${theme} 1440`, async ({ browser }, ti) => {
  test.skip(ti.project.name !== 'desktop');
  const vp = VPS[0]; const ctx = await browser.newContext({ baseURL: ti.project.use.baseURL }); const page = await ctx.newPage();
  await open(page, vp, theme, { ...EVENT, id: 'e2e-amber-ink-sel', type: 'Brunch' }); await toPlan(page, vp);
  const tile = page.locator('.board[data-shell-view="plan"] .yp-row[data-before-day], .board[data-shell-view="plan"] .yp-row:has(.yp-st.is-now)').first();
  await tile.click(); await page.waitForTimeout(600);
  await page.evaluate(() => { for (const a of document.getAnimations()) a.cancel(); });
  const got = await page.evaluate(readTiles);
  const sel = got.tiles.find((t) => t.kind === 'plan' && t.state === 'needs' && t.selected);
  expect(sel, 'the clicked amber tile is selected').toBeTruthy();
  for (const l of sel.labels.filter((x) => /neu-yp-key/.test(x.cls))) expect(l.color, 'selected label stays the accent ink').toEqual(got.accentInk);
  expect(same(sel.icon, got.ink), 'a selected amber tile does not take the amber ink').toBe(false);
  await ctx.close();
});
