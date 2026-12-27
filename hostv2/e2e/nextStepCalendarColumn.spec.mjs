// Next step's Calendar column is the iPad rail (sz.railIL) below 1280 and the desktop rail (sz.railD) from 1280. Its own viewports.
// A selector gained weight on the desktop rule and not on its 1279 override, so the desktop width showed at 1024 to 1279 (12/26/2026).
import fs from 'node:fs';
import { test, expect, settled, dateIn } from './fixtures.mjs';

const SZ = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8')).size;
const EV = { id: 'ns-col', name: 'Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(30), startTime: '15:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', guestMode: 'list', guestEstimate: 8, guests: [], vendors: [], budget: [], timeline: [] };

for (const [w, h, key] of [[1024, 768, 'railIL'], [1180, 820, 'railIL'], [1279, 800, 'railIL'], [1280, 800, 'railD']]) test(`Next step's Calendar column is size.${key} at ${w}x${h}`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    sessionStorage.setItem('ngw-neu-calm-seen', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1&neu=1&theme=dark'); await settled(page);
  const col = await page.locator('.board[data-shell-view="next"] > #neu-vp-rail').evaluate((e) => e.getBoundingClientRect().width);
  expect(Math.round(col)).toBe(SZ[key]);
});
