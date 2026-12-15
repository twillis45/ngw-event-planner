// Hero r4 composites (12/15/2026): BOARD | BUILT before | BUILT after, same viewport and theme (1440x900, dark), labeled.
//   node scripts/hero-r4-composites.mjs <afterRoot> <beforeRoot> <boardsDir> <outDir>
// afterRoot/beforeRoot: worktrees with hostv2/dist built by `AUTH_BYPASS=false npm run e2e:build`. Local build only; made-up plans.
// Scenes: item 1 = the vendor-conflict ask (board NV1-D, the parts bar over the card) and the late rows 10 days out (no board: NV1-D shows the bar);
//         item 4 = Who sits where with 7 of 12 seated (board BX-seats-D).
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const [AFTER, BEFORE, BOARDS, OUT] = process.argv.slice(2);
const require = createRequire(path.join(AFTER, 'hostv2/package.json'));
const { chromium } = require('playwright');
const { openSectionByName } = await import(path.join(AFTER, 'hostv2/e2e/fixtures.mjs'));
const PORT = { after: 5851, before: 5852, boards: 5853 };
const base = (p) => `http://127.0.0.1:${p}/ngw-event-planner/hostv2/`;
fs.mkdirSync(OUT, { recursive: true });
const servers = [];
const preview = (root, port) => new Promise((res, rej) => {
  const c = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: path.join(root, 'hostv2'), env: { ...process.env, E2E_BASE: '1' }, stdio: 'ignore' });
  servers.push(c); const t0 = Date.now();
  const tick = () => fetch(base(port)).then((r) => (r.ok ? res() : setTimeout(tick, 400))).catch(() => (Date.now() - t0 > 60000 ? rej(new Error('preview')) : setTimeout(tick, 400)));
  tick();
});
http.createServer((q, r) => { const f = path.join(BOARDS, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(d); } }); }).listen(PORT.boards, '127.0.0.1');
const pad = (n) => String(n).padStart(2, '0');
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const TODAY = '2026-12-14';
const vend = (id, category, status, extra = {}) => ({ id, name: 'Test ' + category, category, status, email: id + '@example.com', coiStatus: 'n/a', ...extra });
const NM = ['Tia', 'Jon', 'Ada', 'Dee', 'Ray', 'Bo', 'Sam', 'Kim', 'Marcus', 'Tasha', 'Lena', 'Neal'];
const quiet = (over = {}) => ({ id: 'r4-comp', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: addDays(TODAY, 60), startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueConfirmed: true, guestMode: 'list', guestEstimate: 8, guestCountSource: 'host',
  guests: NM.slice(0, 8).map((n, i) => ({ id: 'g' + i, name: n, rsvp: 'Yes', email: 'g' + i + '@example.com', table: 1 })), vendors: [], budget: [], timeline: [], totalBudget: 1200, dietaryNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast',
  foodChoices: { fire_type: 'Charcoal grill', grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' }, ...over });
const CLASH = [vend('v1', 'Venue', 'Booked', { arrivalTime: '15:00' }), vend('v2', 'DJ', 'Booked', { arrivalTime: '13:00' })];
const CLEAN = [vend('v1', 'Venue', 'Booked', { arrivalTime: '13:00' }), vend('v2', 'DJ', 'Booked', { arrivalTime: '15:00' })];
const SCENES = [
  { k: 'item1-conflict', ev: quiet({ vendors: CLASH }), lead: 20, board: 'NV1-D', section: '' },
  { k: 'item1-late10', ev: quiet({ vendors: CLEAN }), lead: 10, board: 'NV1-D', section: '' },
  { k: 'item4-seats', ev: quiet({ tables: 2, guestEstimate: 12, date: '2027-02-12', guests: NM.map((n, i) => ({ id: 'g' + i, name: n, rsvp: 'Yes', email: 'g' + i + '@example.com', table: i < 4 ? 1 : i < 7 ? 2 : null })) }), lead: null, board: 'BX-seats-D', section: 'Who sits where' },
];
const shot = async (browser, port, sc, file) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, baseURL: base(port) });
  await ctx.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  const page = await ctx.newPage(); const ev = { ...sc.ev }; if (sc.lead != null) ev.date = addDays(TODAY, sc.lead);
  await page.clock.setFixedTime(new Date(TODAY + 'T10:00:00'));
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', 'dark'); }, ev);
  await page.goto('?elegant=1&parts=new&shell=new&neu=1&theme=dark&noanalytics=1'); await page.waitForSelector('#root *', { timeout: 20000 }); await page.waitForTimeout(1800);
  if (sc.section) { await openSectionByName(page, sc.section); await page.waitForTimeout(1200); }
  await page.screenshot({ path: file }); await ctx.close();
};
const comp = async (browser, files, labels, out) => {
  const imgs = files.map((f) => fs.readFileSync(f).toString('base64'));
  const p = await browser.newPage({ viewport: { width: 1000, height: 600 } });
  await p.setContent(`<body style="margin:0;background:#444;font:600 20px Inter,sans-serif;color:#fff"><div style="display:flex;gap:16px;padding:12px;align-items:flex-start">${imgs.map((b, i) => `<div><div style="padding:4px 0">${labels[i]}</div><img src="data:image/png;base64,${b}" style="display:block;width:720px"></div>`).join('')}</div></body>`);
  await p.waitForTimeout(400); await p.screenshot({ path: out, fullPage: true }); await p.close();
};
await preview(AFTER, PORT.after); await preview(BEFORE, PORT.before);
const browser = await chromium.launch();
try {
  for (const sc of SCENES) {
    const f = (n) => path.join(OUT, '_' + sc.k + '-' + n + '.png');
    const bp = await browser.newPage({ viewport: { width: 1440, height: 900 } }); await bp.goto(`http://127.0.0.1:${PORT.boards}/${sc.board}.dc.html`); await bp.waitForTimeout(1500); await bp.screenshot({ path: f('board') }); await bp.close();
    await shot(browser, PORT.before, sc, f('before')); await shot(browser, PORT.after, sc, f('after'));
    await comp(browser, [f('board'), f('before'), f('after')], ['BOARD ' + sc.board + ' (dark, 1440)', 'BUILT before (ebc0ba4d5)', 'BUILT after (neu-hero-r4)'], path.join(OUT, sc.k + '-1440-dark.png'));
    for (const n of ['board', 'before', 'after']) fs.unlinkSync(f(n));
    console.log('composite', sc.k);
  }
} finally { await browser.close(); servers.forEach((s) => s.kill()); process.exit(0); }
