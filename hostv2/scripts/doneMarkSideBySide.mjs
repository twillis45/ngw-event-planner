// ─── SIDE BY SIDE FOR THE DONE CHECK (owner 12/15/2026 19:28): BOARD | BUILT before | BUILT after ───────────────────────────────────
// usage: node scripts/doneMarkSideBySide.mjs --before <dist dir> --after <dist dir> [--out review-artifacts/done-mark]
// Writes sidebyside-<theme>-<vp>-list.png (the part list: BOARD | BEFORE | AFTER; the board draws the done row as a flat dot, no check) and
// sidebyside-<theme>-dots.png (blue, amber, grey, green check at 4x, BEFORE over AFTER). Nothing is judged here: open the PNGs and read them.
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { VPS, open, toPlan, collect, openSectionByName } from '../e2e/dotDomeFixture.mjs';
import { DONE_SEL } from '../e2e/doneMarkFixture.mjs';
import { HOSTV2_BASE } from '../deployBase.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const BEFORE = path.resolve(arg('before')), AFTER = path.resolve(arg('after')), OUT = path.resolve(ROOT, arg('out', 'review-artifacts/done-mark'));
fs.mkdirSync(OUT, { recursive: true });

const freePort = () => new Promise((res) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const serve = async (dist) => {
  const port = await freePort();
  const proj = path.dirname(dist);
  const child = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1', '--outDir', dist], { cwd: proj, env: { ...process.env, E2E_BASE: '1' }, stdio: 'ignore' });
  for (let i = 0; i < 60; i++) { try { await fetch(`http://127.0.0.1:${port}${HOSTV2_BASE}`); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }
  return { port, child };
};


const PAD = 9;
const stage = async (browser, port, theme, vp) => {
  const ctx = await browser.newContext({ deviceScaleFactor: 4, baseURL: `http://127.0.0.1:${port}${HOSTV2_BASE}` });
  const page = await ctx.newPage();
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await open(page, vp, theme);
  const out = {};
  const { dots } = await page.evaluate(collect);
  const clipBox = async (b) => { const v = page.viewportSize(); const x = Math.max(0, b.x - PAD), y = Math.max(0, b.y - PAD); return page.screenshot({ clip: { x, y, width: Math.min(v.width - x, b.w + 2 * PAD), height: Math.min(v.height - y, b.h + 2 * PAD) } }); };
  const amber = dots.find((d) => d.kind.endsWith('tile') && d.state === 'needs' && d.box); if (amber) out.amber = await clipBox(amber.box);
  const grey = dots.find((d) => d.kind.endsWith('tile') && d.state === 'open' && d.box); if (grey) out.grey = await clipBox(grey.box);
  if (vp.width < 1024) await toPlan(page, vp);
  for (const sc of ['Food', 'Guests']) {
    await openSectionByName(page, sc); await page.waitForTimeout(600);
    const list = page.locator('[data-vp-path]').first();
    if (!(await list.count())) continue;
    await list.scrollIntoViewIfNeeded(); out['list'] = out['list'] || await list.screenshot();
    const blue = await page.evaluate(() => { const e = document.querySelector('[data-vp-path] .neu-vp-mark'); const w = [...document.querySelectorAll('[data-vp-path] .neu-vp-mark')].find((m) => m.querySelector('.neu-light.is-now')); if (!w) return null; const r = w.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
    if (blue && !out.blue) out.blue = await clipBox(blue);
    const g = await page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.parentElement.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, DONE_SEL);
    if (g && !out.green) { out.green = await clipBox(g); }
    if (out.list && out.green && out.blue) break;
  }
  await ctx.close();
  return out;
};

// The design canvas's own done dot (boards/NV1-D, dark; the boards draw no check), rendered from the saved board file.
const boardDone = async (browser) => {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 4 });
  const page = await ctx.newPage(); await page.route(/^https?:/, (r) => r.abort());
  await page.goto('file://' + path.join(ROOT, 'review-artifacts', 'dot-dome', 'boards', 'NV1-D.dc.html')); await page.waitForTimeout(800);
  const b = await page.evaluate(() => { const e = [...document.querySelectorAll('span[style*="border-radius:50%"]')].find((s) => s.getAttribute('style').includes('var(--neu-ok)') && s.getBoundingClientRect().width > 0); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  const img = b ? await page.screenshot({ clip: { x: b.x - 24, y: b.y - 24, width: b.w + 48, height: b.h + 48 } }) : null;
  await ctx.close(); return img;
};
// Pictures side by side with labels, composed in a blank page and saved.
const compose = async (browser, file, cols, scale = 2) => {
  const ctx = await browser.newContext({ deviceScaleFactor: 1 }); const page = await ctx.newPage();
  const fig = (c) => `<figure style="margin:0;display:flex;flex-direction:column;align-items:center;gap:6px"><figcaption style="font:700 13px/1 system-ui;letter-spacing:.08em;color:#fff">${c.label}</figcaption><div style="display:flex;gap:14px">${(c.imgs || [c.img]).map((b) => `<img src="data:image/png;base64,${b.toString('base64')}" style="zoom:${scale}">`).join('')}</div></figure>`;
  await page.setContent(`<body style="margin:0;background:#2b2e33"><div style="display:flex;gap:28px;padding:18px;align-items:flex-start;width:max-content">${cols.map(fig).join('')}</div></body>`);
  await page.waitForTimeout(150);
  await page.locator('body > div').screenshot({ path: path.join(OUT, file) }); await ctx.close();
};


const main = async () => {
  const [b, a] = [await serve(BEFORE), await serve(AFTER)];
  const browser = await chromium.launch();
  try {
    const board = await boardDone(browser);
    for (const theme of ['light', 'dark']) {
      for (const vp of VPS) {
        const before = await stage(browser, b.port, theme, vp), after = await stage(browser, a.port, theme, vp);
        const cols = [{ label: 'BOARD NV1-D (dark; flat dot, no check)', img: board }, { label: 'BUILT before', img: before.list }, { label: 'BUILT after', img: after.list }].filter((c) => c.img);
        await compose(browser, `sidebyside-${theme}-${vp.width}-list.png`, cols);
        if (vp.width === 1440) {
          const row = (m) => ['blue', 'amber', 'grey', 'green'].filter((k) => m[k]).map((k) => m[k]);
          await compose(browser, `sidebyside-${theme}-dots.png`, [{ label: 'BEFORE  blue · amber · grey · green', imgs: row(before) }, { label: 'AFTER  blue · amber · grey · green', imgs: row(after) }]);
        }
      }
    }
    console.log('wrote', fs.readdirSync(OUT).filter((f) => f.startsWith('sidebyside-')).join('\n'));
  } finally { await browser.close(); a.child.kill(); b.child.kill(); }
};
main().catch((e) => { console.error(e); process.exit(1); });
