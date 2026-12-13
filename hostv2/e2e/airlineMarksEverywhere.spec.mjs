// ─── THE AIRLINE TILE ON EVERY SURFACE THAT NAMES AN AIRLINE (owner 12/13/2026: "filters and logo icons for paste results and compare") ───
// A neutral IATA-code tile (no logo, nothing fetched) beside the airline name: Compare cards for pasted, found and typed fares,
// the expired card, the side list, the chosen panel, the not-chosen list, the found-fares results and the booked record.
import { test, expect } from '@playwright/test';
import { settled, openSectionByName } from './fixtures.mjs';
import { tapTargets, noSideScroll } from './neuBoardMeasure.mjs';

test.use({ timezoneId: 'America/New_York', locale: 'en-US' });
const AT = '2026-12-13T20:42:00Z';
const FAR = '2099-01-01T00:00:00Z';
const OPTIONS = [
  { airline: 'Frontier', total: 461, source: 'paste', site: 'Kayak', searchedAt: AT, offerId: 'p1', travelers: 1, listedTotal: 461, expiresAt: null },
  { airline: 'United', total: 590, source: 'duffel', searchedAt: AT, offerId: 'o-united', expiresAt: FAR, stops: 1, departAt: '2027-03-13T06:10:00', arriveAt: '2027-03-13T13:45:00', durationMin: 515 },
  { airline: 'Flybondi', total: 500 },                                                                                  // typed, an airline not in the table
  { airline: 'Delta', total: 640, source: 'duffel', searchedAt: AT, offerId: 'o-delta', expiresAt: '2020-01-01T00:00:00Z' },   // expired
];
const OFFERS = [
  { id: 'r-united', airline: 'United', departAt: '2027-03-13T06:10:00', arriveAt: '2027-03-13T13:45:00', stops: 1, durationMin: 515, total: 590, currency: 'USD', expiresAt: FAR },
  { id: 'r-delta', airline: 'Delta', departAt: '2027-03-13T07:05:00', arriveAt: '2027-03-13T09:20:00', stops: 0, durationMin: 195, total: 640, currency: 'USD', expiresAt: FAR },
  { id: 'r-jb', airline: 'JetBlue', departAt: '2027-03-13T08:30:00', arriveAt: '2027-03-13T10:50:00', stops: 0, durationMin: 200, total: 655, currency: 'USD', expiresAt: FAR },
];
const TRIP = { id: 'c-mk', name: 'Anniversary in Cancún', type: 'Couples Trip', date: '2027-03-13', endDate: '2027-03-18',
  createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), venueCity: 'Cancún', venueState: '', venueCountry: 'MX',
  guestMode: 'count', guestEstimate: 2, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [],
  flights: { from: 'IAD', airports: [{ code: 'CUN', name: 'Cancún Intl' }], options: OPTIONS } };

async function open(page, w, h, trip = TRIP) {
  await page.setViewportSize({ width: w, height: h });
  const outside = [];
  page.on('request', (r) => { const u = new URL(r.url()); if (!/^(localhost|127\.0\.0\.1)$/.test(u.hostname) && !/^(data|blob):/.test(r.url()) && u.hostname !== 'e2e-mock.invalid') outside.push(r.url()); });
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript(([ev, offers, at]) => {
    window.__ngwFindFares = () => Promise.resolve({ status: 'ok', searchedAt: at, offers });
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [trip, OFFERS, AT]);
  await page.goto('./?neu=1&noanalytics=1'); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  await openSectionByName(page, 'Bookings'); await page.waitForTimeout(800);
  outside.length = 0;   // the app's own fonts load at start-up; what is counted is what the surface under test asks for
  page.__outside = outside;
  return page.locator('[data-neu-flights]');
}
// the code is read from data-mark, not the text: an airline with a bundled logo draws an image, not letters
const marksOf = (loc) => loc.locator('[data-mark]').evaluateAll((els) => els.map((e) => e.getAttribute('data-mark')));

for (const [w, h] of [[390, 844], [1194, 834]]) {
  test(`Compare, the side list, the chosen panel and the booked record carry the tile at ${w}x${h}`, async ({ page }) => {
    const fl = await open(page, w, h);
    await expect(fl).toHaveAttribute('data-flights-stage', 'compare');
    const rows = fl.locator('[data-fare-row]');
    await expect(rows).toHaveCount(4);
    // pasted (Frontier), found (United), typed with an unknown airline (Flybondi), and an expired found fare (Delta)
    const got = [];
    for (let i = 0; i < 4; i += 1) got.push([(await rows.nth(i).locator('.neu-fl-air').innerText()).trim(), await marksOf(rows.nth(i))]);
    expect(got).toEqual([['Frontier', ['F9']], ['United', ['UA']], ['Flybondi', ['F']], ['Delta', ['DL']]]);
    await expect(rows.nth(2).locator('[data-mark]')).toHaveAttribute('data-mark-known', 'no');
    await expect(fl.locator('[data-expired]')).toHaveCount(1);
    await expect(rows.nth(3)).toHaveAttribute('data-expired', 'true');
    // the tile is decorative and the name is still written beside it
    await expect(rows.first().locator('[data-airline-marks]')).toHaveAttribute('aria-hidden', 'true');
    // "What choosing changes": one row per fare that can still be chosen, each with its tile
    const changes = fl.locator('[data-flights-changes] .neu-fl-change');
    await expect(changes).toHaveCount(3);
    expect(await Promise.all([0, 1, 2].map((i) => marksOf(changes.nth(i))))).toEqual([['F9'], ['UA'], ['F']]);
    await tapTargets(page, '[data-neu-flights]'); await noSideScroll(page);
    expect(page.__outside).toEqual([]);                                  // Compare makes no request to anyone but the app
    // choose United: the chosen panel and the not-chosen list carry tiles
    await rows.nth(1).getByRole('button', { name: /^Use this one/ }).click(); await page.waitForTimeout(300);
    await expect(fl).toHaveAttribute('data-flights-stage', 'choose');
    expect(await marksOf(fl.locator('[data-flights-chosen]'))).toEqual(['UA']);
    const others = fl.locator('[data-not-chosen]');
    expect(await Promise.all([0, 1, 2].map((i) => marksOf(others.nth(i))))).toEqual([['F9'], ['F'], ['DL']]);
    expect(page.__outside).toEqual([]);
    // booked
    await fl.getByRole('button', { name: /^I booked it/ }).click(); await page.waitForTimeout(300);
    expect(await marksOf(fl.locator('[data-flights-booked] dl'))).toEqual(['UA']);
    expect(page.__outside).toEqual([]);
  });
}

test('the Find stage list and the found-fares results carry the tile', async ({ page }) => {
  const fl = await open(page, 390, 844, { ...TRIP, flights: { ...TRIP.flights, options: OPTIONS.slice(0, 3) } });
  await fl.getByRole('button', { name: 'Find a fare' }).click(); await page.waitForTimeout(300);
  await expect(fl).toHaveAttribute('data-flights-stage', 'find');
  expect(await Promise.all([0, 1, 2].map((i) => marksOf(fl.locator('[data-fare-row]').nth(i))))).toEqual([['F9'], ['UA'], ['F']]);
  await fl.locator('[data-find-fares]').click(); await page.waitForTimeout(500);
  await expect(fl).toHaveAttribute('data-flights-stage', 'results');
  const offers = fl.locator('[data-offer]');
  await expect(offers).toHaveCount(3);
  expect(await Promise.all([0, 1, 2].map((i) => marksOf(offers.nth(i))))).toEqual([['UA'], ['DL'], ['B6']]);
  await tapTargets(page, '[data-neu-flights]'); await noSideScroll(page);
  expect(page.__outside).toEqual([]);
});
