// ─── THE DAY'S MORNING, SEEDED (?neu=1; canvas TD4 "The Day · morning") ─────────────────────────────────────────
// A made-up Cookout on the day, the browser clock fixed at 2:23 AM (before doors, 3 PM), rain mocked at the
// weather endpoints (never a live call). Shared by the morning audit/capture and theMorningIsRebuilt.
import { settled } from './fixtures.mjs';

export const TODAY = '2026-12-16';
export const EV = {
  id: 'e2e-morning', name: 'Test - Cookout (day of)', type: 'Cookout', honoree: 'Todd', createdAt: '2026-11-20', date: TODAY,
  startTime: '15:00', startTimeSource: 'host', venue: 'The back yard', venueAddress: '12 Oak Ln, Springfield, VA 22150',
  venueCity: 'Washington', venueState: 'DC', indoorOutdoor: 'outdoor', guestMode: 'count', guestCount: 40, guestEstimate: 40, guestCountSource: 'host',
  guests: [], vendors: [], budget: [], timeline: [],
};
export const SKY = { pop: 1, weather: [{ main: 'Rain', description: 'light rain', icon: '10d' }], temp: { min: 42, max: 48 } };

export const bootMorning = async (page, vp, { theme = 'dark', at = TODAY + 'T02:23:00', event = EV, sky = SKY } = {}) => {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.clock.setFixedTime(new Date(at));
  const noon = new Date(TODAY + 'T12:00:00');
  await page.route('**/api/weather/geocode**', (r) => r.fulfill({ json: { result: { lat: 38.9, lon: -77.04 } } }));
  await page.route('**/api/weather/onecall**', (r) => r.fulfill({ json: { timezone_offset: -noon.getTimezoneOffset() * 60, hourly: [],
    daily: [{ dt: Math.floor(noon.getTime() / 1000), ...sky }] } }));
  await page.addInitScript(([e, th]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-theme', th);
  }, [event, theme]);
  await page.goto('?elegant=1&neu=1&theme=' + theme); await settled(page);
  await page.waitForTimeout(500);
};
