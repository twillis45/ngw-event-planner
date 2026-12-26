// ─── THE PULL HANDLE STAYS IN THE FIRST VIEWPORT UNDER A WEATHER ALERT (owner 12/26/2026, ruling 7) ─────────────
// boardMatrix's fold peek passed or failed by the day it ran: the alert names the event's weekday, a longer name wraps it
// to two lines, and the first screen's fixed reserve let the handle slide past the fold (793 to 795 in a 768 window).
// Here the clock is pinned to a day whose alert wraps, so the answer does not change with the calendar. Made-up data.
import { test, expect, settled } from './fixtures.mjs';
import { stageWeather } from './weatherStage.mjs';

const NOW = '2026-12-26T10:00:00';   // a Saturday; the event, two days on, is a Monday: "Rain forecast for Monday (your event day), …"
const EVENT_DAY = '2026-12-28';

test('the alert wraps to two lines and the handle is still in the first viewport, 1024x768', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.clock.setFixedTime(new Date(NOW));
  await stageWeather(page, EVENT_DAY);
  await page.addInitScript((date) => {
    localStorage.setItem('ngw-hostv2-last-event', 'test-two-days');
    localStorage.setItem('ngw-hostv2-patch-test-two-days', JSON.stringify({ date, venue: 'The Ironwood Room', venueCity: 'Annapolis, MD' }));
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EVENT_DAY);
  await page.goto('?elegant=1&shell=old');   // the pull handle is the old shell's fold (#417), as boardMatrix boots it
  await settled(page);
  const line = page.locator('.wxpill .wx-line');
  await expect(line).toContainText('Monday');
  expect(await line.evaluate((el) => el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).fontSize)), 'the alert is two lines here, or this proves nothing').toBeGreaterThan(2);
  const grab = page.locator('.efold-grab').first();
  await expect.poll(() => grab.evaluate((el) => el.getBoundingClientRect().bottom - innerHeight), { message: 'the handle ends inside the window' }).toBeLessThanOrEqual(0);
});
