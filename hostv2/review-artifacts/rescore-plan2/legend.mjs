// RE-SCORE 2 item 8: the plan page's one-line status legend ([data-yp-legend]): computed font size, line count, per-token ink contrast vs the ground, wrapping, overflow,
// at 1440 / 1180 / 820 / 390 / 360, dark and light, Brunch / Couples Trip / Wedding. usage: OUT=<dir> AFTER=http://localhost:5944/ node legend.mjs
import { chromium } from '@playwright/test';
import fs from 'node:fs'; import path from 'node:path';
import { boot, toPlan, EVENTS, VPS } from './capture.mjs';
const OUT = process.env.OUT; const b = await chromium.launch(); const res = {};
for (const theme of ['dark', 'light']) for (const [evn, ev] of Object.entries(EVENTS)) for (const vn of ['D', 'IL', 'IP', 'P', 'P360']) {
  if (evn !== 'Brunch' && theme === 'light') continue;
  const { ctx, page } = await boot(b, VPS[vn], theme, ev); await toPlan(page, VPS[vn]);
  const r = await page.evaluate(() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
    const rgba = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
    const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
    const under = (el) => { for (let n = el; n; n = n.parentElement) { const c = rgba(getComputedStyle(n).backgroundColor); if (c[3] > 0.95) return c; } return [255, 255, 255, 1]; };
    const e = document.querySelector('[data-yp-legend]'); if (!e) return null; const cs = getComputedStyle(e); const rc = e.getBoundingClientRect(); const g = under(e);
    // every text node's own color (colored words), and its contrast
    const kids = [...e.querySelectorAll('*')].map((k) => ({ t: k.textContent.trim().slice(0, 20), c: ratio(rgba(getComputedStyle(k).color), g), px: parseFloat(getComputedStyle(k).fontSize) }));
    const lh = parseFloat(cs.lineHeight) || rc.height;
    return { text: e.textContent.replace(/\s+/g, ' ').trim(), fontPx: parseFloat(cs.fontSize), weight: cs.fontWeight, lineH: lh, h: Math.round(rc.height), lines: (() => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top / 4))).size; })(), w: Math.round(rc.width), scrollW: e.scrollWidth, clip: e.scrollWidth > e.clientWidth + 1, ink: ratio(rgba(cs.color), g), kids, ovX: document.documentElement.scrollWidth > innerWidth + 1, opacity: cs.opacity, tag: e.tagName, role: e.getAttribute('role'), title: (e.getAttribute('title') || '').slice(0, 80) };
  });
  res[`${theme}-${evn}-${vn}`] = r;
  if (evn === 'Brunch' && theme === 'dark' && (vn === 'P' || vn === 'P360')) { const el = page.locator('[data-yp-legend]'); const bb = await el.boundingBox(); if (bb) await page.screenshot({ path: path.join(OUT, `legend-${vn}.png`), clip: { x: 0, y: Math.max(0, bb.y - 40), width: VPS[vn].width, height: 110 } }); }
  await ctx.close();
}
fs.writeFileSync(path.join(OUT, 'measure-legend.json'), JSON.stringify(res, null, 1)); await b.close();
for (const [k, v] of Object.entries(res)) console.log(k.padEnd(28), v ? `${v.fontPx}px lh${v.lineH} lines ${v.lines} w${v.w}/${v.scrollW} clip ${v.clip} ink ${v.ink} kids ${v.kids.map((x) => x.c).join('/')} ovX ${v.ovX}` : 'NO LEGEND');
console.log(Object.values(res).find((v) => v)?.text);
