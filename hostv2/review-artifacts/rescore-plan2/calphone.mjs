import { chromium } from '@playwright/test';
import fs from 'node:fs'; import path from 'node:path';
import { boot, toPlan, tile, VPS } from './capture.mjs';
import { CAL } from './capture.mjs';
const OUT = process.env.OUT; const b = await chromium.launch(); const res = {};
for (const theme of ['dark', 'light']) for (const [vn, vp] of [['P', VPS.P], ['P360', VPS.P360], ['P481', { width: 481, height: 844 }]]) {
  const ev = JSON.parse(JSON.stringify(CAL));
  const { ctx, page } = await boot(b, vp, theme, ev); await toPlan(page, vp); await tile(page, 'Calendar').click(); await page.waitForTimeout(1000); await page.getByRole('button', { name: /Show the month/ }).click().catch(() => {}); await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(OUT, `calp-${theme}-${vn}-a.png`) });
  const info = await page.evaluate(() => { const vis = (e) => e.getClientRects().length > 0; const dots = [...document.querySelectorAll('.cal-dots')].filter(vis); const k = document.querySelector('[data-neu-cal-key]');
    return { nDots: dots.length, clipped: dots.filter((d) => d.scrollWidth > d.clientWidth + 1).length, plus: dots.filter((d) => /\+/.test(d.textContent)).length, legend: k ? Math.round(k.getBoundingClientRect().height) : null, ovX: document.documentElement.scrollWidth > innerWidth + 1, url: location.hash + location.search }; });
  res[`${theme}-${vn}`] = info; await ctx.close();
}
fs.writeFileSync(path.join(OUT, 'measure-calphone.json'), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res)); await b.close();
