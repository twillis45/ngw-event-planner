// A capture tool, not a check: skips unless DM_SBS=1. Composes BOARD (canvas TD4, dark only) | BUILT before [| BUILT after] from the audit shots
// (review-artifacts/day-morning/shot-<tag>-dark-<w>.png, written by _dayMorningAudit.spec.mjs). usage: DM_SBS=1 DM_TAGS=before,after
import fs from 'node:fs';
import { test } from './fixtures.mjs';
test.skip(!process.env.DM_SBS, 'a capture tool: set DM_SBS=1');
const OUT = new URL('../review-artifacts/day-morning/', import.meta.url).pathname;
const TAGS = (process.env.DM_TAGS || 'before').split(',');
for (const w of [1440, 390]) test(`side by side BOARD | BUILT dark ${w}`, async ({ page, browser }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('file://' + OUT + 'boards/TD4.dc.html'); await page.waitForTimeout(600);
  const frame = page.locator('x-dc > div').first();
  const board = (await frame.screenshot()).toString('base64');
  const cols = ['BOARD (TD4, 390 frame)', ...TAGS.map((t) => 'BUILT ' + t + ' ' + w)];
  const imgs = [board, ...TAGS.map((t) => fs.readFileSync(`${OUT}shot-${t}-dark-${w}.png`).toString('base64'))];
  const html = `<body style="margin:0;background:#0C0C0C;color:#E8EAED;font:600 20px system-ui"><table style="border-collapse:collapse;margin:16px"><tr>${cols.map((c) => `<th style="padding:8px 16px">${c}</th>`).join('')}</tr>
    <tr>${imgs.map((i) => `<td style="vertical-align:top;padding:8px 16px"><img style="max-width:${w === 1440 ? 1000 : 390}px;display:block" src="data:image/png;base64,${i}"></td>`).join('')}</tr></table></body>`;
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 } }); const p2 = await ctx.newPage(); await p2.setContent(html);
  await p2.locator('table').screenshot({ path: `${OUT}sbs-${TAGS.join('-')}-dark-${w}.png` }); await ctx.close();
});
