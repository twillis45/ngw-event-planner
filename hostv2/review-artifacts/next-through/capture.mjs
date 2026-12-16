// BOARD | BUILT before | BUILT after for the two next-through surfaces, at 1440 and 390 (owner side-by-side rule).
// usage (through the slot runner):  ../../scripts/pwslot.sh node review-artifacts/next-through/capture.mjs <beforeHostv2Dir> <afterHostv2Dir>
// It serves each dist with its own `vite preview` on a free port, seeds a made-up plan, opens the surface, shoots the sheet,
// and writes one labeled composite per surface and size beside this file. Nothing is sent; no account is touched.
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { writeFileSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { openSectionByName } from '../../e2e/fixtures.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const [BEFORE, AFTER] = process.argv.slice(2);

const freePort = () => new Promise((res) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
async function serve(dir) {
  const port = await freePort();
  const p = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: dir, env: { ...process.env, E2E_BASE: '1' }, stdio: 'ignore' });
  const base = `http://127.0.0.1:${port}/ngw-event-planner/hostv2/`;
  for (let i = 0; i < 60; i += 1) { try { if ((await fetch(base)).ok) return { p, base }; } catch { /* not up */ } await new Promise((r) => setTimeout(r, 500)); }
  throw new Error('preview did not start for ' + dir);
}
const iso = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const quiet = (n) => iso(n);
const PLANS = {
  shop: { id: 'nt-shop', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quiet(30), guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707' },
  cal: { id: 'nt-cal', name: 'Pie night at ours', type: 'Dinner Party', createdAt: new Date(Date.now() - 40 * 864e5).toISOString(), date: iso(30), guestMode: 'count', guestEstimate: 10, guestCountSource: 'host', guests: [], vendors: [], budget: [],
    timeline: [{ id: 'a', task: 'Borrow the chairs', leadDays: -28 }, { id: 'b', task: 'Buy the candles', leadDays: -28 }, { id: 'c', task: 'Iron the tablecloth', leadDays: -27 }, { id: 'd', task: 'Polish the silver', leadDays: -27 }] },
};
async function shoot(browser, base, which, [w, h]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, baseURL: base });
  const page = await ctx.newPage();
  const plan = PLANS[which];
  await page.addInitScript(([e, cal]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    if (cal) localStorage.setItem('ngw-calendar-view', 'today');
  }, [plan, which === 'cal']);
  await page.goto(which === 'shop' ? '?elegant=1&parts=new&shell=new&neu=1' : '?elegant=1&neu=1');
  await page.waitForTimeout(1500);
  const openSection = (re) => openSectionByName(page, re, { settle: 700 });
  if (which === 'shop') {
    await openSection(/The spread|Food/);
    await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
    const sheet = page.locator('.sheet[role="dialog"]').last();
    const g = sheet.locator('.fgroup button[aria-expanded]').first();
    if ((await g.getAttribute('aria-expanded')) === 'false') await g.click();
    await sheet.locator('button[aria-label^="Open "]').nth(1).click();
    await page.locator('[data-shop-item-sheet]').waitFor();
  } else {
    await openSection('Calendar');
    await page.locator('[data-calendar] [data-today-group="week"] .cal-open').nth(1).click();
    await page.locator('.cal-stepsheet-head').waitFor();
  }
  await page.waitForTimeout(700);
  const sel = which === 'shop' ? '[data-shop-item-sheet]' : '.cal-stepsheet .sheet, .cal-stepsheet';
  const head = which === 'shop' ? '[data-shop-item-sheet] .sheet-head' : '.cal-stepsheet-head';
  // The sheet's head (name, the keys, Done) and what sits under it: clip from the head, so the keys are in the picture.
  await page.locator(head).first().scrollIntoViewIfNeeded();
  const hb = await page.locator(head).first().boundingBox();
  const hx = Math.max(0, hb.x - 16); const hy = Math.max(0, hb.y - 56);
  const png = await page.screenshot({ clip: { x: hx, y: hy, width: Math.min(w - hx, hb.width + 32), height: Math.min(h - hy, 420) } });
  const keys = await page.locator(head + ' [data-sib-nav], ' + head + ' .ni-step').count();
  await ctx.close();
  return { png, keys };
}
const board = (which) => which === 'shop'
  ? 'No canvas board draws previous / next on the shopping line. Reference: canvas Rules: raised = tappable, one lit key (the screen\'s own action), focus ring. Keys sit in the sheet head beside Done, never on the grabber.'
  : 'No canvas board draws previous / next on a calendar step. Reference: canvas Rules: raised = tappable, one lit key, focus ring. Keys sit in the sheet head beside Done.';

const b = await serve(path.join(BEFORE)); const a = await serve(path.join(AFTER));
const browser = await chromium.launch();
try {
  for (const which of ['shop', 'cal']) for (const vp of [[1440, 900], [820, 1180], [390, 844]]) {
    if (which === 'cal' && vp[0] > 1000) continue; // the laptop Calendar is the month and its rail: no Today list to step through
    const before = await shoot(browser, b.base, which, vp); const after = await shoot(browser, a.base, which, vp);
    const img = (r) => `<img src="data:image/png;base64,${r.png.toString('base64')}" style="max-width:100%;border:1px solid #444">`;
    const html = `<body style="margin:0;background:#16181c;color:#d8dde3;font:14px/1.4 system-ui"><div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px;padding:16px;width:${vp[0] > 800 ? 1800 : 1500}px">
      <div><h3>BOARD</h3><p style="max-width:440px">${board(which)}</p></div>
      <div><h3>BUILT before (origin/neu-preview)</h3>${img(before)}<p>keys in the head: ${before.keys}</p></div>
      <div><h3>BUILT after (neu-next-through)</h3>${img(after)}<p>keys in the head: ${after.keys}</p></div></div></body>`;
    const pg = await browser.newPage({ viewport: { width: vp[0] > 800 ? 1832 : 1532, height: 700 } });
    await pg.setContent(html); await pg.waitForTimeout(300);
    await pg.screenshot({ path: path.join(here, `${which}-${vp[0]}.png`), fullPage: true }); await pg.close();
    console.log('wrote', `${which}-${vp[0]}.png`, 'before keys', before.keys, 'after keys', after.keys);
  }
} finally { await browser.close(); b.p.kill(); a.p.kill(); }
