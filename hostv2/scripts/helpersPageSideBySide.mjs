// ─── SIDE BY SIDE FOR THE HELPERS PAGE (owner 12/16/2026): BOARD | BUILT before | BUILT after, at 1440 and 390, dark ───────────────
// usage: node scripts/helpersPageSideBySide.mjs --before <dist of the old preview> --after <dist of this branch> --boards <dir with BX-space-D.dc.html and SS1.dc.html> [--out review-artifacts/helpers-page]
// The plan is the owner's screenshot: one person (Vida Hanyes) carrying seven items, none confirmed, what to bring covered.
// The boards are drawn dark only, so the built pages are dark. The board draws two helpers (Jordan, Rae); that is the board's own sample,
// not the plan. Nothing is judged here: open the PNGs and read them. Run it through scripts/pwslot.sh.
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { bootSpace, PLAN } from '../e2e/spaceSheetFixture.mjs';
import { openSectionByName } from '../e2e/fixtures.mjs';
import { HOSTV2_BASE } from '../deployBase.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const BEFORE = path.resolve(arg('before')), AFTER = path.resolve(arg('after')), BOARDS = path.resolve(arg('boards')), OUT = path.resolve(ROOT, arg('out', 'review-artifacts/helpers-page'));
fs.mkdirSync(OUT, { recursive: true });
const freePort = () => new Promise((res) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const serve = async (dist) => {
  const port = await freePort();
  const child = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1', '--outDir', dist], { cwd: path.dirname(dist), env: { ...process.env, E2E_BASE: '1' }, stdio: 'ignore' });
  for (let i = 0; i < 60; i++) { try { await fetch(`http://127.0.0.1:${port}${HOSTV2_BASE}`); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }
  return { port, child };
};
const L7 = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
const SEED = PLAN({ id: 'e2e-helpers', name: 'Winter Cookout', type: 'Cookout', date: '2026-12-26', honoree: 'Todd', guestMode: 'count', guestEstimate: 12,
  capacityHave: { canopies: 1, 'folding chairs': 11, 'folding tables': 1, 'large coolers': 2, 'large speaker': 1, 'extra grill': 1 },
  timeline: L7.map((k, i) => ({ id: k, task: ['Potato salad', 'Baked beans', 'Cornbread', 'Slaw', 'Ice', 'Plates and cups', 'Dessert'][i], owner: 'Vida Hanyes', week: 'This month' })) });
const VPS = [{ name: '1440', width: 1440, height: 900 }, { name: '390', width: 390, height: 844 }];

const built = async (browser, port, vp) => {
  const ctx = await browser.newContext({ baseURL: `http://127.0.0.1:${port}${HOSTV2_BASE}` });
  const page = await ctx.newPage();
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await bootSpace(page, { vp, theme: 'dark', plan: SEED });
  await openSectionByName(page, 'Space, seats'); await page.waitForTimeout(1200);
  const img = await page.screenshot({ fullPage: false });
  await ctx.close(); return img;
};
const board = async (browser, file, vp) => {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } }); const page = await ctx.newPage();
  await page.goto('file://' + path.join(BOARDS, file)); await page.waitForTimeout(800);
  const img = await page.screenshot(); await ctx.close(); return img;
};
const compose = async (browser, file, cols, zoom) => {
  const ctx = await browser.newContext(); const page = await ctx.newPage();
  const fig = (c) => `<figure style="margin:0;display:flex;flex-direction:column;align-items:center;gap:6px"><figcaption style="font:700 13px/1 system-ui;letter-spacing:.08em;color:#fff">${c.label}</figcaption><img src="data:image/png;base64,${c.img.toString('base64')}" style="zoom:${zoom}"></figure>`;
  await page.setContent(`<body style="margin:0;background:#2b2e33"><div style="display:flex;gap:20px;padding:16px;align-items:flex-start;width:max-content">${cols.map(fig).join('')}</div></body>`);
  await page.waitForTimeout(150); await page.locator('body > div').screenshot({ path: path.join(OUT, file) }); await ctx.close();
};
const main = async () => {
  const [b, a] = [await serve(BEFORE), await serve(AFTER)];
  const browser = await chromium.launch();
  try {
    for (const vp of VPS) {
      const bd = await board(browser, vp.width >= 1100 ? 'BX-space-D.dc.html' : 'SS1.dc.html', vp);
      const cols = [{ label: 'BOARD ' + (vp.width >= 1100 ? 'BX-space-D' : 'SS1') + ' (dark)', img: bd }, { label: 'BUILT before', img: await built(browser, b.port, vp) }, { label: 'BUILT after', img: await built(browser, a.port, vp) }];
      await compose(browser, `sidebyside-${vp.name}.png`, cols, vp.width >= 1100 ? 0.5 : 0.9);
    }
    console.log('wrote', fs.readdirSync(OUT).filter((f) => f.startsWith('sidebyside-')).join('\n'));
  } finally { await browser.close(); a.child.kill(); b.child.kill(); }
};
main().catch((e) => { console.error(e); process.exit(1); });
