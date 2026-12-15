// ─── SIDE BY SIDE FOR THE STATUS DOT (owner 12/15/2026: "make sure we have the side by side in the process") ───────────────────────────────────
// usage: node scripts/dotSideBySide.mjs --before <dist dir of the old preview> --after <dist dir of this branch> [--out review-artifacts/dot-dome]
// Writes, to the out dir:
//   sidebyside-<theme>-<surface>.png        BEFORE | AFTER, each dot at 4x, light and dark (surfaces: tile-done, tile-open, tile-needs, lit-now, legend, calendar-key, calendar-late)
//   sidebyside-<theme>-strip.png            green, amber, blue, grey in a row, BEFORE over AFTER: the identical dome
//   sidebyside-board-NV1-dark-<surface>.png the design canvas's BOARD (boards/NV1-D.dc.html, canvas Xs2NMYKQ9LpKQv4iwF2nUv) | the BUILT dot (dark only: the boards are drawn dark)
// It serves each dist with `vite preview` on a free port (never the suite's PW_* ports), seeds the same plan the spec uses (e2e/dotDomeFixture.mjs),
// reads where each dot is from the same finder the spec uses, and clips it from a 4x render. Nothing is judged here: open the PNGs and read them.
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { VPS, open, toPlan, collect, openSectionByName } from '../e2e/dotDomeFixture.mjs';
import { HOSTV2_BASE } from '../deployBase.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const BEFORE = path.resolve(arg('before')), AFTER = path.resolve(arg('after')), OUT = path.resolve(ROOT, arg('out', 'review-artifacts/dot-dome'));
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
// Where each surface's dot is, by the spec's own finder; crop it from the 4x render.
const grab = async (page, vp) => {
  const got = {};
  const clip = async (name, box, pad = PAD) => {
    if (!box) return;
    const v = page.viewportSize();
    const x = Math.max(0, box.x - pad), y = Math.max(0, box.y - pad), w = Math.min(v.width - x, box.w + 2 * pad), h = Math.min(v.height - y, box.h + 2 * pad);
    if (w > 4 && h > 4) got[name] = await page.screenshot({ clip: { x, y, width: w, height: h } });
  };
  const { dots } = await page.evaluate(collect);
  const find = (k, s) => dots.find((d) => d.kind.endsWith(k) && d.state === s && d.box);
  const tile = (s) => dots.find((d) => d.kind.endsWith('tile') && d.state === s && d.box);
  await clip('tile-done', (tile('done') || {}).box); await clip('tile-open', (tile('open') || {}).box); await clip('tile-needs', (tile('needs') || {}).box);
  await clip('lit-now', (find('light', 'now') || {}).box);
  return got;
};

const stage = async (browser, port, theme, vp) => {
  const ctx = await browser.newContext({ deviceScaleFactor: 4, baseURL: `http://127.0.0.1:${port}${HOSTV2_BASE}` });
  const page = await ctx.newPage();
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await open(page, vp, theme);
  const out = {};
  Object.assign(out, await grab(page, vp));                       // Next step: the sidebar's tiles and the Open key
  if (vp.width >= 1024) {                                        // the legend sits under the sidebar's tiles
    const lg = page.locator('.srail-legend').first();
    if (await lg.count() && await lg.isVisible()) out.legend = await lg.screenshot();
  }
  // the Calendar's key and its late ring (reached as theCalendarHasALegend reaches them)
  try {
    if (vp.width >= 1024) await page.getByRole('button', { name: 'Calendar', exact: true }).first().click();
    else await openSectionByName(page, 'Calendar');
    await page.locator('[data-calendar]').waitFor({ timeout: 15000 });
    if (vp.width < 1024) await page.locator('[data-cal-grid]').click();
    await page.waitForTimeout(600);
    const key = page.locator('[data-neu-cal-key]').first(); if (await key.count()) out['calendar-key'] = await key.screenshot();
    const ring = page.locator('[data-cal-month] .cal-mlate').first(); if (await ring.count()) { await ring.scrollIntoViewIfNeeded(); const b = await ring.boundingBox(); const v = page.viewportSize(); if (b) out['calendar-late'] = await page.screenshot({ clip: { x: Math.max(0, b.x - PAD), y: Math.max(0, b.y - PAD), width: Math.min(v.width, b.width + 2 * PAD), height: Math.min(v.height, b.height + 2 * PAD) } }); }
  } catch (e) { console.log('calendar scene skipped:', String(e).split('\n')[0]); }
  // Your plan: the tiles on their page (the phone's only tiles; the desktop's amber tile and the lit key)
  if (vp.width < 1024) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
  await toPlan(page, vp);
  const g = await grab(page, vp);
  for (const k of Object.keys(g)) { if (vp.width < 1024) { if (k.startsWith('tile')) out[k + '-phone'] = g[k]; } else if (!out[k]) out[k] = g[k]; }
  await ctx.close();
  return out;
};

// The design canvas's own dots, rendered from the saved board file, dark.
const boardDots = async (browser) => {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 4 });
  const page = await ctx.newPage(); await page.route(/^https?:/, (r) => r.abort());
  await page.goto('file://' + path.join(OUT, 'boards', 'NV1-D.dc.html')); await page.waitForTimeout(800);
  const find = (needle) => page.evaluate((n) => { const e = [...document.querySelectorAll('span[style*="border-radius:50%"]')].find((s) => s.getAttribute('style').includes(n) && s.getBoundingClientRect().width > 0); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, style: e.getAttribute('style') }; }, needle);
  const spec = { 'tile-done': 'var(--neu-ok)', 'tile-needs': 'var(--neu-warn-light)', 'lit-now': 'var(--neu-accent)', 'tile-open': 'inset 1px 1px 2px var(--neu-sh-dark)' };
  const out = {}, styles = {};
  for (const [k, n] of Object.entries(spec)) { const b = await find(n); if (b) { styles[k] = b.style; out[k] = await page.screenshot({ clip: { x: b.x - PAD, y: b.y - PAD, width: b.w + 2 * PAD, height: b.h + 2 * PAD } }); } }
  await ctx.close(); fs.writeFileSync(path.join(OUT, 'board-NV1-dots.json'), JSON.stringify(styles, null, 1)); return out;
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
    const board = await boardDots(browser);
    const dark = {};
    for (const theme of ['light', 'dark']) {
      const vp = VPS[0];
      const before = await stage(browser, b.port, theme, vp), after = await stage(browser, a.port, theme, vp);
      const phone = { b: await stage(browser, b.port, theme, VPS[1]), a: await stage(browser, a.port, theme, VPS[1]) };
      const surfaces = ['tile-done', 'tile-open', 'tile-needs', 'lit-now', 'legend', 'calendar-key', 'calendar-late'];
      for (const s of surfaces) if (before[s] && after[s]) await compose(browser, `sidebyside-${theme}-${s}.png`, [{ label: 'BEFORE', img: before[s] }, { label: 'AFTER', img: after[s] }]);
      for (const s of ['tile-done', 'tile-open', 'tile-needs']) if (phone.b[s + '-phone'] && phone.a[s + '-phone']) await compose(browser, `sidebyside-${theme}-${s}-phone390.png`, [{ label: 'BEFORE 390', img: phone.b[s + '-phone'] }, { label: 'AFTER 390', img: phone.a[s + '-phone'] }]);
      // all statuses in a row: green, amber, blue, grey, BEFORE over AFTER
      const order = ['tile-done', 'tile-needs', 'lit-now', 'tile-open'];
      const row = (m) => order.filter((k) => m[k]).map((k) => m[k]);
      await compose(browser, `sidebyside-${theme}-strip.png`, [{ label: 'BEFORE  green · amber · blue · grey', imgs: row(before) }, { label: 'AFTER  green · amber · blue · grey', imgs: row(after) }], 2);   // two columns: BEFORE's row, AFTER's row
      if (theme === 'dark') Object.assign(dark, after);
    }
    for (const s of ['tile-done', 'tile-needs', 'lit-now', 'tile-open']) if (board[s] && dark[s]) await compose(browser, `sidebyside-board-NV1-dark-${s}.png`, [{ label: 'BOARD NV1-D', img: board[s] }, { label: 'BUILT', img: dark[s] }]);
    console.log('wrote', fs.readdirSync(OUT).filter((f) => f.startsWith('sidebyside-')).join('\n'));
  } finally { await browser.close(); a.child.kill(); b.child.kill(); }
};
main().catch((e) => { console.error(e); process.exit(1); });
