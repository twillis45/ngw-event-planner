// Capture for the weather-pill side by side (owner 12/16/2026). Not a gate: it skips unless WXPILL_TAG is set.
//   WXPILL_TAG=before|after  WXPILL_OUT=<absolute dir>  (run once per build; the "after" run also writes the composites)
// The design canvas has no board that draws the pill (WX1/WX2 are the glyph boards only), so the composite is BUILT before | BUILT after.
import { test, settled, dateIn } from './fixtures.mjs';
import fs from 'node:fs';
import path from 'node:path';

const TAG = process.env.WXPILL_TAG;
const OUT = process.env.WXPILL_OUT || new URL('../review-artifacts/wx-pill/', import.meta.url).pathname;
const ISO = dateIn(3);
const EV = { id: 'wx-pill', name: 'Dana and Chris', type: 'Wedding', date: ISO, startTime: '16:00', startTimeSource: 'host',
  createdAt: new Date(Date.now() - 40 * 864e5).toISOString(), venue: 'Meadow Barn', venueCity: 'Frederick', venueState: 'MD', indoorOutdoor: 'outdoor',
  guestMode: 'count', guestCount: 80, guests: [], vendors: [], budget: [], timeline: [] };
const SHOTS = [['1440', 1440, 900], ['390', 390, 844]];

test.skip(!TAG, 'capture only: set WXPILL_TAG');

for (const [name, w, h] of SHOTS) for (const theme of ['dark', 'light']) {
  test(`capture ${TAG} ${name} ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    const noon = new Date(ISO + 'T12:00:00');
    await page.route('**/api/weather/geocode**', (r) => r.fulfill({ json: { result: { lat: 39.4, lon: -77.4 } } }));
    await page.route('**/api/weather/onecall**', (r) => r.fulfill({ json: { timezone_offset: -noon.getTimezoneOffset() * 60, hourly: [],
      daily: [{ dt: Math.floor(noon.getTime() / 1000), pop: 0.8, weather: [{ main: 'Rain', description: 'moderate rain', icon: '10d' }], temp: { min: 48, max: 57 } }] } }));
    await page.addInitScript((e) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, EV);
    await page.goto(`?elegant=1&theme=${theme}`);
    await settled(page);
    await page.locator('.wxpill').first().waitFor();
    await page.waitForTimeout(600);
    fs.mkdirSync(OUT, { recursive: true });
    await page.screenshot({ path: path.join(OUT, `${TAG}-${name}-${theme}.png`) });
    // the composite, once both sides exist
    const a = path.join(OUT, `before-${name}-${theme}.png`), b = path.join(OUT, `after-${name}-${theme}.png`);
    if (TAG === 'after' && fs.existsSync(a) && fs.existsSync(b)) {
      const img = (p) => 'data:image/png;base64,' + fs.readFileSync(p).toString('base64');
      const c = await page.context().newPage();
      await c.setViewportSize({ width: w * 2 + 60, height: h + 70 });
      await c.setContent(`<body style="margin:0;background:#888;font:600 18px system-ui;display:flex;gap:20px;padding:20px;flex-wrap:nowrap"><div>BOARD: none draws the pill (WX1/WX2 are glyphs)<br>BUILT before<br><img src="${img(a)}"></div><div><br>BUILT after<br><img src="${img(b)}"></div></body>`);
      await c.screenshot({ path: path.join(OUT, `composite-${name}-${theme}.png`) });
      await c.close();
    }
  });
}
