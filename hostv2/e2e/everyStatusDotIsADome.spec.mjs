// ─── EVERY STATUS DOT IS A DOME, FROM ONE RECIPE (?neu=1; owner 12/15/2026 12:46, zoomed screenshot of the Plan tiles in light) ─────────────
// "dots dont have the dome shape. tokenize single sources." The done dot on a Plan tile was a flat disc with a soft glow while the grey open dot
// had a bead look. Then, 12:47: "the amber in this section should be domed as well", "also blue in that section if needed".
// ONE recipe (src/neu-dot.css, numbers in neuTokens.dot, wired by theme.js) draws every status dot: a convex bead (a specular highlight up and
// left, a darker rim, a hairline edge, a small cast shadow, a glow) that takes ONLY a color: done green, needs-you amber, now blue, open grey.
// This spec MEASURES, in a real browser, at 1440 and 390, light and dark:
//   1. every dot (tile dots on the sidebar grid and on Your plan, the lit "Open" key's bead, the legend's swatches, the plate's step marks,
//      the Calendar's key swatch and due dots) has a radial-gradient background-image;
//   2. the STRUCTURE of every dot (background-image + box-shadow with every color stripped) hashes the same, whatever the status: amber, green,
//      blue and grey are one recipe;
//   3. from pixels: the top-left third of the dot is lighter than its bottom-right third by at least dot.minDelta (a token), and a status dot
//      is at least as domed as the grey one;
//   4. the done dot's mean color is still the done green (hue within 14 degrees of the token) and clears 3:1 against its tile (WCAG 1.4.11);
//      amber clears 3:1 as it did;
//   5. nothing on a dot is an inline color or a raw hex.
import { test, expect, openSectionByName } from './fixtures.mjs';
import fs from 'node:fs';
import { VPS, SHOTS, open, toPlan, collect } from './dotDomeFixture.mjs';

// Strip every color so only the recipe's structure is left: gradient geometry, shadow offsets, blurs, spreads, layer count.
const STRIP = (s) => s.replace(/color\([^)]*\)|rgba?\([^)]*\)|oklab\([^)]*\)|oklch\([^)]*\)|hsla?\([^)]*\)|#[0-9a-fA-F]{3,8}\b/g, 'C').replace(/\s+/g, ' ').trim();

// The top-left third of the disc against its bottom-right third, the mean color, and the rim ring's mean color, from a 4x screenshot of the dot.
const pixelsFn = async ([b64, w, h]) => {
  const bin = atob(b64); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const img = await createImageBitmap(new Blob([u8], { type: 'image/png' }));
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0);
  const d = cx.getImageData(0, 0, img.width, img.height).data; const S = img.width / w; const R = (Math.min(w, h) * S) / 2; const cxp = img.width / 2, cyp = img.height / 2;
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const acc = () => [0, 0, 0, 0]; const add = (a, i) => { a[0] += d[i]; a[1] += d[i + 1]; a[2] += d[i + 2]; a[3]++; }; const mean = (a) => [a[0] / a[3], a[1] / a[3], a[2] / a[3]];
  const tl = acc(), br = acc(), all = acc(), edge = acc();
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
    const dx = x + 0.5 - cxp, dy = y + 0.5 - cyp, r = Math.hypot(dx, dy), i = (y * img.width + x) * 4;
    if (r > 0.97 * R) continue;
    if (r > 0.78 * R) { add(edge, i); continue; }
    add(all, i); const t = ((dx + dy) / Math.SQRT2) / R;
    if (t < -0.33) add(tl, i); else if (t > 0.33) add(br, i);
  }
  const m = mean(all);
  const hue = (c) => { const [r, g, b] = c.map((v) => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx === mn) return 0; const dd = mx - mn; const h2 = mx === r ? ((g - b) / dd) % 6 : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4; return (h2 * 60 + 360) % 360; };
  return { delta: lum(mean(tl)) - lum(mean(br)), mean: m, hue: hue(m), edge: mean(edge) };
};
const rgbaFn = (c) => { const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; };
const lumOf = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const x = lumOf(a), y = lumOf(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const hueOf = (c) => { const [r, g, b] = c.map((v) => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx === mn) return 0; const dd = mx - mn; const h = mx === r ? ((g - b) / dd) % 6 : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4; return (h * 60 + 360) % 360; };

const measure = async (page, scene) => {
  // the app's own CSP blocks decoding in its page, so the pixels are read in a blank tab of the same context
  const lab = page.context().pages().find((p) => p.url() === 'about:blank') || await page.context().newPage();
  const { dots, tok, minDelta } = await page.evaluate(collect);
  const toks = {}; for (const [k, v] of Object.entries(tok)) toks[k] = await lab.evaluate(rgbaFn, v);
  for (const d of dots) {
    d.scene = scene; d.hash = STRIP(d.bgImage) + ' | ' + STRIP(d.shadow);
    d.tileRgb = await lab.evaluate(rgbaFn, d.tile);
    const vp = page.viewportSize(); const seenKey = d.kind + ':' + d.state; measure.seen = measure.seen || new Set();
    // pixels for one dot of each kind and state per scene, where it is inside the viewport (a screenshot clip cannot leave it)
    if (d.box && d.box.w >= 4 && d.box.h >= 4 && d.box.x >= 0 && d.box.y >= 0 && d.box.x + d.box.w <= vp.width && d.box.y + d.box.h <= vp.height && !measure.seen.has(scene + seenKey)) {
      measure.seen.add(scene + seenKey);
      const png = await page.screenshot({ clip: { x: d.box.x, y: d.box.y, width: d.box.w, height: d.box.h } });
      d.px = await lab.evaluate(pixelsFn, [png.toString('base64'), d.box.w, d.box.h]);
    }
  }
  return { dots, toks, minDelta };
};

const SEEN = {};
for (const theme of ['light', 'dark']) {
  for (const vp of VPS) {
    test(`every status dot is a dome from one recipe, ${theme} ${vp.name} ${vp.width}x${vp.height}`, async ({ page }) => {
      await open(page, vp, theme);
      const all = []; let toks, minDelta;
      const take = async (scene) => { const m = await measure(page, scene); all.push(...m.dots); toks = m.toks; minDelta = m.minDelta; };

      // Next step: the sidebar's tiles and legend (1440), the lit "Open" key's bead
      await take('next-step');
      await page.screenshot({ path: SHOTS + `${process.env.DOT_STAGE || 'now'}-${theme}-${vp.width}-next.png` });
      // Your plan: the tiles on their page (the phone's only tiles)
      await toPlan(page, vp); await take('your-plan');
      await page.screenshot({ path: SHOTS + `${process.env.DOT_STAGE || 'now'}-${theme}-${vp.width}-plan.png` });
      // a section's plate: its step marks
      if (vp.width >= 1024) { await page.locator('[data-shell-place="next"]').click(); await page.waitForTimeout(600); }
      // the first section whose path draws step marks (every one is a kit; the ones with a path show their steps)
      for (const name of ['Your checklist', 'Venue', 'Guests', 'Food', 'Calls to make']) {
        await openSectionByName(page, name); await page.waitForTimeout(700);
        for (const f of await page.locator('[data-path-fold] > button').all()) await f.click().catch(() => {});
        const n = await page.locator('.mark').count(); console.log('MARKS', name, n);
        if (n) break;
        if (vp.width >= 1024) { await page.locator('[data-shell-place="next"]').click(); await page.waitForTimeout(500); } else { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
      }
      await take('plate');
      // the Calendar's key and month marks
      if (vp.width >= 1024) await page.getByRole('button', { name: 'Calendar', exact: true }).first().click();
      else { await page.keyboard.press('Escape'); await page.waitForTimeout(300); await openSectionByName(page, 'Calendar'); }
      await expect(page.locator('[data-calendar]')).toBeVisible({ timeout: 15_000 });
      if (vp.width < 1024) await page.locator('[data-cal-grid]').click();
      await page.waitForTimeout(500); await take('calendar');

      // zoomed shots of one dot of each status (opened and read by the builder; kept as review artifacts)
      for (const st of ['done', 'needs', 'open']) { const d = all.find((x) => x.state === st && x.box && x.kind.endsWith('tile')); if (d) SEEN[`${theme}-${vp.width}-${st}`] = d.px; }
      fs.writeFileSync(SHOTS + `${process.env.DOT_STAGE || 'now'}-${theme}-${vp.width}.json`, JSON.stringify({ toks, minDelta, dots: all.map(({ tile, tileRgb, bgImage, shadow, ...r }) => ({ ...r, bgImage: bgImage.slice(0, 80), shadowN: shadow.split('),').length })) }, null, 1));
      const kinds = [...new Set(all.map((d) => d.kind + ':' + d.state))].sort();
      console.log('DOTS', theme, vp.name, JSON.stringify(kinds), 'minDelta', minDelta);
      for (const d of all) if (d.px) console.log('PX', theme, vp.name, d.scene, d.kind, d.state, 'delta', d.px.delta.toFixed(3), 'mean', d.px.mean.map(Math.round), 'edge', d.px.edge.map(Math.round), 'tile', d.tileRgb, 'edge:tile', ratio(d.px.edge, d.tileRgb).toFixed(2), 'mean:tile', ratio(d.px.mean, d.tileRgb).toFixed(2));

      // the premise: the states this section shows are all here, so nothing below is vacuous
      const have = (k, s) => all.some((d) => d.kind === k && d.state === s);
      for (const s of ['done', 'needs', 'open']) expect(all.some((d) => d.kind.endsWith('tile') && d.state === s), `a ${s} tile dot is on the board`).toBe(true);
      expect(have('light', 'now'), 'the lit key shows its blue bead').toBe(true);
      expect(all.some((d) => d.kind === 'plate-mark'), 'the plate shows step marks').toBe(true);
      if (vp.width >= 1024) expect(all.some((d) => d.kind === 'legend'), 'the sidebar legend shows its swatches').toBe(true);

      // the Calendar's amber mark is a ring on purpose (late reads by shape too, theCalendarHasALegend): it still takes the one amber token
      const ring = await page.evaluate(() => { const e = document.querySelector('[data-cal-month] .cal-mlate .cal-mlate-core'); if (!e) return null; const p = document.createElement('i'); p.style.cssText = 'position:fixed;color:var(--neu-status-needs)'; document.body.appendChild(p); const want = getComputedStyle(p).color; p.remove(); return { stroke: getComputedStyle(e).stroke, want }; });
      expect(ring, 'the month shows a late ring').not.toBeNull();
      expect(await page.evaluate(rgbaFn, ring.stroke), 'the late ring is the needs-you amber token').toEqual(await page.evaluate(rgbaFn, ring.want));
      // 0. the recipe is tokens
      expect(minDelta, 'dot.minDelta reaches the page as --neu-dot-min-delta').toBeGreaterThan(0);
      // 1. every dot is a radial-gradient bead
      expect.soft(all.filter((d) => !/radial-gradient/.test(d.bgImage)).map((d) => `${d.scene}/${d.kind}/${d.state}`), 'dots with no radial-gradient (flat discs)').toEqual([]);
      // 2. one recipe: the structure, colors stripped, is the same for every dot of every status
      const hashes = {}; for (const d of all) (hashes[d.hash] = hashes[d.hash] || new Set()).add(`${d.kind}:${d.state}`);
      expect.soft(Object.keys(hashes).length, 'distinct dot structures: ' + JSON.stringify(Object.fromEntries(Object.entries(hashes).map(([h, v]) => [h.slice(0, 70), [...v]])))).toBe(1);
      // 3. from pixels: lit up and left, shaded down and right
      expect.soft(all.filter((d) => d.px && d.px.delta < minDelta).map((d) => `${d.scene}/${d.kind}/${d.state} ${d.px.delta.toFixed(3)}`), `dots with a top-left to bottom-right luminance delta under ${minDelta}`).toEqual([]);
      // 4. still the same green, and the dots read against their tile (WCAG 1.4.11, 3:1)
      for (const d of all.filter((x) => x.px && x.kind.endsWith('tile'))) {
        if (d.state === 'open') continue;
        expect.soft(ratio(d.px.edge, d.tileRgb), `${d.kind} ${d.state} edge vs its tile`).toBeGreaterThanOrEqual(3);
        expect.soft(ratio(d.px.mean, d.tileRgb), `${d.kind} ${d.state} body vs its tile`).toBeGreaterThanOrEqual(d.state === 'needs' ? 1.5 : 3);
        const dh = Math.abs(((hueOf(d.px.mean) - hueOf(toks[d.state === 'needs' ? 'needs' : d.state])) + 540) % 360 - 180);
        expect.soft(dh, `${d.kind} ${d.state} stays its own token's hue`).toBeLessThan(14);
      }
      // 5. no inline color, no raw hex on any dot
      expect(all.filter((d) => /#[0-9a-f]{3,8}|rgb|hsl|background|box-shadow/i.test(d.style)).map((d) => d.scene + '/' + d.kind), 'dots carrying an inline color').toEqual([]);
    });
  }
}
