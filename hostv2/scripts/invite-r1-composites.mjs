// Invite r1 composites (12/15/2026): BOARD | BUILT before | BUILT after, dark, labeled.
//   node scripts/invite-r1-composites.mjs <afterRoot> <beforeRoot> <boardsDir> <outDir>
// afterRoot/beforeRoot: roots whose hostv2/dist was built by `AUTH_BYPASS=false npm run e2e:build`; boardsDir: the canvas's project/ files.
// Scenes: the Your invite page with 20 guests (no board draws a route line ON this page; GI4 draws it on the Next step card, the nearest board).
//         Run through scripts/pwslot.sh. Made-up people; nothing is sent.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const [AFTER, BEFORE, BOARDS, OUT] = process.argv.slice(2);
const require = createRequire(path.join(AFTER, 'hostv2/package.json'));
const { chromium } = require('playwright');
const PORT = { after: 5861, before: 5862, boards: 5863 };
const base = (p) => `http://127.0.0.1:${p}/ngw-event-planner/hostv2/`;
fs.mkdirSync(OUT, { recursive: true });
const servers = [];
// A built dist served as files under the deploy base (no vite config needed, so any root with a dist works).
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const preview = (root, port) => new Promise((res) => {
  const dist = path.join(root, 'hostv2/dist');
  const srv = http.createServer((q, r) => {
    let u = decodeURIComponent(q.url.split('?')[0]).replace('/ngw-event-planner/hostv2/', '/');
    let f = path.join(dist, u.endsWith('/') ? u + 'index.html' : u);
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(dist, 'index.html');
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
  }).listen(port, '127.0.0.1', res);
  servers.push({ kill: () => srv.close() });
});
const boardSrv = http.createServer((q, r) => { const f = path.join(BOARDS, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(d); } }); }).listen(PORT.boards);
const pad = (n) => String(n).padStart(2, '0');
const TODAY = '2026-12-15';
const iso = (n) => { const d = new Date(TODAY + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const guests = Array.from({ length: 20 }, (_, i) => ({ id: 'g' + i, name: ['Rosa Lane', 'Marcus Bell', 'Priya Shah', 'Dev Okafor', 'Amara Reyes'][i % 5] + ' ' + (i + 1), ...(i % 10 < 7 ? { email: 'g' + i + '@example.com' } : i % 10 < 9 ? { phone: '(703) 555-01' + pad(i) } : {}) }));
const EV = { id: 'ir1-comp', name: 'Rosa and Dev’s Wedding', type: 'Wedding', createdAt: '2026-11-20', rsvpCode: 'comp-code-000000000001', date: iso(60), startTime: '16:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct', venueCity: 'Springfield', venueState: 'VA', hostName: 'Dana Reyes', hostContact: '(703) 555-0142', rsvpDeadline: iso(10), guestMode: 'list', guestEstimate: 20, guests, vendors: [], budget: [], timeline: [] };
const shot = async (browser, port, vp, file) => {
  const ctx = await browser.newContext({ viewport: vp, baseURL: base(port), hasTouch: vp.width < 600, isMobile: vp.width < 600 });
  await ctx.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date(TODAY + 'T10:00:00'));
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', 'dark'); }, EV);
  await page.goto('?elegant=1&neu=1&theme=dark&noanalytics=1&open=invite'); await page.waitForSelector('[data-guests-kit="invite"]', { timeout: 20000 }); await page.waitForTimeout(2200);
  await page.screenshot({ path: file }); await ctx.close();
};
const boardShot = async (browser, vp, file) => {
  const p = await browser.newPage({ viewport: vp });
  await p.goto(`http://127.0.0.1:${PORT.boards}/GI4.dc.html`).catch(() => {}); await p.waitForTimeout(2500);
  await p.screenshot({ path: file }); await p.close();
};
const comp = async (browser, files, labels, out) => {
  const imgs = files.map((f) => fs.readFileSync(f).toString('base64'));
  const p = await browser.newPage({ viewport: { width: 1000, height: 600 } });
  await p.setContent(`<body style="margin:0;background:#444;font:600 20px Inter,sans-serif;color:#fff"><div style="display:flex;gap:16px;padding:12px;align-items:flex-start">${imgs.map((b, i) => `<div style="flex:1;min-width:0"><div style="padding:6px 0">${labels[i]}</div><img style="width:100%;display:block" src="data:image/png;base64,${b}"></div>`).join('')}</div></body>`);
  await p.waitForTimeout(400); await p.screenshot({ path: out, fullPage: true }); await p.close();
};
await preview(AFTER, PORT.after); await preview(BEFORE, PORT.before);
const browser = await chromium.launch();
for (const [k, vp] of [['1440', { width: 1440, height: 900 }], ['390', { width: 390, height: 844 }]]) {
  const f = (n) => path.join(OUT, `tmp-${k}-${n}.png`);
  await boardShot(browser, vp, f('board')); await shot(browser, PORT.before, vp, f('before')); await shot(browser, PORT.after, vp, f('after'));
  await comp(browser, [f('board'), f('before'), f('after')], ['BOARD (GI4, Next step: Send your invite; no board draws the line on Your invite)', 'BUILT before', 'BUILT after'], path.join(OUT, `composite-send-route-${k}.png`));
  for (const n of ['board', 'before', 'after']) fs.rmSync(f(n), { force: true });
}
await browser.close(); boardSrv.close(); servers.forEach((s) => s.kill());
