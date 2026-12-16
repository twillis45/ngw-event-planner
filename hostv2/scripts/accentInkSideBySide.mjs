// ─── SIDE BY SIDE FOR THE SELECTED TILE'S INK (owner rule: BOARD | BUILT before | BUILT after) ─────────────────────────────────────────────────
// usage: node scripts/accentInkSideBySide.mjs --before <dist of neu-preview> --after <dist of this branch> [--out review-artifacts/accent-ink]
// Writes sidebyside-<theme>-<surface>.png: BEFORE | AFTER at 4x for the selected tile (1440: The Day and Your plan, rail places; 390: the selected plan tile),
// and for 1440 dark also the design canvas BOARD (boards/YP1-D.dc.html, canvas Xs2NMYKQ9LpKQv4iwF2nUv, "Your plan" row, dark only: light has no board, and
// YP1-D is a desktop frame, so 390 has none). Nothing is judged here: open the PNGs and read them.
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { HOSTV2_BASE } from '../deployBase.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const BEFORE = path.resolve(arg('before')), AFTER = path.resolve(arg('after')), OUT = path.resolve(ROOT, arg('out', 'review-artifacts/accent-ink'));
const freePort = () => new Promise((res) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const serve = async (dist) => { const port = await freePort();
  const child = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1', '--outDir', dist], { cwd: ROOT, env: { ...process.env, E2E_BASE: '1' }, stdio: 'ignore' });
  for (let i = 0; i < 60; i++) { try { await fetch(`http://127.0.0.1:${port}${HOSTV2_BASE}`); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }
  return { port, child }; };
const g = (i, r) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp: r, email: 'g' + i + '@example.com' });
const EV = { id: 'e2e-ink-brunch', name: 'Sunday Brunch', type: 'Brunch', createdAt: '2026-10-01', date: '2027-01-04', startTime: '11:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 10, guestCountSource: 'host',
  guests: Array.from({ length: 10 }, (_, i) => g(i, i < 6 ? 'Yes' : 'Pending')), vendors: [], timeline: [], budget: [{ id: 'food', category: 'Food', budgeted: 400, actual: 100 }] };

const grab = async (browser, port, theme, w, h) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 4, baseURL: `http://127.0.0.1:${port}${HOSTV2_BASE}` });
  const page = await ctx.newPage(); await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
  await page.goto('./?neu=1&noanalytics=1&theme=' + theme); await page.waitForTimeout(2500);
  await page.waitForTimeout(3500); await page.screenshot({ path: path.join(OUT, '_dbg-' + theme + w + '.png') });
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click(); else if (await page.locator('[data-neu-calm]').count()) await page.keyboard.press('Escape');
  await page.waitForTimeout(600); await page.screenshot({ path: path.join(OUT, `_dbg-${port}-${theme}-${w}.png`) });
  const clip = async (sel) => { await page.mouse.move(0, 0); await page.waitForTimeout(500); const b = await page.locator(sel).first().boundingBox(); return b ? page.screenshot({ clip: { x: Math.max(0, b.x - 4), y: b.y - 4, width: b.width + 8, height: b.height + 8 } }) : null; };
  const out = {};
  if (w >= 1180) { for (const p of ['day', 'plan']) { await page.locator(`[data-shell-place="${p}"]`).first().click(); await page.waitForTimeout(900); out[p] = await clip('.srail .srail-place.on'); } }
  else { await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click(); await page.waitForTimeout(900); out.plan = await clip('.board[data-shell-view="plan"] .yp-row[data-yp-sel]'); }
  await ctx.close(); return out;
};
const board = async (browser) => { const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 4 }); const page = await ctx.newPage(); await page.route(/^https?:/, (r) => r.abort());
  await page.goto('file://' + path.join(ROOT, 'review-artifacts/dot-dome/boards/YP1-D.dc.html')); await page.waitForTimeout(800);
  const b = await page.locator('a[aria-current="page"]').first().boundingBox(); const img = b ? await page.screenshot({ clip: { x: Math.max(0, b.x - 4), y: b.y - 4, width: b.width + 8, height: b.height + 8 } }) : null; await ctx.close(); return img; };
const compose = async (browser, file, cols) => { const ctx = await browser.newContext({ viewport: { width: 1800, height: 700 } }); const page = await ctx.newPage();
  const fig = (c) => `<figure style="margin:0;display:flex;flex-direction:column;gap:6px"><figcaption style="font:700 13px/1 system-ui;letter-spacing:.08em;color:#fff">${c.label}</figcaption><img style="display:block;width:${c.w}px" src="data:image/png;base64,${c.img.toString('base64')}"></figure>`;
  await page.setContent(`<body style="margin:0;background:#2b2e33"><div style="display:flex;gap:24px;padding:18px;align-items:flex-start;width:max-content">${cols.filter((c) => c.img).map(fig).join('')}</div></body>`); await page.waitForTimeout(150);
  await page.locator('body > div').screenshot({ path: path.join(OUT, file) }); await ctx.close(); };

const bs = await serve(BEFORE), as = await serve(AFTER); const browser = await chromium.launch();
try {
  const bd = await board(browser);
  for (const theme of ['light', 'dark']) for (const [w, h, wide] of [[1440, 900, 1], [390, 844, 0]]) {
    const b = await grab(browser, bs.port, theme, w, h), a = await grab(browser, as.port, theme, w, h);
    for (const k of Object.keys(b)) { const sw = w >= 1180 ? 330 * 1.6 : 340;
      await compose(browser, `sidebyside-${theme}-${w}-${k}.png`, [...(theme === 'dark' && wide && k === 'plan' ? [{ label: 'BOARD YP1-D (dark only)', img: bd, w: sw }] : []), { label: 'BUILT before', img: b[k], w: sw }, { label: 'BUILT after', img: a[k], w: sw }]); }
  }
} finally { await browser.close(); bs.child.kill(); as.child.kill(); }
