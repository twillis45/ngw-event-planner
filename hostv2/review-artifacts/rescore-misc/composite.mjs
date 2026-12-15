// Rescore-misc composites (independent scorer, 12/15/2026). Committed so the images can be remade.
//   node composite.mjs   (reads shots/now-*.png here; the board PNGs are the ones score-misc rendered from the canvas
//   Xs2NMYKQ9LpKQv4iwF2nUv with its composite.mjs and committed in ../score-misc/boards; they are NOT re-rendered here)
// sidebyside-board-<id>-<theme>-<size>.png = BOARD | BUILT (shots/now-<cell>.png, origin/neu-preview 6322a30bf)
// prevnow-<cell>.png = PREVIOUS (bafab878a, the first score's shots, only if shots/prev-<cell>.png exists) | NOW
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('@playwright/test');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const SH = path.join(HERE, 'shots'); const BD = path.join(HERE, '..', 'score-misc', 'boards'); const OUT = HERE;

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
// 2. BOARD | BUILT
for (const [id, size, cells, label] of PAIRS) for (const c of cells) for (const th of ['dark', 'light']) {
  const cell = c.replace('-dark', '-' + th); const built = path.join(SH, 'now-' + cell + '.png'); const board = path.join(BD, id + '.png');
  if (!fs.existsSync(built) || !fs.existsSync(board)) { console.log('skip', id, cell); continue; }
  await compose(`sidebyside-board-${id}-${th}-${size.join('x')}.png`, board, built, `BOARD ${id}` + (th === 'light' ? ' (dark only: no light board)' : ''), `BUILT ${th} (neu-preview 6322a30bf)`, label, size);
}
// 3. PREVIOUS | NOW
for (const f of fs.readdirSync(SH).filter((x) => x.startsWith('now-') && x.endsWith('.png'))) {
  const cell = f.slice(4, -4); const b = path.join(SH, 'prev-' + cell + '.png'); if (!fs.existsSync(b)) continue;
  const size = cell.includes('d1440') ? [1440, 900] : cell.includes('l1180') ? [1180, 820] : cell.includes('p820') ? [820, 1180] : cell.includes('ph390') ? [390, 844] : [1440, 900];
  await compose(`prevnow-${cell}.png`, b, path.join(SH, f), 'PREVIOUS (bafab878a)', 'NOW (6322a30bf)', cell, size);
}
await browser.close();
