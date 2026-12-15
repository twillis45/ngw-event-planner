// RE-SCORE 2 (after rim.dark.right): edge crispness of the raised surfaces, dark vs light, at DPR 1 and 2 (owner 12/15 15:26: "dark panel edges look softer, esp. the lit edge top-right").
// For the Plan plate and a raised Plan tile: sample the screenshot along a line perpendicular to the TOP edge, the RIGHT edge, the LEFT edge and the TOP-RIGHT corner's 45 degree ray.
// Per profile (1 sample per device px, bilinear): outside = median of 4..8 css px outside the edge band; fill = median of 4..8 css px inside.
//   rise10_90  = device px between 10% and 90% of the step from outside to fill, measured on the WHOLE transition (shadows included)
//   peak       = the hairline: max luminance (0..255 gray) within +-2.5 css px of the edge minus the fill; contrast = WCAG ratio peak pixel vs fill
//   sharp      = max gradient (gray levels per device px) inside +-3 css px
// usage: OUT=<dir> AFTER=... node edges.mjs
import { chromium } from '@playwright/test';
import fs from 'node:fs'; import path from 'node:path'; import { PNG } from 'pngjs';
import { boot, toPlan, tile, EVENTS, VPS } from './capture.mjs';
const OUT = process.env.OUT;
const gray = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const ratio = (a, b) => { const x = lin(a), y = lin(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const med = (a) => { a = [...a].sort((x, y) => x - y); return a[a.length >> 1]; };
const prof = (png, ox, oy, dx, dy, dpr, from, to) => { // ox,oy device px of the edge point; (dx,dy) unit vector pointing INSIDE; returns [{s css px (neg outside), g}]
  const { width: W, height: H, data } = png; const s = []; const step = 1 / dpr * (dpr >= 2 ? 0.5 : 1);
  for (let t = from; t <= to + 1e-9; t += step) { const x = ox + dx * t * dpr, y = oy + dy * t * dpr; const x0 = Math.floor(x), y0 = Math.floor(y); if (x0 < 0 || y0 < 0 || x0 + 1 >= W || y0 + 1 >= H) continue; const fx = x - x0, fy = y - y0;
    const gi = (xx, yy) => gray(data, (yy * W + xx) * 4); const g = gi(x0, y0) * (1 - fx) * (1 - fy) + gi(x0 + 1, y0) * fx * (1 - fy) + gi(x0, y0 + 1) * (1 - fx) * fy + gi(x0 + 1, y0 + 1) * fx * fy; s.push({ t, g }); }
  return s;
};
const analyze = (s, dpr) => {
  const outside = med(s.filter((p) => p.t <= -4 && p.t >= -8).map((p) => p.g)), fill = med(s.filter((p) => p.t >= 4 && p.t <= 8).map((p) => p.g));
  const band = s.filter((p) => p.t >= -2.5 && p.t <= 2.5); const pk = band.reduce((a, p) => (p.g > a.g ? p : a), band[0]); const peak = pk.g - fill;
  const step = fill - outside; const lo = outside + 0.1 * step, hi = outside + 0.9 * step; let t10 = null, t90 = null;
  // first crossing of 10% then 90% scanning from outside inward, smoothing nothing (a hairline peak above fill can overshoot: use first crossings)
  for (let i = 1; i < s.length; i++) { const a = s[i - 1], c = s[i]; const up = step >= 0; const cross = (lev) => (up ? a.g < lev && c.g >= lev : a.g > lev && c.g <= lev); if (t10 === null && cross(lo)) t10 = a.t + (c.t - a.t) * ((lo - a.g) / (c.g - a.g)); if (t10 !== null && t90 === null && cross(hi)) t90 = a.t + (c.t - a.t) * ((hi - a.g) / (c.g - a.g)); }
  let maxGrad = 0; for (let i = 1; i < s.length; i++) if (Math.abs(s[i].t) <= 3) maxGrad = Math.max(maxGrad, Math.abs(s[i].g - s[i - 1].g) / ((s[i].t - s[i - 1].t) * dpr));
  return { outside: +outside.toFixed(1), fill: +fill.toFixed(1), step: +step.toFixed(1), rise10_90_devpx: t10 !== null && t90 !== null ? +((t90 - t10) * dpr).toFixed(2) : null, peakAboveFill: +peak.toFixed(1), peakAt_css: +pk.t.toFixed(2), peakContrast: +ratio(fill + peak, fill).toFixed(2), maxGradPerDevPx: +maxGrad.toFixed(1) };
};
const res = {}; const b = await chromium.launch();
const rect = (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, rad: parseFloat(getComputedStyle(e).borderTopRightRadius) || 0 }; };
const measure = (png, r, dpr, label, res, key) => {
  if (!r) { res[key] = null; return; }
  const D = (v) => v * dpr; const cxm = r.x + r.w / 2, cym = r.y + r.h / 2; const rad = Math.min(r.rad, r.w / 2, r.h / 2); const rr = {}; const raw = {};
  const P = (nm, ...a) => { const q = prof(png, ...a); raw[nm] = q.map((x) => [x.t, +x.g.toFixed(1)]); return q; };
  rr.top = analyze(P('top', D(cxm), D(r.y), 0, 1, dpr, -10, 10), dpr);
  rr.right = analyze(P('right', D(r.x + r.w), D(cym), -1, 0, dpr, -10, 10), dpr);
  rr.left = analyze(P('left', D(r.x), D(cym), 1, 0, dpr, -10, 10), dpr);
  rr.bottom = analyze(P('bottom', D(cxm), D(r.y + r.h), 0, -1, dpr, -10, 10), dpr);
  const ccx = r.x + r.w - rad, ccy = r.y + rad, k = Math.SQRT1_2; rr.topRight = analyze(P('topRight', D(ccx + rad * k), D(ccy - rad * k), -k, k, dpr, -10, 10), dpr);
  rr.arc = [90, 75, 60, 45, 30, 15, 0].map((ang) => { const a = ang * Math.PI / 180, ux = Math.cos(a), uy = -Math.sin(a); const q = prof(png, D(ccx + rad * ux), D(ccy + rad * uy), -ux, -uy, dpr, -10, 10);
    const base = med(q.filter((p) => Math.abs(p.t) >= 2 && Math.abs(p.t) <= 4).map((p) => p.g)); const near = q.filter((p) => Math.abs(p.t) <= 2.5); const ex = near.reduce((x, p) => (Math.abs(p.g - base) > Math.abs(x.g - base) ? p : x), near[0]); return [ang, +(ex.g - base).toFixed(1), +ratio(ex.g, base).toFixed(2)]; });
  rr.raw = raw; rr.radius = rad; rr.box = [Math.round(r.w), Math.round(r.h)]; res[key] = rr;
};
for (const theme of ['dark', 'light']) for (const dpr of [1, 2]) {
  const vp = VPS.D; const { ctx, page } = await boot(b, vp, theme, EVENTS.Brunch, { dpr });
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.mouse.move(2, 2); await page.waitForTimeout(900);
  // view 1: Next step: the screen plate, the rail, a rail tile, the lit key
  const t1 = await page.evaluate((fn) => { const rect = eval(fn); const q = (s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length); return e ? rect(e) : null; };
    return { escreen: q('.escreen'), rail: q('.srail'), railTile: q('.srail-row'), key: q('.neu-key.neu-rail-zoom') }; }, rect.toString());
  const png1 = PNG.sync.read(await page.screenshot());
  for (const [n, r] of Object.entries(t1)) measure(png1, r, dpr, n, res, `${theme}-dpr${dpr}-${n}`);
  if (dpr === 2) await page.screenshot({ path: path.join(OUT, `edge-${theme}-dpr2.png`), clip: { x: t1.escreen ? t1.escreen.x + t1.escreen.w - 140 : 0, y: t1.escreen ? Math.max(0, t1.escreen.y - 20) : 0, width: 170, height: 120 } });
  // view 2: Your plan: the door plate and a raised tile
  await toPlan(page, vp); await page.mouse.move(2, 2); await page.waitForTimeout(900);
  const t2 = await page.evaluate((fn) => { const rect = eval(fn); const plate = document.querySelector('[data-dp-plate]');
    const raised = [...document.querySelectorAll('.board[data-shell-view="plan"] .yp-row')].find((e) => /Hiring/.test(e.textContent) && e.getClientRects().length);
    return { dpPlate: plate ? rect(plate) : null, planTile: raised ? rect(raised) : null }; }, rect.toString());
  const png2 = PNG.sync.read(await page.screenshot());
  for (const [n, r] of Object.entries(t2)) measure(png2, r, dpr, n, res, `${theme}-dpr${dpr}-${n}`);
  await ctx.close();
}
fs.writeFileSync(path.join(OUT, 'measure-edges.json'), JSON.stringify(res, null, 1)); await b.close(); console.log('done');
