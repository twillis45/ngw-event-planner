// RE-SCORE: status dots (done, amber, grey, blue bead, selected bar, next line, late ring) contrast from PIXELS at 4x, dark and light, plus text contrast of the status word.
// The dot body color is the mean of its inner disc; its ground is the median of a ring 1.7R..2.4R outside it (the tile it sits on). Non-text floor 3:1; text 4.5:1.
// usage: OUT=<dir> AFTER=http://127.0.0.1:5933/ node dots.mjs
import { chromium } from '@playwright/test';
import fs from 'node:fs'; import path from 'node:path'; import { PNG } from 'pngjs';
import { boot, toPlan, DOTEV, VPS } from './capture.mjs';
import { collect } from '../../e2e/dotDomeFixture.mjs';
const OUT = process.env.OUT;
const lumc = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const ratio = (a, b) => { const x = lumc(a), y = lumc(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
const pix = (png, ring) => { // ring: 'body' or 'ground'
  const { width: W, height: H, data: d } = png; const cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2; const px = { r: [], g: [], b: [] }; const hi = [], lo = []; let tl = [], br = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const dx = x + .5 - cx, dy = y + .5 - cy, r = Math.hypot(dx, dy), i = (y * W + x) * 4;
    const ok = ring === 'body' ? r < 0.78 * R : (r >= 0.8 * R && r <= 0.98 * R); if (!ok) continue; px.r.push(d[i]); px.g.push(d[i + 1]); px.b.push(d[i + 2]); const t = ((dx + dy) / Math.SQRT2) / R; const L = [d[i], d[i + 1], d[i + 2]]; if (t < -.33) tl.push(lumc(L)); else if (t > .33) br.push(lumc(L)); }
  const mean = (a) => a.reduce((s, v) => s + v, 0) / (a.length || 1);
  return { rgb: [mean(px.r), mean(px.g), mean(px.b)], delta: +(mean(tl) - mean(br)).toFixed(3) };
};
const groundOf = (png) => { // edge pixels of the clip (clip is 3x the dot box, so the border is ground)
  const { width: W, height: H, data: d } = png; const r = [], g = [], b = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (x < W * .12 || x > W * .88 || y < H * .12 || y > H * .88) { const i = (y * W + x) * 4; r.push(d[i]); g.push(d[i + 1]); b.push(d[i + 2]); } }
  return [med(r), med(g), med(b)];
};
const out = {}; const b = await chromium.launch();
for (const theme of ['dark', 'light']) for (const [vn, vp] of [['D', VPS.D], ['P', VPS.P]]) {
  const { ctx, page } = await boot(b, vp, theme, DOTEV, { dpr: 4 }); await toPlan(page, vp);
  const { dots } = await page.evaluate(collect);
  const seen = new Set(); const rows = [];
  for (const d of dots) {
    const key = d.kind + ':' + d.state; if (seen.has(key) || !d.box || d.box.w < 4) continue; seen.add(key);
    const pad = d.box.w; const clip = { x: Math.max(0, d.box.x - pad), y: Math.max(0, d.box.y - pad), width: d.box.w * 3, height: d.box.h * 3 };
    const dot = PNG.sync.read(await page.screenshot({ clip: { x: d.box.x, y: d.box.y, width: d.box.w, height: d.box.h } }));
    const wide = PNG.sync.read(await page.screenshot({ clip }));
    const body = pix(dot, 'body'); const edge = pix(dot, 'edge'); const ground = groundOf(wide);
    rows.push({ kind: d.kind, state: d.state, px: +d.box.w.toFixed(1), body: body.rgb.map(Math.round), ground, ratio: ratio(body.rgb, ground), edge: edge.rgb.map(Math.round), edgeRatio: ratio(edge.rgb, ground), delta: body.delta });
  }
  // selected bar, next line, text words, late ring: computed
  const comp = await page.evaluate(() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
    const rgba = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
    const under = (el) => { for (let n = el; n; n = n.parentElement) { const c = rgba(getComputedStyle(n).backgroundColor); if (c[3] > 0.95) return c; } return [255, 255, 255, 1]; };
    const res = {}; const rows = [...document.querySelectorAll('.board[data-shell-view="plan"] .yp-row')].filter((e) => e.getClientRects().length);
    const sel = rows.find((e) => e.hasAttribute('data-yp-sel')) || rows.find((e) => e.hasAttribute('data-yp-open')); const next = rows.find((e) => e.hasAttribute('data-yp-next'));
    const pe = (el, p) => { const c = getComputedStyle(el, p); return { bg: c.backgroundColor, bgi: c.backgroundImage.slice(0, 40), h: c.height, w: c.width, bs: c.boxShadow.slice(0, 90), content: c.content, under: under(el) }; };
    if (sel) res.selected = { before: pe(sel, '::before'), after: pe(sel, '::after') }; if (next) res.next = { before: pe(next, '::before'), after: pe(next, '::after') };
    res.words = [...document.querySelectorAll('.board[data-shell-view="plan"] .yp-st')].filter((e) => e.getClientRects().length).map((e) => ({ cls: e.className, text: e.textContent.trim(), color: getComputedStyle(e).color, under: under(e), px: getComputedStyle(e).fontSize })).slice(0, 12);
    return res;
  });
  out[`${theme}-${vn}`] = { dots: rows, comp };
  await page.screenshot({ path: path.join(OUT, `dots-${theme}-${vn}.png`) });
  await ctx.close();
}
fs.writeFileSync(path.join(OUT, 'measure-dots-raw.json'), JSON.stringify(out, null, 1)); await b.close(); console.log('done');
