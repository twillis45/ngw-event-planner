// ─── THE LIGHT AMBER TILE'S ICON WEARS THE TILE'S INK (owner ruling 12/17/2026: candidate F) ───
// "on light theme amber icons showing as brown" (12/16). The owner chose F (review-artifacts/amber-icon/comparison.png): on the light-theme amber
// tile ("Guests / final count") the icon glyph is the tile's normal ink; amber is carried by the dot and the lip only. The icon wears the status ink
// only where that ink clears neuTokens.status.inkIconMin (4.5:1) on the plate (theme.js, html[data-status-ink-icon]); light amber #B06400 (3.69) does not, dark amber (7.57) does.
// Measured here from computed style, per theme, at 390 and 1440: the glyph color against the tile face, and (light) that it is the neighbor label's ink.
// Gates: light glyph vs face >= 4.5; light glyph is the tile's ink (not amber hue); dark glyph is still the amber ink (unchanged).
// Red-proof: set neuTokens.status.inkIconMin back to 3 and light reads #B06400 at 3.69:1 on the tile face, so the 4.5 row fails.
import fs from 'node:fs';
import { test, expect } from './fixtures.mjs';
import { EVENT, open, toPlan } from './dotDomeFixture.mjs';

const VPS = [{ name: 'P', width: 390, height: 844 }, { name: 'D', width: 1440, height: 900 }];
const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

const read = () => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const rgb = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; };
  const face = (el) => { for (let n = el; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (!/rgba?\(.*,\s*0\)$|transparent/.test(c)) return rgb(c); } return [255, 255, 255]; };
  const sat = ([r, g, b]) => Math.max(r, g, b) - Math.min(r, g, b);
  const out = [];
  for (const row of document.querySelectorAll('.board[data-shell-view="plan"] .yp-row, .srail .srail-g:has(.srail-prog) > .srail-row')) {
    if (!row.getClientRects().length) continue;
    const needs = row.hasAttribute('data-before-day') || row.querySelector('.yp-st.is-now'); if (!needs) continue;
    if (row.classList.contains('on') || row.hasAttribute('data-yp-sel') || row.hasAttribute('data-yp-open')) continue;
    const ic = row.querySelector('.srail-i'); if (!ic) continue;
    const key = row.querySelector('.neu-yp-key');
    out.push({ kind: row.closest('.srail') ? 'rail' : 'plan', glyph: rgb(getComputedStyle(ic).color), face: face(row), keyInk: key ? rgb(getComputedStyle(key).color) : null, dot: rgb(getComputedStyle(row, '::after').backgroundColor), sat: sat(rgb(getComputedStyle(ic).color)) });
  }
  return out;
};

for (const theme of ['light', 'dark']) for (const vp of VPS) {
  test(`the amber tile's icon, ${theme} at ${vp.width}`, async ({ browser }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    const ctx = await browser.newContext({ baseURL: ti.project.use.baseURL, hasTouch: vp.width < 1100 }); const page = await ctx.newPage();
    await open(page, vp, theme, { ...EVENT, id: 'e2e-amber-icon-f' }); await toPlan(page, vp);
    await page.evaluate(() => { for (const a of document.getAnimations()) a.cancel(); });
    // AMBER_SHOTS=<dir> [AMBER_TAG=before|after] writes a 4x crop of the amber tile and its neighbors (review-artifacts/optrow-amber/).
    if (process.env.AMBER_SHOTS) {
      fs.mkdirSync(process.env.AMBER_SHOTS, { recursive: true });
      const cp = await ctx.newCDPSession(page); await cp.send('Emulation.setDeviceMetricsOverride', { width: vp.width, height: vp.height, deviceScaleFactor: 3, mobile: vp.width < 1100 }); await page.waitForTimeout(400);
      const tile = page.locator('.board[data-shell-view="plan"] .yp-row:is([data-before-day], :has(.yp-st.is-now)):not([data-yp-sel]):visible, .srail .srail-g:has(.srail-prog) > .srail-row:is([data-before-day], :has(.yp-st.is-now)):visible').first();
      await tile.scrollIntoViewIfNeeded(); const bb = await tile.boundingBox(); const pad = 70;
      await page.screenshot({ path: `${process.env.AMBER_SHOTS}/${process.env.AMBER_TAG || 'after'}-amber-${theme}-${vp.width}.png`, clip: { x: Math.max(0, bb.x - 12), y: Math.max(0, bb.y - pad), width: Math.min(vp.width - Math.max(0, bb.x - 12), bb.width + 24), height: bb.height + 2 * pad } });
    }
    const tiles = await page.evaluate(read);
    expect(tiles.length, 'an unselected amber tile is on screen').toBeGreaterThan(0);
    for (const t of tiles) {
      const r = +ratio(t.glyph, t.face).toFixed(2);
      console.log('AMBERICON', JSON.stringify({ theme, vp: vp.width, kind: t.kind, glyph: t.glyph, face: t.face, ratio: r, keyInk: t.keyInk }));
      if (theme === 'light') {
        expect.soft(r, `${t.kind}: glyph ${t.glyph} vs face ${t.face} >= 4.5:1 (was 3.69 in #B06400)`).toBeGreaterThanOrEqual(4.5);
        expect.soft(t.sat, `${t.kind}: glyph is a neutral ink, not amber (channel spread)`).toBeLessThanOrEqual(24);
        expect.soft(t.dot[0] - t.dot[2], `${t.kind}: the dot still carries the amber`).toBeGreaterThan(80);
      } else {
        expect.soft(t.glyph[0] - t.glyph[2], `${t.kind}: dark glyph stays amber (unchanged)`).toBeGreaterThan(60);
      }
    }
    await ctx.close();
  });
}
