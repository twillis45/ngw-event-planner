// BOARD | BUILT before | BUILT after, labeled, same viewport, dark only (the canvas draws dark). usage: node review-artifacts/plan-r2/composite.mjs
// Boards: board-YP1-D.png (1440) and board-YP1.png (390), rendered from the canvas by the re-score (origin/rescore-plan). Built: plan-before-* / plan-after-* from capture.mjs.
import { chromium } from '@playwright/test';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const b64 = (f) => 'data:image/png;base64,' + fs.readFileSync(path.join(HERE, f)).toString('base64');
const PAIRS = [['BOARD YP1-D (canvas, 1440)', 'board-YP1-D.png', 'plan-before-Brunch-1440.png', 'plan-after-Brunch-1440.png', 'sidebyside-1440.png'],
  ['BOARD YP1 (canvas, 390)', 'board-YP1.png', 'plan-before-Brunch-390.png', 'plan-after-Brunch-390.png', 'sidebyside-390.png']];
const b = await chromium.launch(); const page = await b.newPage();
for (const [label, board, before, after, out] of PAIRS) {
  const cols = [[label, board], ['BUILT before (6322a30bf)', before], ['BUILT after (neu-plan-r2)', after]];
  const wide = out.includes('1440');
  await page.setViewportSize({ width: wide ? 1500 : 1200, height: wide ? 1080 : 940 });
  await page.setContent(`<body style="margin:0;background:#111;color:#fff;font:600 14px system-ui;display:flex;gap:12px;padding:8px;${wide ? 'flex-direction:column' : ''}">${cols.map(([t, f]) => `<div><div style="padding:4px 0">${t}</div><div style="${wide ? 'height:330px;overflow:hidden' : ''}"><img src="${b64(f)}" style="display:block"></div></div>`).join('')}</body>`);
  await page.screenshot({ path: path.join(HERE, out), fullPage: true });
}
await b.close();
