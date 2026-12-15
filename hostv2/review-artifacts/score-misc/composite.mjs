// Score-misc composites (independent scorer, 12/15/2026). Committed so the images can be remade.
//   BOARD_DIR=<dir holding the canvas project/*.dc.html files, read from artifact Xs2NMYKQ9LpKQv4iwF2nUv> node composite.mjs
// 1. renders each board at its own $preview size (the boards are drawn in the dark look only) -> boards/<id>.png
// 2. sidebyside-board-<id>-<theme>-<size>.png = BOARD | BUILT (shots/after-<cell>.png, current origin/neu-preview)
// 3. beforeafter-<cell>.png = BEFORE | AFTER of the same cell (shots/before-<cell>.png vs shots/after-<cell>.png)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('@playwright/test');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const BOARD_DIR = process.env.BOARD_DIR; if (!BOARD_DIR) throw new Error('BOARD_DIR is required');
const SH = path.join(HERE, 'shots'); const BD = path.join(HERE, 'boards'); const OUT = path.join(HERE, 'composites');
for (const d of [BD, OUT]) fs.mkdirSync(d, { recursive: true });

// board id, [w,h], built cells (theme variants are added), label
const PAIRS = [
  ['WL1', [390, 844], ['welcome-390x844-dark'], 'Welcome (the splash has no board)'],
  ['LD1', [390, 844], ['lodging-looking-ph390-dark'], 'Lodging: go find some places'],
  ['LD3', [390, 844], ['lodging-group-ph390-dark'], 'Lodging: on the books'],
  ['FD1', [1440, 900], ['flights-compare-d1440-dark'], 'Flights compare, desktop'],
  ['FD2', [1440, 900], ['flights-drafts-d1440-dark'], 'Flights drafts, desktop'],
  ['FD9', [1180, 820], ['flights-compare-l1180-dark'], 'Flights compare, iPad landscape'],
  ['FD8', [820, 1180], ['flights-compare-p820-dark'], 'Flights compare, iPad portrait'],
  ['MN-D', [1440, 900], ['money-page-d1440-dark'], 'Your money, desktop'],
  ['MN-IL', [1180, 820], ['money-page-l1180-dark'], 'Your money, iPad landscape'],
  ['MN7', [390, 844], ['money-page-ph390-dark'], 'Your money, phone'],
  ['YP1-D', [1440, 900], ['yourplan-d1440-dark'], 'Your plan, desktop (Money open)'],
  ['YP1-IP', [820, 1180], ['yourplan-p820-dark'], 'Your plan, iPad portrait'],
];
const b64 = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
const page2 = (left, right, ll, lr, title) => `<html><body style="margin:0;background:#111;font:600 20px -apple-system,Helvetica,sans-serif;color:#fff">
<div style="padding:10px 16px">${title}</div><div style="display:flex;gap:24px;padding:0 16px 16px;align-items:flex-start">
<div><div style="padding:4px 0;color:#9cf">${ll}</div><img src="${left}" style="display:block;border:1px solid #444"></div>
<div><div style="padding:4px 0;color:#fc9">${lr}</div><img src="${right}" style="display:block;border:1px solid #444"></div></div></body></html>`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ deviceScaleFactor: 1 });
const compose = async (name, left, right, ll, lr, title, size) => {
  const p = await ctx.newPage(); await p.setViewportSize({ width: size[0] * 2 + 90, height: size[1] + 90 });
  await p.setContent(page2(b64(left), b64(right), ll, lr, title)); await p.waitForTimeout(150);
  await p.screenshot({ path: path.join(OUT, name), fullPage: true }); await p.close();
};
// 1. boards
for (const [id, size] of PAIRS.map((p) => [p[0], p[1]])) {
  const f = path.join(BOARD_DIR, id + '.dc.html'); if (!fs.existsSync(f)) { console.log('no board file', id); continue; }
  const p = await ctx.newPage(); await p.setViewportSize({ width: size[0], height: size[1] });
  await p.goto('file://' + f); await p.waitForTimeout(900);
  await p.screenshot({ path: path.join(BD, id + '.png'), clip: { x: 0, y: 0, width: size[0], height: size[1] } }); await p.close();
}
// 2. BOARD | BUILT
for (const [id, size, cells, label] of PAIRS) for (const c of cells) for (const th of ['dark', 'light']) {
  const cell = c.replace('-dark', '-' + th); const built = path.join(SH, 'after-' + cell + '.png'); const board = path.join(BD, id + '.png');
  if (!fs.existsSync(built) || !fs.existsSync(board)) { console.log('skip', id, cell); continue; }
  await compose(`sidebyside-board-${id}-${th}-${size.join('x')}.png`, board, built, `BOARD ${id}` + (th === 'light' ? ' (dark only: no light board)' : ''), `BUILT ${th} (origin/neu-preview)`, label, size);
}
// 3. BEFORE | AFTER
for (const f of fs.readdirSync(SH).filter((x) => x.startsWith('after-') && x.endsWith('.png'))) {
  const cell = f.slice(6, -4); const b = path.join(SH, 'before-' + cell + '.png'); if (!fs.existsSync(b)) continue;
  const m = /(\d{3,4})x(\d{3,4})|d1440|l1180|p820|ph390/.exec(cell); const size = cell.includes('d1440') ? [1440, 900] : cell.includes('l1180') ? [1180, 820] : cell.includes('p820') ? [820, 1180] : cell.includes('ph390') ? [390, 844] : m && m[2] ? [+m[1], +m[2]] : [1440, 900];
  await compose(`beforeafter-${cell}.png`, b, path.join(SH, f), 'BEFORE', 'AFTER', cell, size);
}
await browser.close();
