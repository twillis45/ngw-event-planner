// Rescore-misc2 composites (independent scorer, 12/15/2026). node composite.mjs  (needs shots/now-*.png from e2e/rescoreMisc2Lodging.spec.mjs)
// BOARD (canvas Xs2NMYKQ9LpKQv4iwF2nUv, dark only; PNGs from ../score-misc/boards) | BUILT, same viewport and theme.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('@playwright/test');
const HERE = path.dirname(fileURLToPath(import.meta.url)); const SH = path.join(HERE, 'shots'); const BD = path.join(HERE, '..', 'score-misc', 'boards');
const PAIRS = [['LD1', [390, 844], 'lodging-find-390x844', 'Lodging step 2, Go look'], ['LD3', [390, 844], 'lodging-booked-390x844', 'Lodging, on the books']];
const b64 = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
const html = (l, r, ll, lr, t) => `<html><body style="margin:0;background:#111;font:600 20px -apple-system,Helvetica,sans-serif;color:#fff"><div style="padding:10px 16px">${t}</div><div style="display:flex;gap:24px;padding:0 16px 16px;align-items:flex-start"><div><div style="padding:4px 0;color:#9cf">${ll}</div><img src="${l}" style="display:block;border:1px solid #444"></div><div><div style="padding:4px 0;color:#fc9">${lr}</div><img src="${r}" style="display:block;border:1px solid #444"></div></div></body></html>`;
const br = await chromium.launch(); const ctx = await br.newContext();
for (const [id, size, cell, label] of PAIRS) for (const th of ['dark', 'light']) {
  const built = path.join(SH, `now-${cell}-${th}.png`); const board = path.join(BD, id + '.png'); if (!fs.existsSync(built) || !fs.existsSync(board)) continue;
  const p = await ctx.newPage(); await p.setViewportSize({ width: size[0] * 2 + 90, height: size[1] + 90 });
  await p.setContent(html(b64(board), b64(built), `BOARD ${id}` + (th === 'light' ? ' (dark only: no light board)' : ''), `BUILT ${th} (neu-preview ebc0ba4d5)`, label));
  await p.waitForTimeout(150); await p.screenshot({ path: path.join(HERE, `sidebyside-board-${id}-${th}-${size.join('x')}.png`), fullPage: true }); await p.close();
}
await br.close();
