// RE-SCORE harness (12/15/2026, AFTER only: BOARD | BUILT composites + measures). Adapted from score-hero-seats.mjs.
// Independent score harness (12/15/2026): BOARD | BUILT and BEFORE | AFTER composites, measures, and the seat drag, for the hero, seat door, nudge,
// late calm, Space/seats plates and the seat drag. Scoring only; it changes no product code.
//   node scripts/score-hero-seats.mjs <afterRepoRoot> <beforeRepoRoot> <boardsDir> <outDir>
// afterRepoRoot/beforeRepoRoot: a worktree with hostv2/dist built by `AUTH_BYPASS=false npm run e2e:build`. boardsDir: the canvas's project/ files
// (Xs2NMYKQ9LpKQv4iwF2nUv) saved with read_file, plus support.js. Boards draw dark only; there is no light board. Made-up plans only.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const [AFTER, BOARDS, OUT] = process.argv.slice(2); 
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
const require = createRequire(path.join(AFTER, 'hostv2/package.json'));
const { chromium } = require('playwright');
const { openSectionByName, openPartMore } = await import(path.join(AFTER, 'hostv2/e2e/fixtures.mjs'));
const { openSpaceSheet } = await import(path.join(AFTER, 'hostv2/e2e/spaceSheetFixture.mjs'));
const SHA = (process.env.SHA || 'AFTER');
const PORT = { after: 5841, boards: 5843 };
const base = (p) => `http://127.0.0.1:${p}/ngw-event-planner/hostv2/`;
fs.mkdirSync(OUT, { recursive: true });

const servers = [];
const preview = (root, port) => new Promise((res, rej) => {
  const c = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: path.join(root, 'hostv2'), env: { ...process.env, E2E_BASE: '1' }, stdio: 'ignore' });
  servers.push(c); const t0 = Date.now();
  const tick = () => fetch(base(port)).then((r) => (r.ok ? res() : setTimeout(tick, 400))).catch(() => (Date.now() - t0 > 60000 ? rej(new Error('preview')) : setTimeout(tick, 400)));
  tick();
});
const boardSrv = http.createServer((q, r) => { const f = path.join(BOARDS, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(d); } }); }).listen(PORT.boards, '127.0.0.1');

const pad = (n) => String(n).padStart(2, '0');
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const TODAY = '2026-12-14';
const guests = (n, rsvp, extra = {}) => Array.from({ length: n }, (_, i) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp, email: 'g' + i + '@example.com', ...extra }));
const vend = (id, category, status, extra = {}) => ({ id, name: 'Test ' + category, category, status, email: id + '@example.com', coiStatus: 'n/a', ...extra });
const quiet = (over = {}) => ({ id: 'sc', name: 'Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: addDays(TODAY, 60), startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueConfirmed: true, guestMode: 'list', guestEstimate: 8, guestCountSource: 'host',
  guests: guests(8, 'Yes', { table: 1 }), vendors: [], budget: [], timeline: [], totalBudget: 1200, dietaryNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast',
  foodChoices: { fire_type: 'Charcoal grill', grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' }, ...over });
const NM = ['Tia', 'Jon', 'Ada', 'Dee', 'Ray', 'Bo', 'Sam', 'Kim', 'Marcus', 'Tasha', 'Lena', 'Neal'];
// the boards' own cast: 12 guests, 7 seated on 2 tables, 5 still need a seat
const SEATS = () => quiet({ id: 'sc-seats', type: 'Cookout', tables: 2, guestMode: 'list', guestEstimate: 12, guests: NM.map((n, i) => ({ id: 'g' + i, name: n, rsvp: 'Yes', email: 'g' + i + '@example.com', table: i < 4 ? 1 : i < 7 ? 2 : null })) });
const SPACEPLAN = () => ({ id: 'e2e-space', name: 'Saturday Brunch', type: 'Brunch', date: '2026-12-26', startTime: '11:00 AM', recordKind: 'host_event', venue: '271 Whitaker Road, Pasadena, MD 21122', venueAddress: '271 Whitaker Road, Pasadena, MD 21122', venueKind: 'home', venueConfirmed: true, venueCity: 'Pasadena', venueState: 'MD', guestMode: 'count', guestEstimate: 25, guestCountSource: 'host', budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20' });
const NEAR_FULL = () => quiet({ id: 'sc-over', type: 'Cookout', tables: 2, guestMode: 'list', guestEstimate: 10, guests: Array.from({ length: 10 }, (_, i) => ({ id: 'g' + i, name: NM[i], rsvp: 'Yes', email: 'g' + i + '@example.com', table: i < 8 ? 1 : null })) });
const TURKEY = JSON.parse(fs.readFileSync(path.join(AFTER, 'hostv2/e2e/heroHeadlineFitsItsCard.spec.mjs'), 'utf8').match(/const LABEL = '(.*?)';/)[1] ? '{}' : '{}');
const SCENES = {
  pay: () => quiet({ vendors: [vend('v1', 'Caterer', 'Booked', { cost: 2000, payDueDate: addDays(TODAY, -3), balancePaid: false })], date: addDays(TODAY, 20) }),
  seatask: () => quiet({ guests: [1, 2, 3].map((n) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp: 'Yes', email: 'g' + n + '@example.com' })).concat([4, 5, 6, 7, 8].map((n) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp: 'Maybe', email: 'g' + n + '@example.com' }))) }),
  nudge: () => quiet({ guests: guests(8, 'Pending', { invitedAt: '2026-12-01T10:00:00Z' }), rsvpDeadline: addDays(TODAY, -2), date: addDays(TODAY, 20) }),
  late: () => quiet({ date: addDays(TODAY, 10), guests: guests(8, 'Yes', { table: 1 }), vendors: [vend('v1', 'Venue', 'Booked', { arrivalTime: '15:00' }), vend('v2', 'DJ', 'Booked', { arrivalTime: '13:00' })] }),
  calm: () => quiet({ date: addDays(TODAY, 3) }),
  budget: () => quiet({ totalBudget: '', date: addDays(TODAY, 20) }),
  calm60: () => quiet({ date: addDays(TODAY, 60) }),
  calm20: () => quiet({ date: addDays(TODAY, 20) }),
  late20: () => quiet({ date: addDays(TODAY, 20), vendors: [vend('v1', 'Venue', 'Booked', { arrivalTime: '15:00' }), vend('v2', 'DJ', 'Booked', { arrivalTime: '13:00' })] }),
};
const VPS = { '1440x900': [1440, 900, false], '1180x820': [1180, 820, true], '820x1180': [820, 1180, true], '390x844': [390, 844, true] };

async function boot(browser, root, ev, vpk, theme, { seats = false, section = '', calmEntry = false } = {}) {
  const [w, h, touch] = VPS[vpk]; const port = PORT.after;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: w < 500, baseURL: base(port) });
  await ctx.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(String(e.message || e)));
  await page.clock.setFixedTime(new Date(TODAY + 'T10:00:00'));
  await page.addInitScript(([e, th, ce]) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); if (!ce) sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th); }, [ev, theme, calmEntry]);
  await page.goto('?elegant=1&parts=new&shell=new&neu=1&theme=' + theme + '&noanalytics=1');
  await page.waitForSelector('#root *', { timeout: 20000 }); await page.waitForTimeout(1800);
  if (section === 'SPACE') { await openSpaceSheet(page); await page.waitForTimeout(500); }
  else if (section === 'SPACEPART') { await openSectionByName(page, 'Space, seats'); await page.waitForTimeout(1000); }
  else if (section) { await openSectionByName(page, section); await page.waitForTimeout(1000); }
  return { ctx, page, errors };
}
const probe = (page) => page.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && c.display !== 'none' && !e.closest('[inert]') && r.bottom > 0 && r.top < innerHeight; };
  const T = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : '');
  const rgb = (s) => (String(s).match(/[\d.]+/g) || []).slice(0, 4).map(Number);
  const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
  const bg = (n) => { let p = n; while (p) { const c = rgb(getComputedStyle(p).backgroundColor); if (c.length >= 3 && (c.length < 4 || c[3] > 0.5)) return c; p = p.parentElement; } return [0, 0, 0]; };
  const contrast = (e) => (e ? ratio(rgb(getComputedStyle(e).color), bg(e)) : null);
  const hero = document.querySelector('.board[data-shell-view="next"] > .hero') || document.querySelector('.hero');
  const ask = document.querySelector('h2.ask');
  const cta = [...document.querySelectorAll('.cta')].filter(vis);
  const small = [...document.querySelectorAll('button, a[href], [role="button"], input, select')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return { who: (e.getAttribute('aria-label') || e.innerText || e.tagName).replace(/\s+/g, ' ').trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) }; }).filter((k) => k.h < 44 || k.w < 44);
  const sc = document.querySelector('.app') || document.scrollingElement;
  const body = T(document.body);
  return { ask: T(ask), askPx: ask ? parseFloat(getComputedStyle(ask).fontSize) : null, askContrast: contrast(ask), ctaLabels: cta.map((c) => T(c).slice(0, 30)), ctaH: cta.map((c) => Math.round(c.getBoundingClientRect().height)), ctaContrast: cta.map(contrast),
    litKeys: cta.length, heroTop: hero ? Math.round(hero.getBoundingClientRect().top) : null, heroBottom: hero ? Math.round(hero.getBoundingClientRect().bottom) : null, vh: innerHeight, small,
    overflowX: Math.max(document.documentElement.scrollWidth - innerWidth, sc ? sc.scrollWidth - sc.clientWidth : 0), parts: (body.match(/(?:Plan parts\s*)?(\d+) of (\d+)/g) || []).slice(0, 4), late: [...body.matchAll(/(\d+) late/g)].map((m) => +m[1]).slice(0, 5),
    says: { quiet: /All quiet|Quiet until/.test(body), wait: /Everything else can wait/.test(body), seat: (body.match(/[^.]*needs? (a )?seats?[^.]*/i) || [''])[0].slice(0, 80), nudge: /Open the nudge/.test(body) }, heroText: T(hero).slice(0, 220),
    wide: [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5 && e.getBoundingClientRect().width > 0).slice(0, 5).map((e) => (e.className && e.className.toString ? e.className.toString() : e.tagName).slice(0, 40) + ' R=' + Math.round(e.getBoundingClientRect().right)),
    ofs: [...document.querySelectorAll('*')].filter((e) => e.scrollWidth - e.clientWidth > 1 && e.clientWidth > 300 && /auto|scroll|hidden/.test(getComputedStyle(e).overflowX)).slice(0, 5).map((e) => e.className.toString().slice(0, 36) + ' d=' + (e.scrollWidth - e.clientWidth)),
    partsAt: (() => { const o = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const m = n.textContent.match(/\b(\d+) of (\d+)\b/); if (m) { const el = n.parentElement; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); o.push(m[0] + ' vis=' + (r.width > 0 && cs.visibility !== 'hidden' && cs.display !== 'none') + ' in=' + (el.closest('[class]') ? el.closest('[class]').className.toString().slice(0, 28) : '')); } } return o.slice(0, 8); })() };
});

async function boardShot(browser, id, vpk, file) {
  const [w, h] = VPS[vpk]; const p = await browser.newPage({ viewport: { width: w, height: h } });
  await p.goto(`http://127.0.0.1:${PORT.boards}/${id}.dc.html`); await p.waitForTimeout(1300); await p.screenshot({ path: file }); await p.close();
}
const comp = async (browser, a, b, la, lb, file) => {
  const A = fs.readFileSync(a).toString('base64'), B = fs.readFileSync(b).toString('base64');
  const p = await browser.newPage({ viewport: { width: 1000, height: 600 } });
  await p.setContent(`<body style="margin:0;background:#444;font:600 20px Inter,sans-serif;color:#fff"><div style="display:flex;gap:16px;padding:12px;align-items:flex-start"><div><div style="padding:4px 0">${la}</div><img src="data:image/png;base64,${A}" style="display:block"></div><div><div style="padding:4px 0">${lb}</div><img src="data:image/png;base64,${B}" style="display:block"></div></div></body>`);
  await p.waitForTimeout(300); await p.screenshot({ path: file, fullPage: true }); await p.close();
};

const resF = path.join(OUT, 'measures.json'); const results = fs.existsSync(resF) ? JSON.parse(fs.readFileSync(resF, 'utf8')) : {};
await preview(AFTER, PORT.after);
const browser = await chromium.launch();
const shot = async (root, key, ev, vpk, theme, opts) => {
  const { ctx, page, errors } = await boot(browser, root, ev, vpk, theme, opts);
  const f = path.join(OUT, '_' + key + '.png'); await page.screenshot({ path: f }); const m = await probe(page); m.errors = errors; await ctx.close(); return { f, m };
};
// [scene key, seed, section, board id (or null), viewports, opts]
const PLAN = [
  ['pay', 'pay', '', 'iPad', ['1180x820']], ['pay', 'pay', '', 'Main', ['390x844']], ['pay', 'pay', '', null, ['1440x900', '820x1180']],
  ['calm60', 'calm60', '', 'QE-D', ['1440x900'], { calmEntry: false }], ['calm60', 'calm60', '', null, ['390x844', '1180x820']],
  ['calm20', 'calm20', '', null, ['1440x900', '390x844']], ['calm60entry', 'calm60', '', null, ['1440x900', '390x844'], { calmEntry: true }],
  ['seatask', 'seatask', '', null, ['1440x900', '1180x820', '820x1180', '390x844']], ['nudge', 'nudge', '', null, ['1440x900', '1180x820', '820x1180', '390x844']],
  ['late', 'late', '', null, ['1440x900', '1180x820', '390x844']], ['late20', 'late20', '', null, ['1440x900', '390x844']], ['budget', 'budget', '', null, ['1440x900', '390x844']],
  ['seats', 'SEATS', 'Who sits where', 'BX-seats-D', ['1440x900']], ['seats', 'SEATS', 'Who sits where', 'BX-seats-IL', ['1180x820']], ['seats', 'SEATS', 'Who sits where', 'SE1', ['390x844']], ['seats', 'SEATS', 'Who sits where', null, ['820x1180']],
  ['spacepart', 'SPACE', 'SPACEPART', 'BX-space-D', ['1440x900']], ['spacepart', 'SPACE', 'SPACEPART', 'BX-space-IL', ['1180x820']], ['spacepart', 'SPACE', 'SPACEPART', 'SS1', ['390x844']],
  ['space', 'SPACE', 'SPACE', 'BX-space-D', ['1440x900']], ['space', 'SPACE', 'SPACE', 'BX-space-IL', ['1180x820']], ['space', 'SPACE', 'SPACE', 'SS1', ['390x844']], ['space', 'SPACE', 'SPACE', null, ['820x1180']],
];
for (const [scene, seed, section, board, vps, opts = {}] of PLAN.filter((x) => !ONLY.length || ONLY.includes(x[0]))) for (const vpk of vps) {
  const ev = seed === 'SEATS' ? SEATS() : seed === 'SPACE' ? SPACEPLAN() : SCENES[seed]();
  for (const theme of ['dark', 'light']) {
    const k = `${scene}-${theme}-${vpk}`;
    const a = await shot(AFTER, 'after-' + k, ev, vpk, theme, { section, ...opts });
    results[k] = { after: a.m };
    fs.copyFileSync(a.f, path.join(OUT, `built-${k}.png`));
    if (board && theme === 'dark') { const bf = path.join(OUT, '_board-' + board + '-' + vpk + '.png'); await boardShot(browser, board, vpk, bf); await comp(browser, bf, a.f, `BOARD ${board} (canvas, dark)`, `BUILT (neu-preview ${SHA})`, path.join(OUT, `sidebyside-board-${board}${scene === 'spacepart' ? '-partpage' : ''}${scene === 'calm60entry' ? '-entry' : ''}-${theme}-${vpk}.png`)); }
    console.log('done', k);
  }
}
fs.writeFileSync(resF, JSON.stringify(results, null, 1));
await browser.close(); servers.forEach((s) => s.kill()); boardSrv.close();
