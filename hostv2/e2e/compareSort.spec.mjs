// ─── ORDER THE KEPT FARES IN COMPARE (owner 12/13/2026, "go"): view-only, never hides or changes a fare ───
import { test, expect } from '@playwright/test';
import { settled, openSectionByName } from './fixtures.mjs';
import { tapTargets, noSideScroll } from './neuBoardMeasure.mjs';

test.use({ timezoneId: 'America/New_York', locale: 'en-US' });
const AT = '2026-12-13T20:42:00Z';
// five kept fares of mixed sources: three pasted with times, one found with times, one typed with none
const KEPT = [
  { airline: 'Frontier', total: 461, source: 'paste', site: 'Kayak', searchedAt: AT, offerId: 'k1', travelers: 1, listedTotal: 461, expiresAt: null, stops: 1, durationMin: 760, back: { stops: 2, durationMin: 784, departAt: 'T11:35:00', arriveAt: 'T00:39:00' }, departAt: 'T21:25:00', arriveAt: 'T10:05:00' },
  { airline: 'American Airlines', total: 670, source: 'paste', site: 'Kayak', searchedAt: AT, offerId: 'k2', travelers: 1, listedTotal: 670, expiresAt: null, stops: 1, durationMin: 379, back: { stops: 1, durationMin: 360, departAt: 'T17:15:00', arriveAt: 'T23:15:00' }, departAt: 'T06:00:00', arriveAt: 'T12:19:00' },
  { airline: 'United', total: 590, source: 'duffel', searchedAt: AT, offerId: 'o3', expiresAt: '2099-01-01T00:00:00Z', stops: 1, durationMin: 515, back: { stops: 1, durationMin: 512, departAt: '2027-03-18T05:48:00', arriveAt: '2027-03-18T15:20:00' }, departAt: '2027-03-13T06:10:00', arriveAt: '2027-03-13T13:45:00' },
  { airline: 'Flybondi', total: 500 },
  { airline: 'JetBlue', total: 933, source: 'paste', site: 'Skyscanner', searchedAt: AT, offerId: 'k5', travelers: 1, listedTotal: 933, expiresAt: null, stops: 0, durationMin: 360, back: { stops: 0, durationMin: 390, departAt: 'T08:00:00', arriveAt: 'T14:00:00' }, departAt: 'T08:00:00', arriveAt: 'T14:00:00' },
];
// the expected orders, computed from the seed with a plain implementation (not the app's): price rank + travel-time rank, etc.
const time = (o) => (o.durationMin > 0 && o.back && o.back.durationMin > 0 ? o.durationMin + o.back.durationMin : null);
const stopsOf = (o) => (Number.isInteger(o.stops) && o.back && Number.isInteger(o.back.stops) ? o.stops + o.back.stops : null);
const rank = (vals, v) => 1 + vals.filter((x) => x < v).length;
const names = (idxs) => idxs.map((i) => KEPT[i].airline);
const idx = KEPT.map((_, i) => i);
const totals = KEPT.map((o) => o.total); const times = KEPT.map(time); const known = times.filter((t) => t != null);
const big = Infinity;
const sum = (i) => (times[i] == null ? rank(totals, totals[i]) * 2 : rank(totals, totals[i]) + rank(known, times[i]));
const EXPECT = {
  suggested: [...idx].sort((a, b) => sum(a) - sum(b) || (stopsOf(KEPT[a]) ?? big) - (stopsOf(KEPT[b]) ?? big) || totals[a] - totals[b] || a - b),
  cheapest: [...idx].sort((a, b) => totals[a] - totals[b] || (times[a] ?? big) - (times[b] ?? big) || a - b),
  fastest: [...idx].sort((a, b) => (times[a] ?? big) - (times[b] ?? big) || totals[a] - totals[b] || a - b),
  stops: [...idx].sort((a, b) => (stopsOf(KEPT[a]) ?? big) - (stopsOf(KEPT[b]) ?? big) || totals[a] - totals[b] || a - b),
};
const TRIP = { id: 'c-cs', name: 'Anniversary in Cancún', type: 'Couples Trip', date: '2027-03-13', endDate: '2027-03-18',
  createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), venueCity: 'Cancún', venueState: '', venueCountry: 'MX',
  guestMode: 'count', guestEstimate: 2, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [],
  flights: { from: 'IAD', airports: [{ code: 'CUN', name: 'Cancún Intl' }], options: KEPT } };

async function open(page, w, h, trip = TRIP) {
  await page.setViewportSize({ width: w, height: h });
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((ev) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, trip);
  await page.goto('./?neu=1&noanalytics=1'); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  await openSectionByName(page, 'Bookings'); await page.waitForTimeout(800);
  return page.locator('[data-neu-flights]');
}
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events')).find((e) => e.id === 'c-cs'));
const shown = (fl) => fl.locator('[data-fare-row] .neu-fl-air').allInnerTexts().then((a) => a.map((t) => t.trim()));
const chip = (fl, k) => fl.locator('[data-compare-sort-key="' + k + '"]');

for (const [w, h] of [[390, 844], [1194, 834]]) {
  test(`each chip reorders the five kept fares from their own numbers, hides none, and saves nothing at ${w}x${h}`, async ({ page }) => {
    const fl = await open(page, w, h);
    await expect(fl).toHaveAttribute('data-flights-stage', 'compare');
    await expect(fl.locator('[data-compare-sort]')).toBeVisible();
    expect((await fl.locator('[data-compare-sort] button').allInnerTexts()).map((t) => t.split('\n')[0])).toEqual(['Suggested', 'Cheapest', 'Fastest', 'Fewest stops']);
    await expect(fl.locator('[data-compare-sort] [aria-pressed="true"]')).toHaveCount(0);            // no chip chosen: the order they were added
    expect(await shown(fl)).toEqual(KEPT.map((o) => o.airline));
    await expect(fl.locator('[data-compare-rank-reason]')).toHaveCount(0);
    const before = JSON.stringify((await saved(page)).flights.options);
    for (const k of ['cheapest', 'fastest', 'stops', 'suggested']) {
      await chip(fl, k).click(); await page.waitForTimeout(150);
      expect(await shown(fl), k).toEqual(names(EXPECT[k]));
      await expect(fl.locator('[data-fare-row]')).toHaveCount(5);                                      // none is hidden
      await expect(chip(fl, k)).toHaveAttribute('aria-pressed', 'true');
      await expect(fl.locator('[data-compare-sort] [aria-pressed="true"]')).toHaveCount(1);
    }
    // the reason lines: one per card, real numbers, no verdict words; the typed fare says "no times read"
    const reasons = await fl.locator('[data-compare-rank-reason]').allInnerTexts();
    expect(reasons).toHaveLength(5);
    for (const r of reasons) expect(r).not.toMatch(/best|recommended|top pick|score/i);
    const fly = fl.locator('[data-fare-row]').filter({ hasText: 'Flybondi' });
    await expect(fly.locator('[data-compare-rank-reason]')).toContainText('no times read');
    await expect(fl.locator('[data-fare-row]').filter({ hasText: 'JetBlue' }).locator('[data-compare-rank-reason]')).toContainText('of 5');
    // "Lowest total" stays on the cheapest fare whatever the order
    await expect(fl.locator('.neu-fl-chip')).toHaveCount(1);
    await expect(fl.locator('[data-fare-row]').filter({ hasText: 'Lowest total' })).toContainText('Frontier');
    expect(JSON.stringify((await saved(page)).flights.options)).toBe(before);                         // nothing was saved
    await tapTargets(page, '[data-neu-flights]'); await noSideScroll(page);
    // pressing the chosen chip again puts the added order back
    await chip(fl, 'suggested').click(); await page.waitForTimeout(150);
    expect(await shown(fl)).toEqual(KEPT.map((o) => o.airline));
  });
}

test('the chosen fare and its total do not change when the order does, and leaving Compare puts the order back', async ({ page }) => {
  const fl = await open(page, 390, 844);
  await fl.locator('[data-fare-row]').filter({ hasText: 'United' }).getByRole('button', { name: /^Use this one/ }).click(); await page.waitForTimeout(300);
  await fl.getByRole('button', { name: /^Undo/ }).click(); await page.waitForTimeout(300);
  await expect(fl).toHaveAttribute('data-flights-stage', 'compare');
  const flights0 = (await saved(page)).flights;
  await chip(fl, 'cheapest').click(); await page.waitForTimeout(150);
  await expect(fl.locator('[data-fare-row][data-chosen]')).toHaveCount(1);
  await expect(fl.locator('[data-fare-row][data-chosen]')).toContainText('United');
  const flights1 = (await saved(page)).flights;
  expect(flights1.totalCost).toBe(flights0.totalCost);
  expect(flights1.options).toEqual(flights0.options);
  // leave Compare and come back: the chips are unpressed and the cards are in the order added
  await fl.getByRole('button', { name: 'Find a fare' }).click(); await page.waitForTimeout(200);
  await fl.getByRole('button', { name: /^Compare these/ }).click(); await page.waitForTimeout(200);
  await expect(fl).toHaveAttribute('data-flights-stage', 'compare');
  await expect(fl.locator('[data-compare-sort] [aria-pressed="true"]')).toHaveCount(0);
  expect(await shown(fl)).toEqual(KEPT.map((o) => o.airline));
});

test('with two kept fares there is no chip row', async ({ page }) => {
  const fl = await open(page, 390, 844, { ...TRIP, flights: { ...TRIP.flights, options: KEPT.slice(0, 2) } });
  await expect(fl.locator('[data-fare-row]')).toHaveCount(2);
  await expect(fl.locator('[data-compare-sort]')).toHaveCount(0);
});
