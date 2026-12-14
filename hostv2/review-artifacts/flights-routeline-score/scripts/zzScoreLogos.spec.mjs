// Every bundled airline logo on the real card ground, 4x, dark and light (reviewer 12/14/2026). OUT, TAG env.
import { test } from '@playwright/test';
import fs from 'fs'; import path from 'path';
import { boot, KEPT4, withOptions, DESKTOP } from './flightsBuildKit.mjs';
const OUT = process.env.OUT, TAG = process.env.TAG;
test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
test.use({ deviceScaleFactor: 4 });
const man = JSON.parse(fs.readFileSync(path.join('public', 'airline-logos', 'manifest.json'), 'utf8'));
for (const theme of ['dark', 'light']) test(`${TAG} logos ${theme}`, async ({ page }) => {
  await boot(page, { ...DESKTOP, trip: withOptions(KEPT4), theme }); await page.waitForTimeout(400);
  const meta = await page.evaluate(({ entries }) => {
    const fl = document.querySelector('[data-neu-flights]'); const wrap = document.createElement('div'); wrap.id = 'rls-grid';
    wrap.style.cssText = 'position:fixed;left:0;top:0;width:1420px;height:900px;z-index:99999;padding:20px;display:grid;grid-template-columns:repeat(14,80px);gap:14px 20px;align-content:start;overflow:hidden';
    const bg = (() => { let e = document.querySelector('[data-fare-row]'); for (; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (c && !/rgba\(0, 0, 0, 0\)/.test(c)) return c; } return '#000'; })();
    wrap.style.background = bg; const row = document.querySelector('[data-fare-row]'); const rcs = getComputedStyle(row);
    const cells = entries.map((e) => { const c = document.createElement('div'); c.className = 'neu-fl-card'; c.style.cssText = 'display:flex;align-items:center;justify-content:center;padding:6px;background:transparent;box-shadow:none;border:0';
      const t = document.createElement('span'); t.className = 'neu-fl-mark has-logo' + (e.variant === 'logo' ? ' is-wide' : ''); const img = document.createElement('img'); img.src = './airline-logos/' + e.slug + '.svg'; img.alt = ''; t.appendChild(img); c.appendChild(t); wrap.appendChild(c); return t; });
    (fl.closest('[data-neu]') || document.body).appendChild(wrap);
    return { bg, cardBg: rcs.backgroundColor };
  }, { entries: man.entries });
  await page.waitForFunction(() => [...document.querySelectorAll('#rls-grid img')].every((i) => i.complete), null, { timeout: 15000 });
  await page.waitForTimeout(500);
  const tiles = await page.evaluate(() => [...document.querySelectorAll('#rls-grid .neu-fl-mark')].map((t, i) => { const r = t.getBoundingClientRect(); const cs = getComputedStyle(t); return { i, x: r.x, y: r.y, w: r.width, h: r.height, bg: cs.backgroundColor, bgi: cs.backgroundImage, shadow: cs.boxShadow, border: cs.borderTopWidth + ' ' + cs.borderTopColor, imgW: t.querySelector('img').getBoundingClientRect().width, imgH: t.querySelector('img').getBoundingClientRect().height, ok: t.querySelector('img').naturalWidth > 0 }; }));
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, `logos-${TAG}-${theme}.json`), JSON.stringify({ meta, entries: man.entries, tiles }, null, 1));
  const cols = 12; const rowsN = Math.ceil(man.entries.length / cols);
  await page.screenshot({ path: path.join(OUT, `logos-${TAG}-${theme}.png`), clip: { x: 0, y: 0, width: 1420, height: 900 } });
});
