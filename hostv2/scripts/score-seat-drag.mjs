// Independent seat-drag drive (12/15/2026): a name onto a table by mouse and by touch (CDP touch events), tap-then-table, over-seating, no refusal.
//   node scripts/score-seat-drag.mjs <repoRoot> <port> <label>   (repoRoot/hostv2/dist built; scoring only)
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import path from 'node:path';
const [ROOT, PORT, LABEL] = process.argv.slice(2);
const { chromium } = createRequire(path.join(ROOT, 'hostv2/package.json'))('playwright');
const { openSectionByName } = await import(path.join(ROOT, 'hostv2/e2e/fixtures.mjs'));
const base = `http://127.0.0.1:${PORT}/ngw-event-planner/hostv2/`;
const srv = spawn('npx', ['vite', 'preview', '--port', PORT, '--strictPort', '--host', '127.0.0.1'], { cwd: path.join(ROOT, 'hostv2'), env: { ...process.env, E2E_BASE: '1' }, stdio: 'ignore' });
for (let i = 0; i < 100; i++) { try { if ((await fetch(base)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 400)); }
const NM = ['Tia', 'Jon', 'Ada', 'Dee', 'Ray', 'Bo', 'Sam', 'Kim', 'Marcus', 'Tasha'];
const mk = (seated8) => ({ id: 'sd', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: '2027-02-10', tables: 3, guestMode: 'list', budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707', foodChoices: { service_style: 'Sit-down — everyone at the table' },
  guests: NM.map((n, i) => ({ id: 'g' + i, name: n, rsvp: 'Yes', email: 'g' + i + '@example.com', table: seated8 && i < 8 ? 1 : null })) });
const RUNS = [['1440x900 mouse', 1440, 900, 'mouse'], ['1180x820 mouse', 1180, 820, 'mouse'], ['1180x820 touch', 1180, 820, 'touch'], ['820x1180 touch', 820, 1180, 'touch'], ['390x844 touch', 390, 844, 'touch']];
const b = await chromium.launch(); const out = [];
const open = async (ev, w, h, touch, theme) => {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: w < 500, baseURL: base });
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(String(e.message)));
  await page.addInitScript(([e, th]) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th); }, [ev, theme]);
  await page.goto('?elegant=1&parts=new&shell=new&neu=1&theme=' + theme + '&noanalytics=1'); await page.waitForTimeout(2000);
  await openSectionByName(page, 'Who sits where');
  await page.waitForTimeout(1500); return { ctx, page, errors };
};
const stored = (page) => page.evaluate(() => Object.fromEntries(JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].guests.map((x) => [x.name, x.table ?? null])));
const text = (page) => page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
const centre = async (loc) => { await loc.scrollIntoViewIfNeeded(); const r = await loc.boundingBox(); return r && [r.x + r.width / 2, r.y + r.height / 2]; };
async function drag(page, ctx, input, p, q) {
  const at = (k) => [p[0] + (q[0] - p[0]) * k / 8, p[1] + (q[1] - p[1]) * k / 8];
  if (input === 'mouse') { await page.mouse.move(...p); await page.mouse.down(); for (let k = 1; k <= 8; k++) { await page.mouse.move(...at(k)); await page.waitForTimeout(16); } await page.mouse.up(); }
  else { const c = await ctx.newCDPSession(page); const s = (t, x, y) => c.send('Input.dispatchTouchEvent', { type: t, touchPoints: t === 'touchEnd' ? [] : [{ x, y, id: 1 }] }); await s('touchStart', ...p); for (let k = 1; k <= 8; k++) { await s('touchMove', ...at(k)); await page.waitForTimeout(16); } await s('touchEnd', ...q); await c.detach(); }
  await page.waitForTimeout(400);
}
for (const theme of ['dark', 'light']) for (const [name, w, h, input] of RUNS) {
  const r = { label: LABEL, run: name, theme };
  const { ctx, page, errors } = await open(mk(false), w, h, input === 'touch', theme);
  try {
    const tok = page.locator('[data-seat-tray] [data-tok="g0"]'), plate = page.locator('[data-seat-table="2"] .neu-s-plate');
    r.hasToken = await tok.count(); r.hasPlate = await plate.count();
    if (r.hasToken && r.hasPlate) {
      const p = await centre(tok), q = await centre(plate); await drag(page, ctx, input, p, q);
      const s = await stored(page); r.dragLands = s.Tia === 2; r.storedTia = s.Tia; r.unseated = Object.values(s).filter((t) => t == null).length;
      r.seatsText = ((await text(page)).match(/\b\d+ of 10\b/) || [''])[0];
      await page.reload(); await page.waitForTimeout(1800); r.persistsReload = (await stored(page)).Tia === 2;
    }
    r.errors = errors.length;
  } catch (e) { r.err = String(e.message).slice(0, 120); }
  await ctx.close(); out.push(r); console.log(JSON.stringify(r));
}
// over-seating (table 1 holds 8 of 8, a ninth is dragged on) and tap-then-table, dark 1440 mouse and 390 touch
for (const [name, w, h, input] of [RUNS[0], RUNS[4]]) {
  const { ctx, page } = await open(mk(true), w, h, input === 'touch', 'dark'); const r = { label: LABEL, run: name, kind: 'over-seat' };
  try {
    const p = await centre(page.locator('[data-seat-tray] [data-tok="g8"]')), q = await centre(page.locator('[data-seat-table="1"] .neu-s-plate'));
    await drag(page, ctx, input, p, q); const s = await stored(page); r.landed = s.Marcus === 1; const t = await text(page);
    r.overText = (t.match(/Over by \d+|\d+ seated where \d+ fit/) || [''])[0]; r.refusal = /is full|full table|can.t seat|no room/i.test(t);
    // tap then table (a second ninth name)
    await page.locator('[data-seat-tray] [data-tok="g9"]').click(); await page.locator('[data-seat-table="2"] .neu-s-plate').click(); await page.waitForTimeout(400);
    r.tapThenTable = (await stored(page)).Tasha === 2;
  } catch (e) { r.err = String(e.message).slice(0, 120); }
  await ctx.close(); out.push(r); console.log(JSON.stringify(r));
}
await b.close(); srv.kill();
