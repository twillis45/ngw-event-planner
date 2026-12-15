// The canvas board's own edges, for darkEdgesAreCrisp to compare with: YP1-D's raised "Hiring" tile (r 20, the same tile the Plan page draws), top-right
// corner crop at device scale 2 and 4 into review-artifacts/dark-edges/board/, and the same edge profiles the build is measured with ("BOARDEDGE {json}").
import { test } from '@playwright/test';
import fs from 'node:fs';
import { boardHtml } from './boardKit.mjs';
import { PNG, profile, edgeStats } from './edgeKit.mjs';
test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
const OUT = new URL('../review-artifacts/dark-edges/board/', import.meta.url).pathname; fs.mkdirSync(OUT, { recursive: true });
for (const theme of ['light', 'dark']) for (const dpr of [1, 2, 4]) {
  test(`board edges ${theme} x${dpr}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: dpr }); const page = await ctx.newPage();
    await page.route('**/*', (r) => r.abort()); await page.setContent(boardHtml('YP1-D', theme), { waitUntil: 'domcontentloaded' });
    const el = page.locator('a.rz[style*="height:74px"]').nth(1); await el.scrollIntoViewIfNeeded(); const b = await el.boundingBox(); const R = 20;
    const pad = 14, x0 = Math.max(0, b.x - pad), y0 = Math.max(0, b.y - pad);
    const png = PNG.sync.read(await page.screenshot({ clip: { x: x0, y: y0, width: b.width + 2 * pad, height: b.height + 2 * pad } }));
    const D = (x, y) => [(x - x0) * dpr, (y - y0) * dpr]; const cx = b.x + b.width / 2, cy = b.y + b.height / 2, right = b.x + b.width;
    const rays = { top: [cx, b.y, 0, -1], bottom: [cx, b.y + b.height, 0, 1], left: [b.x, cy, -1, 0], right: [right, cy, 1, 0], topRight: [right - R + R * Math.SQRT1_2, b.y + R - R * Math.SQRT1_2, Math.SQRT1_2, -Math.SQRT1_2] };
    const e = {}; for (const [k, [ex, ey, dx, dy]] of Object.entries(rays)) { const [ox, oy] = D(ex, ey); e[k] = edgeStats(profile(png, ox, oy, dx, dy, dpr), dpr); }
    console.log('BOARDEDGE ' + JSON.stringify({ theme, dpr, edges: e }));
    if (dpr > 1) fs.writeFileSync(OUT + `${theme}-1440-x${dpr}-planTile-topright.png`, await page.screenshot({ clip: { x: right - 28, y: b.y - 12, width: 40, height: 40 } }));
    await ctx.close();
  });
}
