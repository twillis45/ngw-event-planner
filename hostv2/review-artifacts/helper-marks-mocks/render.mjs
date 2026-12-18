// Renders board.html to PNGs and measures the marks. usage: zsh hostv2/scripts/pwslot.sh node hostv2/review-artifacts/helper-marks-mocks/render.mjs
import path from 'node:path'; import fs from 'node:fs'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const url = (p) => pathToFileURL(path.join(HERE, 'board.html')).href + '?' + new URLSearchParams(p);
const browser = await chromium.launch();
const out = {};
for (const theme of ['dark', 'light']) for (const vp of [390, 820]) {
  const ctx = await browser.newContext({ viewport: { width: vp === 390 ? 1640 : 1740, height: 1000 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto(url({ vp, theme, opt: 'both' })); await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(HERE, `board-${vp}-${theme}.png`), fullPage: true });
  for (const el of await page.$$('.screen')) {
    const id = await el.getAttribute('data-id');
    await el.screenshot({ path: path.join(HERE, `opt${id.split('-')[0]}-${vp}-${theme}-${id.split('-').slice(1).join('-')}.png`) });
  }
  out[`${vp}-${theme}`] = await page.evaluate(() => {
    const cs = (e, p) => getComputedStyle(e)[p];
    const px = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]; };
    const res = { smallestText: 1e9, smallestTextEl: '', marks: [], controls: [] };
    for (const e of document.querySelectorAll('.screen *')) {
      if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
      const f = parseFloat(cs(e, 'fontSize')); if (f < res.smallestText) { res.smallestText = f; res.smallestTextEl = e.className + ':' + e.textContent.trim().slice(0, 24); }
    }
    for (const e of document.querySelectorAll('.mark')) { const r = px(e); res.marks.push({ size: r, color: cs(e, 'color') }); }
    for (const e of document.querySelectorAll('.hkey,.htog,.stk .key.hk,.find,.key,.row,.seg span,.nrow')) res.controls.push({ cls: e.className, h: px(e)[1] });
    res.minControlHeight = Math.min(...res.controls.map((c) => c.h)); res.marks = res.marks.slice(0, 1);
    res.controls = undefined; return res;
  });
  await ctx.close();
}
await browser.close();
fs.writeFileSync(path.join(HERE, 'measurements.json'), JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 1));
