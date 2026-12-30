// ─── EVERY STATUS DOT CLEARS 3:1 AGAINST ITS TILE, IN BOTH THEMES (independent re-score 12/15/2026: "grey open 1.04 to 1.27:1; the legend names it") ───
// WCAG 1.4.11 (non-text contrast, 3:1): a mark that carries meaning has to be seen against what it sits on. The re-score read pixels: the grey "open" dot
// was 1.04 to 1.10 in dark and 1.17 to 1.27 in light (a dark speck on a dark tile) while the legend says "grey = open"; the light blue bead was 2.05 and the
// light amber body 1.88 (its ring 3.24). This spec measures, from a 4x screenshot of every dot state in both themes (script, not eyeball), the dot's BODY
// (mean of the inner disc) and its EDGE (mean of the rim ring, which is the status ring: the 1px edge the recipe draws), each against the tile's own ground.
// Rule: the dot's EDGE clears 3:1 for every state (the ring is what draws the mark on a pale plate; owner ruling: amber #F0A12E keeps its #B06400 ring),
// and its BODY clears 3:1 too except the one state the owner ruled by color: light amber, whose fill #F0A12E is 1.9:1 on the pale tile by design and is
// held at the floor below (no worse than it was). The structure stays one recipe (everyStatusMarkIsCarved.spec.mjs runs beside this and must stay green).
// Red-proof: take `open` out of neuTokens.dot.carve.ringOwn and set ringMix to 100: the grey rows fail. Late is the amber fill too, so it takes the amber floor.
import { test, expect } from './fixtures.mjs';
import { VPS, open, toPlan, collect } from './dotDomeFixture.mjs';

const pixelsFn = async ([b64, w, h]) => {
  const bin = atob(b64); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const img = await createImageBitmap(new Blob([u8], { type: 'image/png' }));
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0);
  const d = cx.getImageData(0, 0, img.width, img.height).data; const S = img.width / w; const R = (Math.min(w, h) * S) / 2; const cxp = img.width / 2, cyp = img.height / 2;
  const acc = () => [0, 0, 0, 0], add = (a, i) => { a[0] += d[i]; a[1] += d[i + 1]; a[2] += d[i + 2]; a[3]++; }, mean = (a) => [a[0] / a[3], a[1] / a[3], a[2] / a[3]];
  const all = acc(), edge = acc();
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) { const r = Math.hypot(x + 0.5 - cxp, y + 0.5 - cyp), i = (y * img.width + x) * 4; if (r > 0.97 * R) continue; if (r > 0.78 * R) add(edge, i); else add(all, i); }
  return { mean: mean(all), edge: mean(edge) };
};
const rgbaFn = (c) => { const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; };
const lumOf = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const x = lumOf(a), y = lumOf(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const FLOOR = 3, AMBER_LIGHT_BODY_FLOOR = 1.5;

for (const theme of ['dark', 'light']) for (const vp of VPS) {
  test(`every status dot state clears 3:1 against its tile: ${theme} ${vp.name} ${vp.width}x${vp.height}`, async ({ browser }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    // 4x, as the re-score read it: a 7px dot at 1x is a few blended pixels and its ring is half a pixel off the grid on a phone
    const ctx = await browser.newContext({ deviceScaleFactor: 4, baseURL: ti.project.use.baseURL });
    const page = await ctx.newPage();
    await open(page, vp, theme);
    // the lit "Open" key's bead breathes (opacity .3 to 1): stop it at full, so the number is the bead's, not the phase it was caught in
    await page.evaluate(() => { for (const el of document.querySelectorAll('.neu-upd-light')) { for (const an of el.getAnimations()) an.cancel(); el.style.opacity = '1'; } });
    const all = [];
    const take = async () => {
      const lab = page.context().pages().find((p) => p.url() === 'about:blank') || await page.context().newPage();
      const { dots } = await page.evaluate(collect); const v = page.viewportSize(); const seen = new Set();
      for (const d of dots) {
        const k = d.kind + ':' + d.state;
        if (!d.box || d.box.w < 4 || d.box.h < 4 || d.box.x < 0 || d.box.y < 0 || d.box.x + d.box.w > v.width || d.box.y + d.box.h > v.height || seen.has(k)) continue;
        seen.add(k);
        const png = await page.screenshot({ clip: { x: d.box.x, y: d.box.y, width: d.box.w, height: d.box.h } });
        const px = await lab.evaluate(pixelsFn, [png.toString('base64'), d.box.w, d.box.h]);
        let tile = await lab.evaluate(rgbaFn, d.tile);
        // a bead that is an element of its own (the lit key's, the legend's swatch) sits on a key face the walker cannot see: hide it and read what is under it
        if (!d.pseudo && !d.kind.endsWith('tile')) {
          const hid = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); if (!e) return false; e.setAttribute('data-hid', e.style.visibility || '-'); e.style.visibility = 'hidden'; return true; }, [d.box.x + d.box.w / 2, d.box.y + d.box.h / 2]);
          if (hid) {
            const under = await page.screenshot({ clip: { x: d.box.x, y: d.box.y, width: d.box.w, height: d.box.h } });
            await page.evaluate(() => { for (const e of document.querySelectorAll('[data-hid]')) { const v = e.getAttribute('data-hid'); e.style.visibility = v === '-' ? '' : v; e.removeAttribute('data-hid'); } });
            tile = (await lab.evaluate(pixelsFn, [under.toString('base64'), d.box.w, d.box.h])).mean;
          }
        }
        all.push({ kind: d.kind, state: d.state, body: ratio(px.mean, tile), edge: ratio(px.edge, tile) });
        if (process.env.DOTSEEN_DEBUG) console.log('DOT', d.kind, d.state, JSON.stringify(d.box), 'tile', d.tile, tile, 'mean', px.mean.map(Math.round), 'edge', px.edge.map(Math.round));
      }
    };
    await take();
    await toPlan(page, vp); await take();
    const byState = {}; for (const d of all) { const s = byState[d.state] = byState[d.state] || { body: 99, edge: 99, n: 0 }; s.body = Math.min(s.body, d.body); s.edge = Math.min(s.edge, d.edge); s.n++; }
    console.log('DOTSEEN', theme, vp.name, JSON.stringify(Object.fromEntries(Object.entries(byState).map(([k, v]) => [k, { body: +v.body.toFixed(2), edge: +v.edge.toFixed(2), n: v.n }]))));
    for (const s of ['done', 'needs', 'open']) expect(byState[s], `a ${s} dot is on screen`).toBeTruthy();
    if (vp.width >= 1024) expect(byState.now, 'the blue "Open" key bead is on screen').toBeTruthy();
    await ctx.close();
    for (const d of all) {
      expect.soft(d.edge, `${d.kind} ${d.state}: edge vs its tile, ${theme} ${vp.name}`).toBeGreaterThanOrEqual(FLOOR);
      const floor = theme === 'light' && (d.state === 'needs' || d.state === 'late') ? AMBER_LIGHT_BODY_FLOOR : FLOOR;
      // TO DO IS AN EMPTY WELL (owner 12/29/2026): its floor is the plate's own well tone, so only its hairline reads against the tile (above)
      if (d.state === 'open') expect.soft(d.body, `${d.kind} ${d.state}: the well is empty, ${theme} ${vp.name}`).toBeLessThan(AMBER_LIGHT_BODY_FLOOR);
      else expect.soft(d.body, `${d.kind} ${d.state}: body vs its tile, ${theme} ${vp.name}`).toBeGreaterThanOrEqual(floor);
    }
  });
}
