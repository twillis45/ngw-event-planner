// RESCORE-MISC probe (not a product spec): walk 45 Tab presses on the iPad portrait Compare screen and SAVE every stop,
// to tell a duplicate Back control from a Tab cycle that wraps. RM_OUT=<abs dir>.
import fs from 'node:fs';
import { test } from './fixtures.mjs';
import { boot, KEPT4, withOptions, IPAD_P } from './flightsBuildKit.mjs';
test.use({ hasTouch: true });
test('probe: tab stops on iPad portrait Compare', async ({ page }) => {
  await boot(page, { ...IPAD_P, trip: withOptions(KEPT4) }); await page.waitForTimeout(300);
  await page.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); }); await page.mouse.click(2, 2).catch(() => {});
  const stops = [];
  for (let i = 0; i < 45; i++) {
    await page.keyboard.press('Tab');
    stops.push(await page.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return null; const r = a.getBoundingClientRect();
      return { who: (a.getAttribute('aria-label') || a.textContent || a.tagName).trim().replace(/\s+/g, ' ').slice(0, 30), cls: a.className.toString().slice(0, 30), x: Math.round(r.x), y: Math.round(r.y), inMain: !!a.closest('main.view') }; }));
  }
  const total = await page.evaluate(() => [...document.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')].filter((e) => e.tabIndex >= 0 && e.getBoundingClientRect().width > 0).length);
  fs.writeFileSync((process.env.RM_OUT || '/tmp') + '/tab-probe.json', JSON.stringify({ total, stops }, null, 1));
});
