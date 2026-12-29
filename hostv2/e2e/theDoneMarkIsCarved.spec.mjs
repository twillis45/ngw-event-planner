// ─── THE DRAWN DONE CHECK IS THE SAME CARVED WELL AS EVERY OTHER STATUS MARK (?neu=1; owner 12/29/2026 replaces the dome; before: owner 12/15/2026 19:28, a light screenshot of the part list) ─────────
// "The menu / All set" wore a flat dark-green sticker disc with a white check; the row under it, "Dietary needs", wore a glossy blue dome in a raised
// well. Owner: "green check mark is fine doesn't look like same family as blue." The check stays; it is drawn ON the done floor (src/neu-dot.css),
// from the one recipe (neuTokens.dot via theme.js), in the part list's well where there is one. Measured here, in a real browser, at 1440 and 390,
// light and dark, on every done check on every door of the plan (dotSurfaces.visitDoors):
//   1. the check wears the done recipe (no highlight gradient; its carve, colors stripped, hashes the same as a done status mark's)
//      and its fill is the done token (the one --neu-status-done green the tile's dot and the legend use);
//   2. the tick is there: a path drawn, about dot.check.stroke px wide (never thinner than 1.8), 2px-class round caps from the glyph;
//   3. the ink clears 3:1 (WCAG 1.4.11) against the WORST pixel of the dome under the tick (the highlight included), dome drawn without its tick;
//   4. NO REFLECTION (owner 12/16 03:16): the brightest pixel inside the bead is the fill itself (the check bead's specular is dot.check.hlSpec = 0), and the body is still the done green (hue within 14 degrees);
//   5. size is dot.check.size and fits the slot (the part list's well is 24px and stays a well: its own tone and carve, not a done fill);
//   6. the row's words are not printed green (DONE = the dot only);  7. no inline color.
import fs from 'node:fs';
import { test, expect } from './fixtures.mjs';
import { VPS, EVENT, open, toPlan } from './dotDomeFixture.mjs';
import { DONE_SEL, collectMarks } from './doneMarkFixture.mjs';
import { visitDoors } from './dotSurfaces.mjs';

// Every call the Cookout asks, answered: Calls to make is the one page a phone draws the part list on (Start to finish), and its done marks show when nothing is open.
const CALLS_SETTLED = { grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade', fire_type: 'Charcoal grill' };

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8')).dot;
const STRIP = (s) => s.replace(/color\([^)]*\)|rgba?\([^)]*\)|oklab\([^)]*\)|oklch\([^)]*\)|hsla?\([^)]*\)|#[0-9a-fA-F]{3,8}\b/g, 'C').replace(/\s+/g, ' ').trim();
const rgbaFn = (c) => { const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; };
// Pixels of the dome drawn WITHOUT its tick: lit/shaded thirds, mean, and the color under each point of the tick's path.
const pixFn = async ([b64, w, h, pts]) => {
  const bin = atob(b64); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const img = await createImageBitmap(new Blob([u8], { type: 'image/png' }));
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0);
  const d = cx.getImageData(0, 0, img.width, img.height).data; const S = img.width / w; const R = (Math.min(w, h) * S) / 2; const cxp = img.width / 2, cyp = img.height / 2;
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const acc = () => [0, 0, 0, 0]; const add = (a, i) => { a[0] += d[i]; a[1] += d[i + 1]; a[2] += d[i + 2]; a[3]++; }; const mean = (a) => [a[0] / a[3], a[1] / a[3], a[2] / a[3]];
  const tl = acc(), br = acc(), all = acc();
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
    const dx = x + 0.5 - cxp, dy = y + 0.5 - cyp, r = Math.hypot(dx, dy), i = (y * img.width + x) * 4;
    if (r > 0.78 * R) continue; add(all, i); const t = ((dx + dy) / Math.SQRT2) / R; if (t < -0.33) add(tl, i); else if (t > 0.33) add(br, i);
  }
  const under = pts.map(([px, py]) => { const a = acc(); for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const x = Math.round(px * S) + dx, y = Math.round(py * S) + dy; if (x >= 0 && y >= 0 && x < img.width && y < img.height) add(a, (y * img.width + x) * 4); } return mean(a); });
  const m = mean(all); const [r, g, b] = m.map((v) => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), dd = mx - mn;
  const hue = dd === 0 ? 0 : ((mx === r ? ((g - b) / dd) % 6 : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4) * 60 + 360) % 360;
  let peak = 0; for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) { const dx = x + 0.5 - cxp, dy = y + 0.5 - cyp; if (Math.hypot(dx, dy) > 0.6 * R) continue; const i = (y * img.width + x) * 4; peak = Math.max(peak, lum([d[i], d[i + 1], d[i + 2]])); }
  return { delta: lum(mean(tl)) - lum(mean(br)), peak, hue, under, mean: m };
};
const lumOf = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const x = lumOf(a), y = lumOf(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const hueOf = ([r, g, b]) => { [r, g, b] = [r / 255, g / 255, b / 255]; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), dd = mx - mn; return dd === 0 ? 0 : ((mx === r ? ((g - b) / dd) % 6 : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4) * 60 + 360) % 360; };

for (const dpr of [1, 4]) for (const theme of ['light', 'dark']) for (const vp of VPS) {
  test.describe(`${dpr}x`, () => { test.use({ deviceScaleFactor: dpr });
  test(`${theme} ${vp.name} ${dpr}x: every done check is the done well`, async ({ page }) => {
    test.setTimeout(540000);
    // The part list is what carries the done check. A phone draws it only on Calls to make, and only done once every call is answered (CALLS_SETTLED);
    // a phone's open page (a part page, the guests page, a sheet) is closed (Escape) before the next row.
    await open(page, vp, theme, { ...EVENT, foodChoices: CALLS_SETTLED }); await toPlan(page, vp);
    const toPlanClosing = async (p, v) => {
      for (let i = 0; i < 3 && v.width < 1024 && !(await p.evaluate(() => { const r = document.querySelector('[data-your-plan] [data-yp-section]'); if (!r) return false; const b = r.getBoundingClientRect(); const t = document.elementFromPoint(b.x + b.width / 2, Math.min(b.y + b.height / 2, innerHeight - 1)); return !!t && r.contains(t); })); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(400); }
      await toPlan(p, v);
    };
    const lab = page.context().pages().find((p) => p.url() === 'about:blank') || await page.context().newPage();
    const all = []; let seenPartList = false;
    await visitDoors(page, vp, toPlanClosing, async (sc) => {
      const { ref, marks } = await page.evaluate(collectMarks, DONE_SEL);
      const fill = await lab.evaluate(rgbaFn, ref.fill);
      const done = new Set();
      for (const m of marks) {
        m.scene = sc; m.refHash = STRIP(ref.bgImage) + ' | ' + STRIP(ref.shadow); m.hash = STRIP(m.bgImage) + ' | ' + STRIP(m.shadow); m.tok = fill; m.fillRgb = await lab.evaluate(rgbaFn, m.fill); m.well = await lab.evaluate(rgbaFn, ref.well);
        if (/neu-vp-mark/.test(m.kind)) seenPartList = true;
        const k = m.kind; const onScreen = m.box.x >= 0 && m.box.y >= 0 && m.box.x + m.box.w <= vp.width && m.box.y + m.box.h <= vp.height;
        if (!done.has(k) && onScreen && m.hasCheck) {
          done.add(k);
          // the dome without its tick, from a 4x render, then the color under every point of the tick
          const h = await page.evaluateHandle(([sel, x, y]) => [...document.querySelectorAll(sel)].find((e) => { const r = e.getBoundingClientRect(); return Math.abs(r.x - x) < 0.5 && Math.abs(r.y - y) < 0.5; }), [DONE_SEL, m.box.x, m.box.y]);
          await h.evaluate((e) => e.querySelectorAll('path').forEach((p) => { p.style.setProperty('display', 'none', 'important'); }));
          const png = await page.screenshot({ clip: { x: m.box.x, y: m.box.y, width: m.box.w, height: m.box.h } });
          await h.evaluate((e) => e.querySelectorAll('path').forEach((p) => p.style.removeProperty('display')));
          m.px = await lab.evaluate(pixFn, [png.toString('base64'), m.box.w, m.box.h, m.pts]);
          m.inkRgb = await lab.evaluate(rgbaFn, m.ink);
        }
        all.push(m);
      }
    });
    const tag = (m) => `${m.scene}/${m.kind}`;
    for (const m of all) console.log('MARK', theme, vp.name, tag(m), 'size', m.box.w.toFixed(1), 'stroke', m.strokePx.toFixed(2), 'bg', /inset/.test(m.shadow) ? 'well' : 'FLAT', 'fill', m.fill, m.px ? `peak-fill ${(m.px.peak - lumOf(m.tok)).toFixed(3)} worst-ink:dome ${Math.min(...m.px.under.map((u) => ratio(m.inkRgb, u))).toFixed(2)}` : '');
    expect(seenPartList, 'the part list (.neu-vp-mark.is-done) is on a scene: nothing below is vacuous').toBe(true);
    expect(all.length, 'done checks were found').toBeGreaterThan(0);
    expect.soft(all.filter((m) => m.bgImage !== 'none' || !/inset/.test(m.shadow)).map(tag), 'done checks that are not a plain floor in a well').toEqual([]);
    expect.soft(all.filter((m) => m.hash !== m.refHash).map(tag), 'done checks whose structure is not the done dot recipe').toEqual([]);
    expect.soft(all.filter((m) => m.fillRgb.some((v, i) => Math.abs(v - m.tok[i]) > 1)).map(tag), 'done checks not filled with the done token').toEqual([]);
    expect.soft(all.filter((m) => !m.hasCheck || m.strokePx < 1.8).map((m) => tag(m) + ' ' + m.strokePx.toFixed(2)), 'done checks with no tick or one thinner than 1.8px').toEqual([]);
    expect.soft(all.filter((m) => Math.abs(m.box.w - TOK.check.size) > 0.5 || m.box.w > m.parentBox.w + 0.5 && /well|mark/.test(m.kind)).map((m) => tag(m) + ' ' + m.box.w), `done checks not ${TOK.check.size}px or bigger than their slot`).toEqual([]);
    for (const m of all.filter((x) => x.px)) {
      expect.soft(Math.min(...m.px.under.map((u) => ratio(m.inkRgb, u))), `${tag(m)} tick vs the worst dome pixel under it (3:1)`).toBeGreaterThanOrEqual(3);
      // no reflection (owner 12/16 03:16): the brightest pixel inside the bead, away from the rim (r <= 0.6), is the fill itself. A specular blob lifts it by 0.2 or more of luminance; flat-lit measured 0.000 at 1x and 4x, light and dark, so the floor is 0.01.
      expect.soft(m.px.peak - lumOf(m.tok), `${tag(m)} no highlight blob inside the bead`).toBeLessThanOrEqual(0.01);
      expect.soft(Math.abs(((m.px.hue - hueOf(m.tok)) + 540) % 360 - 180), `${tag(m)} stays the done token's hue`).toBeLessThan(14);
    }
    for (const m of all.filter((x) => /neu-vp-mark|neu-af-donemark/.test(x.kind))) {
      expect.soft(m.parentBg, `${tag(m)} keeps its well`).toBe(`rgb(${m.well.join(', ')})`);
      expect.soft(m.parentShadow, `${tag(m)} well keeps its carve`).not.toBe('none');
    }
    for (const m of all.filter((x) => x.label)) { const [r, g, b] = m.label.match(/\d+(\.\d+)?/g).map(Number); expect.soft(g - Math.max(r, b), `${tag(m)} row words are not green`).toBeLessThan(20); }
    expect.soft(all.filter((m) => /#[0-9a-f]{3,8}|rgb|hsl|background|box-shadow|color/i.test(m.style)).map(tag), 'done checks carrying an inline color').toEqual([]);
  });
  });
}
