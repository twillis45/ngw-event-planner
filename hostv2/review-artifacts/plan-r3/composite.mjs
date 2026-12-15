// PLAN R3 side by side (owner rule): BOARD | BUILT before | BUILT after, dark only (the canvas draws dark; there is no light board), at 1440, 1180 and 390,
// plus a 2x close-up of the legend line before and after. Run through the slot gate (it launches a browser):
//   BEFORE=<dist dir of the preview before this round> AFTER=<dist dir of this build> OUT=<this dir> scripts/pwslot.sh node review-artifacts/plan-r3/composite.mjs
// board-YP1-D / -YP1-IL / -YP1 are the canvas boards YP1-D, YP1-IL and YP1 cropped from the re-score's composites
// (docs/audits/2026-12-15_RESCORE_PLAN2.md, hostv2/review-artifacts/rescore-plan2/sidebyside-board-*.png: viewport size, below the 38px label bar).
// Each dist is served from its own throwaway static server on an ephemeral port (no PW_*_PORT is read or set).
import { chromium } from '@playwright/test';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const OUT = process.env.OUT, DIRS = { before: process.env.BEFORE, after: process.env.AFTER };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/json' };
const serve = (dir) => new Promise((res) => { const s = http.createServer((q, r) => { let f = path.join(dir, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, '127.0.0.1', () => res(s)); });
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const EV = { id: 'e2e-r2-brunch', name: 'Winter Brunch', type: 'Brunch', createdAt: '2026-10-01', date: dateIn(20), startTime: '11:00', startTimeSource: 'host', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  guests: Array.from({ length: 12 }, (_, i) => g(i, i < 7 ? 'Yes' : 'Pending')), vendors: [], timeline: [{ id: 't1', task: 'Send the invitations', leadDays: 21 }, { id: 't2', task: 'Confirm the headcount', leadDays: 7 }, { id: 't3', task: 'Shop for the food', leadDays: 2 }], budget: [{ id: 'food', category: 'Food', budgeted: 600, actual: 150 }] };
const VPS = [['YP1-D', 'D', 1440, 900], ['YP1-IL', 'IL', 1180, 820], ['YP1', 'P', 390, 844]];
const b = await chromium.launch(); const servers = {}; for (const k of Object.keys(DIRS)) servers[k] = await serve(DIRS[k]);
const shot = async (which, w, h, name) => {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 1024, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
  await page.goto(`http://127.0.0.1:${servers[which].address().port}/?neu=1&noanalytics=1&theme=dark`); await page.waitForTimeout(1800);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  await page.locator('[data-shell-place="plan"]:visible, [data-shell-tab="plan"]:visible').first().click(); await page.waitForTimeout(900);
  const f = path.join(OUT, `${which}-${name}.png`); await page.screenshot({ path: f });
  const bb = await page.locator('[data-yp-legend]').boundingBox(); const info = await page.locator('[data-yp-legend]').evaluate((e) => ({ px: getComputedStyle(e).fontSize, text: e.textContent }));
  console.log(which, name, 'legend', JSON.stringify(info), 'box', JSON.stringify(bb));
  await ctx.close(); return { f, bb };
};
const compose = async (parts, file) => { // parts: [label, path]
  const p = await b.newPage({ viewport: { width: 400, height: 400 } });
  const html = parts.map(([l, f]) => `<div><div style="padding:6px 10px;background:#000;color:#fff">${l}</div><img src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}"></div>`).join('');
  await p.setContent(`<body style="margin:0;background:#888;font:700 22px system-ui;display:flex;gap:12px;align-items:flex-start">${html}</body>`); await p.waitForTimeout(300); await p.screenshot({ path: file, fullPage: true }); await p.close();
};
const zoom = async (which, w, h, name) => { // the legend line at 2x, with room around it
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 1024, deviceScaleFactor: 2 }); const page = await ctx.newPage();
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
  await page.goto(`http://127.0.0.1:${servers[which].address().port}/?neu=1&noanalytics=1&theme=dark`); await page.waitForTimeout(1800);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  await page.locator('[data-shell-place="plan"]:visible, [data-shell-tab="plan"]:visible').first().click(); await page.waitForTimeout(900);
  const bb = await page.locator('[data-yp-legend]').boundingBox(); const f = path.join(OUT, `zoom-${which}-${name}.png`);
  await page.screenshot({ path: f, clip: { x: Math.max(0, bb.x - 12), y: Math.max(0, bb.y - 30), width: Math.min(w - Math.max(0, bb.x - 12), bb.width + 24), height: bb.height + 60 } }); await ctx.close(); return f;
};
for (const [board, name, w, h] of VPS) {
  const before = await shot('before', w, h, name), after = await shot('after', w, h, name);
  await compose([[`BOARD ${board}`, path.join(OUT, `board-${board}.png`)], ['BUILT before (neu-preview ebc0ba4d5)', before.f], ['BUILT after (neu-plan-r3)', after.f]], path.join(OUT, `sidebyside-${board}-${name}.png`));
  await compose([['BEFORE legend, 2x', await zoom('before', w, h, name)], ['AFTER legend, 2x', await zoom('after', w, h, name)]], path.join(OUT, `legend-closeup-${name}.png`));
}
for (const s of Object.values(servers)) s.close(); await b.close();
