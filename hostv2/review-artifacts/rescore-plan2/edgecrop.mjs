// RE-SCORE 2: dark vs light raised tile, whole tile + neighbors at DPR 3, so the added right edge can be read beside the unchanged bottom edge. usage: OUT=<dir> AFTER=... node edgecrop.mjs
import { chromium } from '@playwright/test';
import path from 'node:path';
import { boot, toPlan, EVENTS, VPS, compose } from './capture.mjs';
const OUT = process.env.OUT; const b = await chromium.launch();
for (const theme of ['dark', 'light']) {
  const { ctx, page } = await boot(b, VPS.D, theme, EVENTS.Brunch, { dpr: 3 }); await toPlan(page, VPS.D);
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.mouse.move(2, 2); await page.waitForTimeout(900);
  const r = await page.evaluate(() => { const e = [...document.querySelectorAll('.board[data-shell-view="plan"] .yp-row')].find((x) => /Hiring/.test(x.textContent) && x.getClientRects().length); const q = e.getBoundingClientRect(); return { x: q.x, y: q.y, w: q.width, h: q.height }; });
  await page.screenshot({ path: path.join(OUT, `tilecrop-${theme}.png`), clip: { x: r.x - 14, y: r.y - 14, width: r.w * 2 + 40, height: r.h + 28 } });
  await ctx.close();
}
await compose(b, path.join(OUT, 'tilecrop-dark.png'), path.join(OUT, 'tilecrop-light.png'), 'DARK tile (DPR 3)', 'LIGHT tile (DPR 3)', path.join(OUT, 'edgecompare-dark-light-tile.png'));
await b.close();
