// Renders canvas board files (fetched from the design canvas, served beside its dc-runtime.js as support.js) headless.
// usage: BOARDS_DIR=<dir> OUT=<dir> node renderBoards.mjs YP1-D:1440x900 YP1-IL:1180x820 ...
import { chromium } from '@playwright/test';
import path from 'node:path';
const dir = process.env.BOARDS_DIR, out = process.env.OUT;
const b = await chromium.launch();
for (const a of process.argv.slice(2)) {
  const [id, sz] = a.split(':'); const [w, h] = sz.split('x').map(Number);
  const ctx = await b.newContext({ viewport: { width: w, height: h } }); const p = await ctx.newPage();
  await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await p.goto('file://' + path.join(dir, id + '.dc.html')); await p.waitForTimeout(1500);
  await p.screenshot({ path: path.join(out, 'board-' + id + '.png') });
  console.log(id, await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]));
  await ctx.close();
}
await b.close();
