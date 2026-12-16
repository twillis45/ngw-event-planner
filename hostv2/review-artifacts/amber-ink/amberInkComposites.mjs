// ─── SIDE BY SIDE FOR THE STATUS INK (owner 12/15/2026 18:58, 19:00, 19:10; docs/audits/2026-12-15_AMBER_INK.md) ─────────────────────────────
// usage (from hostv2/, through pwslot): ./scripts/pwslot.sh node review-artifacts/amber-ink/amberInkComposites.mjs --dist dist [--out review-artifacts/amber-ink]
// Serves one build with `vite preview` on a free port (never the suite's PW_* ports). BEFORE is the SAME build with the ink lists emptied
// (html[data-status-ink-*] = "", which matches no rule: exactly the old neutral tile); AFTER is the shipped state. Writes, all at 4x:
//   amber-<theme>-<vp>.png    BOARD (YP1-D, dark only: the board draws no amber copy) | BUILT before | BUILT after, the amber tile on Your plan, 1440 and 390
//   rail-<theme>-1440.png     the same for the rail's amber tile (the rail exists at 1440)
//   ifon-<state>-<theme>.png  next (blue), open (grey), done (green): OFF (shipped) | IF ON (an override of the html lists, NOT shipped)
// Nothing is judged here: open the PNGs and read them.
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { VPS, open, toPlan } from '../../e2e/dotDomeFixture.mjs';
import { HOSTV2_BASE } from '../../deployBase.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)); const ROOT = path.resolve(HERE, '../..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const DIST = path.resolve(ROOT, arg('dist', 'dist')), OUT = path.resolve(ROOT, arg('out', 'review-artifacts/amber-ink'));
fs.mkdirSync(OUT, { recursive: true });
const freePort = () => new Promise((res) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const NEEDS = '.board[data-shell-view="plan"] .yp-row[data-before-day], .board[data-shell-view="plan"] .yp-row:has(.yp-st.is-now)';
const STATE = { done: '.board[data-shell-view="plan"] .yp-row:has(.yp-st.is-done)', open: '.board[data-shell-view="plan"] .yp-row:has(.yp-st.is-open):not([data-before-day])', next: '.board[data-shell-view="plan"] .yp-row[data-yp-next]:not([data-before-day]):not(:has(.yp-st.is-now))' };
const RAIL = '.srail .srail-g:has(.srail-prog) > .srail-row[data-before-day], .srail .srail-g:has(.srail-prog) > .srail-row:has(.yp-st.is-now)';
const lists = (page, v) => page.evaluate((x) => { const h = document.documentElement; for (const k of ['icon', 'text', 'edge']) h.setAttribute('data-status-ink-' + k, x[k]); }, v);
const read = (page) => page.evaluate(() => { const h = document.documentElement; return { icon: h.getAttribute('data-status-ink-icon'), text: h.getAttribute('data-status-ink-text'), edge: h.getAttribute('data-status-ink-edge') }; });
const settle = async (page) => { await page.evaluate(() => { for (const a of document.getAnimations()) a.cancel(); }); await page.waitForTimeout(250); };
const shot = async (page, sel) => { const l = page.locator(sel).first(); if (!(await l.count())) return null; await l.scrollIntoViewIfNeeded(); await settle(page); return l.screenshot(); };

const compose = async (browser, file, cols) => {
  const ctx = await browser.newContext({ deviceScaleFactor: 1 }); const page = await ctx.newPage();
  const fig = (c) => `<figure style="margin:0;display:flex;flex-direction:column;align-items:center;gap:6px"><figcaption style="font:700 13px/1 system-ui;letter-spacing:.08em;color:#fff">${c.label}</figcaption><img src="data:image/png;base64,${c.img.toString('base64')}" style="height:${c.h || 200}px;image-rendering:auto"></figure>`;
  await page.setContent(`<body style="margin:0;background:#2b2e33"><div style="display:flex;gap:28px;padding:18px;align-items:flex-start;width:max-content">${cols.filter((c) => c.img).map(fig).join('')}</div></body>`);
  await page.waitForTimeout(150); await page.locator('body > div').screenshot({ path: path.join(OUT, file) }); await ctx.close();
};
const boardTile = async (browser) => {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 4 }); const page = await ctx.newPage(); await page.route(/^https?:/, (r) => r.abort());
  await page.goto('file://' + path.join(ROOT, 'review-artifacts/dot-dome/boards/YP1-D.dc.html')); await page.waitForTimeout(800);
  const box = await page.evaluate(() => { const d = [...document.querySelectorAll('span[style*="border-radius:50%"]')].find((s) => s.getAttribute('style').includes('var(--neu-warn-light)') && s.getBoundingClientRect().width > 0); if (!d) return null; let t = d.parentElement; while (t && t.getBoundingClientRect().width < 60) t = t.parentElement; const r = t.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
  const img = box ? await page.screenshot({ clip: box }) : null; await ctx.close(); return img;
};

const main = async () => {
  const port = await freePort();
  const child = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1', '--outDir', DIST], { cwd: ROOT, env: { ...process.env, E2E_BASE: '1' }, stdio: 'ignore' });
  for (let i = 0; i < 60; i++) { try { await fetch(`http://127.0.0.1:${port}${HOSTV2_BASE}`); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }
  const browser = await chromium.launch();
  try {
    const board = await boardTile(browser);
    for (const theme of ['dark', 'light']) for (const vp of [VPS[0], VPS[1]]) {
      const ctx = await browser.newContext({ deviceScaleFactor: 4, baseURL: `http://127.0.0.1:${port}${HOSTV2_BASE}` }); const page = await ctx.newPage();
      await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
      await open(page, vp, theme); await toPlan(page, vp);
      const shipped = await read(page); console.log('LISTS', theme, vp.width, JSON.stringify(shipped));
      await lists(page, { icon: '', text: '', edge: '' }); const before = await shot(page, NEEDS);
      await lists(page, shipped); const after = await shot(page, NEEDS);
      await compose(browser, `amber-${theme}-${vp.width}.png`, [theme === 'dark' && { label: 'BOARD YP1-D (draws no amber copy)', img: board, h: 160 }, { label: 'BUILT before', img: before, h: 160 }, { label: 'BUILT after', img: after, h: 160 }].filter(Boolean));
      if (vp.width >= 1024) {
        await lists(page, { icon: '', text: '', edge: '' }); const rb = await shot(page, RAIL); await lists(page, shipped); const ra = await shot(page, RAIL);
        await compose(browser, `rail-${theme}-${vp.width}.png`, [{ label: 'BUILT before', img: rb, h: 130 }, { label: 'BUILT after', img: ra, h: 130 }]);
        // IF ON: the three states left off. Override only (the hairline where the ink is under 4.5 is what theme.js would add).
        const edgeFor = await page.evaluate(() => { const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); }; const rgb = (v) => { const p = document.createElement('i'); p.style.cssText = 'position:fixed;color:var(' + v + ')'; document.body.appendChild(p); const m = getComputedStyle(p).color.match(/[\d.]+/g).map(Number); p.remove(); return m; }; const bg = rgb('--neu-c-page'); const out = {}; for (const k of ['next', 'open', 'done']) { const a = lum(rgb('--neu-status-' + k + '-ink')), b = lum(bg); out[k] = +((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2); } return out; });
        console.log('IFON-RATIO', theme, JSON.stringify(edgeFor));
        for (const k of ['next', 'open', 'done']) {
          await lists(page, { icon: '', text: '', edge: '' }); const off = await shot(page, STATE[k]);
          await lists(page, { icon: k, text: k, edge: edgeFor[k] < 4.5 ? k : '' }); const on = await shot(page, STATE[k]);
          await compose(browser, `ifon-${k}-${theme}.png`, [{ label: `${k.toUpperCase()}: OFF (shipped)  text ${edgeFor[k]}:1`, img: off, h: 160 }, { label: `${k.toUpperCase()}: IF ON (not shipped)`, img: on, h: 160 }]);
          await lists(page, shipped);
        }
      }
      await ctx.close();
    }
    console.log('wrote', fs.readdirSync(OUT).filter((f) => f.endsWith('.png')).join('\n'));
  } finally { await browser.close(); child.kill(); }
};
main().catch((e) => { console.error(e); process.exit(1); });
