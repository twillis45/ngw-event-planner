import { test, expect } from './fixtures.mjs';
import fs from 'node:fs';
const ROOT = process.env.LA2_ROOT || '/private/tmp/claude-501/s/510490168880/scratchpad/r2/out';
test.use({ viewport: { width: 1180, height: 820 }, hasTouch: true });
test('looking stage: rotate and back, can the bottom be reached', async ({ page }) => {
  test.setTimeout(120000); const out = [];
  await page.clock.setFixedTime(new Date('2026-12-14T12:00:00'));
  await page.goto('./?elegant=1&neu=1'); await page.getByRole('button', { name: 'Start my event' }).first().click();
  await page.getByPlaceholder(/crab feast/i).first().fill('Girls trip to Nashville March 6-9 for 8'); await page.getByRole('button', { name: /^Put my plan together$/ }).click();
  await expect(page.getByRole('button', { name: /^Open your plan$/ })).toBeVisible({ timeout: 25000 });
  await page.goto('./?demo=lodging&neu=1'); await page.waitForTimeout(1500); await page.getByRole('button', { name: /Use this town/i }).first().click(); await page.waitForTimeout(1500);
  const m = (label) => page.evaluate((label) => {
    const vis = [...document.querySelectorAll('button,a[href],input,select,textarea')].filter((e) => e.getClientRects().length); const el = vis[vis.length - 1];
    const sc = document.scrollingElement; const lm = document.querySelector('.lc-main');
    const scrollers = [...document.querySelectorAll('body *')].filter((e) => { const cs = getComputedStyle(e); return /auto|scroll/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 2; }).map((e) => e.tagName + '.' + String(e.className).slice(0, 30) + ' sh=' + e.scrollHeight + ' ch=' + e.clientHeight);
    window.scrollTo(0, 99999); const r1 = el.getBoundingClientRect();
    return { label, ih: innerHeight, docScrollH: sc.scrollHeight, docClientH: sc.clientHeight, htmlOv: getComputedStyle(document.documentElement).overflowY, bodyOv: getComputedStyle(document.body).overflowY, bodyH: Math.round(document.body.getBoundingClientRect().height),
      lcMainH: lm ? Math.round(lm.getBoundingClientRect().height) : null, scrollers, lastControl: (el.innerText || el.getAttribute('aria-label') || el.tagName).slice(0, 40), lastBottomAfterScrollTo: Math.round(r1.bottom), scrollYAfter: Math.round(scrollY) };
  }, label);
  out.push(await m('land initial')); await page.screenshot({ path: `${ROOT}/rotprobe-1-land.png` });
  await page.setViewportSize({ width: 820, height: 1180 }); await page.waitForTimeout(700); out.push(await m('portrait')); await page.screenshot({ path: `${ROOT}/rotprobe-2-port.png` });
  await page.setViewportSize({ width: 1180, height: 820 }); await page.waitForTimeout(700); out.push(await m('land again')); await page.screenshot({ path: `${ROOT}/rotprobe-3-land-again.png` });
  await page.reload(); await page.waitForTimeout(1500); out.push(await m('land after reload (control)'));
  fs.writeFileSync(`${ROOT}/data/rotprobe.json`, JSON.stringify(out, null, 1));
});
