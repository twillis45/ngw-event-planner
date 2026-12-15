// Independent re-score drive (12/15/2026): dragging a name to a table on ALL surfaces, with real input (mouse; CDP touch events).
// Surfaces: the Seats page tray -> plate, the Seats page floor puck (1100+), the "Who sits where" sheet List rows and Floor plan pucks,
// over-seating ("Over by N", "3 seated where 2 fit"), tap-then-table, reload, and the Guests part reading the same stored state.
//   node scripts/rescore-hero-drive.mjs <repoRoot> <port>      (repoRoot/hostv2/dist built; scoring only; made-up plans)
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import path from 'node:path';
const [ROOT, PORT] = process.argv.slice(2);
const { chromium } = createRequire(path.join(ROOT, 'hostv2/package.json'))('playwright');
const { openSectionByName } = await import(path.join(ROOT, 'hostv2/e2e/fixtures.mjs'));
const base = `http://127.0.0.1:${PORT}/ngw-event-planner/hostv2/`;
const srv = spawn('npx', ['vite', 'preview', '--port', PORT, '--strictPort', '--host', '127.0.0.1'], { cwd: path.join(ROOT, 'hostv2'), env: { ...process.env, E2E_BASE: '1' }, stdio: 'ignore' });
for (let i = 0; i < 100; i++) { try { if ((await fetch(base)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 400)); }
const NAMES = ['Jordan Lee', 'Rae Reed', 'Rob Reed', 'Tia Moss', 'Ben Cole', 'Lena Park', 'Gus Hall', 'Ana Ruiz'];
const mk = (over = {}, gOver = {}) => ({ id: 'sd', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: '2027-02-10', tables: 3, guestMode: 'list', budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707',
  foodChoices: { service_style: 'Sit-down — everyone at the table' }, guests: NAMES.map((n, i) => ({ id: 'g' + i, name: n, rsvp: 'Yes', email: 'g' + i + '@example.com', table: null, ...(gOver['g' + i] || {}) })), ...over });
const FULL = () => mk({ seatsPerTable: 2 }, { g0: { table: 1 }, g1: { table: 1 } });
const RUNS = [['1440x900 mouse', 1440, 900, 'mouse'], ['1180x820 mouse', 1180, 820, 'mouse'], ['1180x820 touch', 1180, 820, 'touch'], ['820x1180 touch', 820, 1180, 'touch'], ['390x844 touch', 390, 844, 'touch']];
const b = await chromium.launch(); const out = [];
const open = async (ev, w, h, touch, theme) => {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: w < 500, baseURL: base });
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(String(e.message)));
  await page.addInitScript(([e, th]) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th); }, [ev, theme]);
  await page.goto('?elegant=1&parts=new&shell=new&neu=1&theme=' + theme + '&noanalytics=1'); await page.waitForTimeout(2000);
  await openSectionByName(page, 'Who sits where'); await page.waitForTimeout(1500); return { ctx, page, errors };
};
const stored = (page) => page.evaluate(() => Object.fromEntries(JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].guests.map((x) => [x.id, x.table ?? null])));
const text = (page) => page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
const centre = async (loc) => { await loc.scrollIntoViewIfNeeded(); const r = await loc.boundingBox(); return r && [r.x + r.width / 2, r.y + r.height / 2]; };
// Both ends are scrolled to and measured TOGETHER (a stale source point grabbed the wrong name in the first run). If both are not on screen at once the
// drag is not attempted and `bothOnScreen:false` is recorded: a finger or a mouse cannot reach an off-screen table and the sheet has no edge auto-scroll.
let lastBoth = true;
async function drag(page, ctx, input, from, to) {
  await to.scrollIntoViewIfNeeded(); await from.scrollIntoViewIfNeeded();
  const a = await from.boundingBox(), t = await to.boundingBox(); const vh = page.viewportSize().height;
  const on = (r) => r && r.y >= 0 && r.y + r.height <= vh; lastBoth = !!(on(a) && on(t));
  if (!lastBoth) { await to.scrollIntoViewIfNeeded(); const a2 = await from.boundingBox(); const t2 = await to.boundingBox(); if (!(on(a2) && on(t2))) return false; }
  const A = await from.boundingBox(), B = await to.boundingBox();
  const p = [A.x + A.width / 2, A.y + A.height / 2], q = [B.x + B.width / 2, B.y + B.height / 2];
  const at = (k) => [p[0] + (q[0] - p[0]) * k / 8, p[1] + (q[1] - p[1]) * k / 8];
  if (input === 'mouse') { await page.mouse.move(...p); await page.mouse.down(); for (let k = 1; k <= 8; k++) { await page.mouse.move(...at(k)); await page.waitForTimeout(16); } await page.mouse.up(); }
  else { const c = await ctx.newCDPSession(page); const s = (t, x, y) => c.send('Input.dispatchTouchEvent', { type: t, touchPoints: t === 'touchEnd' ? [] : [{ x, y, id: 1 }] }); await s('touchStart', ...p); for (let k = 1; k <= 8; k++) { await s('touchMove', ...at(k)); await page.waitForTimeout(16); } await s('touchEnd', ...q); await c.detach(); }
  await page.waitForTimeout(450); return true;
}
const tok = (page, id) => page.locator('[data-seat-tray] [data-tok="' + id + '"]');
const plate = (page, n) => page.locator('[data-seat-table="' + n + '"] .neu-s-plate');
const openSheet = async (page) => { const m = page.locator('[data-seat-more]').first(); await m.scrollIntoViewIfNeeded(); await m.click(); await page.waitForTimeout(900);
  return page.getByRole('dialog').filter({ has: page.getByRole('heading', { name: 'Who sits where' }) }).last(); };
const rec = (r) => { out.push(r); console.log(JSON.stringify(r)); };
const guard = async (r, fn) => { try { await fn(); } catch (e) { r.err = String(e.message).slice(0, 140); } };
for (const theme of ['dark', 'light']) for (const [name, w, h, input] of RUNS) {
  if (theme === 'light' && !['1440x900 mouse', '390x844 touch'].includes(name)) continue;
  const touch = input === 'touch';
  // A. Seats page, tray -> plate, reload, the Guests part reads the same
  { const r = { surface: 'seats-page tray->plate', run: name, theme }; const { ctx, page, errors } = await open(mk(), w, h, touch, theme);
    await guard(r, async () => { await drag(page, ctx, input, tok(page, 'g0'), plate(page, 2)); const s = await stored(page); r.lands = s.g0 === 2; r.unseated = Object.values(s).filter((t) => t == null).length;
      r.pageSays = ((await text(page)).match(/\b\d+ of 8\b/) || [''])[0];
      await page.reload(); await page.waitForTimeout(1800); r.persists = (await stored(page)).g0 === 2;
      for (const nm of ['Guests', 'Who is coming', "Who's coming"]) { try { await openSectionByName(page, nm); await page.waitForTimeout(900); r.guestsPart = nm; r.guestsSays = ((await text(page)).match(/[^.]{0,60}(seated|need a seat|seat)[^.]{0,40}/i) || [''])[0].slice(0, 100); break; } catch {} }
      r.errors = errors.length; });
    await ctx.close(); rec(r); }
  // B. Seats page, floor puck (1100+)
  if (w >= 1100) { const r = { surface: 'seats-page tray->floor puck', run: name, theme }; const { ctx, page } = await open(mk(), w, h, touch, theme);
    await guard(r, async () => { await drag(page, ctx, input, tok(page, 'g1'), page.locator('[data-bx-puck="3"]')); r.lands = (await stored(page)).g1 === 3; }); await ctx.close(); rec(r); }
  // C. Sheet List rows, then Floor plan pucks
  { const r = { surface: 'sheet list', run: name, theme }; const { ctx, page, errors } = await open(mk(), w, h, touch, theme);
    await guard(r, async () => { const sheet = await openSheet(page); await drag(page, ctx, input, sheet.locator('.seat-tray .frow').filter({ hasText: 'Jordan Lee' }), sheet.locator('button.frow[data-seat-drop="2"]'));
      r.bothOnScreen = lastBoth; r.lands = (await stored(page)).g0 === 2; r.rowSays = (await sheet.locator('button.frow[data-seat-drop="2"]').innerText()).replace(/\s+/g, ' ').slice(0, 60);
      await page.reload(); await page.waitForTimeout(1800); r.persists = (await stored(page)).g0 === 2; r.errors = errors.length; }); await ctx.close(); rec(r); }
  { const r = { surface: 'sheet floor plan', run: name, theme }; const { ctx, page } = await open(mk(), w, h, touch, theme);
    await guard(r, async () => { const sheet = await openSheet(page); await sheet.getByRole('button', { name: 'Floor plan', exact: true }).click(); await page.waitForTimeout(500);
      await drag(page, ctx, input, sheet.locator('.seat-tray .frow').filter({ hasText: 'Tia Moss' }), sheet.locator('.tpuck[data-tnum="3"]')); r.bothOnScreen = lastBoth; r.lands = (await stored(page)).g3 === 3; }); await ctx.close(); rec(r); }
  // D. Over-seating: 2 seats a table, 2 already at table 1, a third dragged on. Seats page then the sheet.
  { const r = { surface: 'over-seat seats-page', run: name, theme }; const { ctx, page } = await open(FULL(), w, h, touch, theme);
    await guard(r, async () => { await drag(page, ctx, input, tok(page, 'g2'), plate(page, 1)); r.lands = (await stored(page)).g2 === 1; r.plateOver = await page.locator('[data-seat-table="1"].is-over').count();
      let t = await text(page); r.overTextPage = (t.match(/Over by \d+|\d+ seated where \d+ fit/) || [''])[0];
      if (w >= 1100) { await page.locator('[data-bx-view="list"]').click(); await page.waitForTimeout(500); t = await text(page); r.overTextList = (t.match(/Over by \d+/) || [''])[0]; }
      r.refusal = /is full|no room|can.t seat/i.test(t); }); await ctx.close(); rec(r); }
  { const r = { surface: 'over-seat sheet', run: name, theme }; const { ctx, page } = await open(FULL(), w, h, touch, theme);
    await guard(r, async () => { const sheet = await openSheet(page); await drag(page, ctx, input, sheet.locator('.seat-tray .frow').filter({ hasText: 'Rob Reed' }), sheet.locator('button.frow[data-seat-drop="1"]'));
      r.bothOnScreen = lastBoth; r.lands = (await stored(page)).g2 === 1; const t = (await sheet.innerText()).replace(/\s+/g, ' '); r.sheetOver = (t.match(/\d+ seated where \d+ fit|Over by \d+/) || [''])[0]; r.refusal = /is full|no room/i.test(await text(page)); }); await ctx.close(); rec(r); }
  // E. Tap a name, then a table (Seats page; the sheet's rows)
  if (theme === 'dark') { const r = { surface: 'tap-then-table', run: name, theme }; const { ctx, page } = await open(mk(), w, h, touch, theme);
    await guard(r, async () => { const t = tok(page, 'g1'); await t.scrollIntoViewIfNeeded(); await t.click(); await plate(page, 2).click(); await page.waitForTimeout(400); r.pageLands = (await stored(page)).g1 === 2;
      const sheet = await openSheet(page); await sheet.locator('.seat-tray .frow').filter({ hasText: 'Lena Park' }).click(); await sheet.locator('button.frow[data-seat-drop="3"]').click(); await page.waitForTimeout(400); r.sheetLands = (await stored(page)).g5 === 3; }); await ctx.close(); rec(r); }
}
await b.close(); srv.kill();
