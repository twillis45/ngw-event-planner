// ─── THE FLIGHTS, ONE STAGE AT A TIME (canvas FLC1–FLC11, FLC3-D, FLC4-D, FLC3-IP; ?neu=1; owner 12/13/2026) ───
// Opens each stage in a real browser and checks its distinctive copy and structure, the saved fare record, the Flights
// line in Your money, and (measured, not looked at) tap targets, sideways scroll and where the side panel appears.
// The fare service is a FAKE injected by the e2e build only (window.__ngwFindFares); nothing real is called.
import { test, expect } from '@playwright/test';
import { settled, openSectionByName } from './fixtures.mjs';
import { tapTargets, noSideScroll, inkAndLight } from './neuBoardMeasure.mjs';

test.use({ timezoneId: 'America/New_York', locale: 'en-US' });

const AT = '2026-12-13T20:42:00Z'; // 3:42 PM in New York
const OFFERS = [
  { id: 'o-united', airline: 'United', departAt: '2027-03-13T06:10:00', arriveAt: '2027-03-13T13:45:00', stops: 1, durationMin: 515, back: { departAt: '2027-03-18T05:48:00', arriveAt: '2027-03-18T15:20:00', stops: 1, durationMin: 512 }, total: 590, currency: 'USD', expiresAt: '2099-01-01T00:00:00Z' },
  { id: 'o-delta', airline: 'Delta', departAt: '2027-03-13T07:05:00', arriveAt: '2027-03-13T09:20:00', stops: 0, durationMin: 195, back: { departAt: '2027-03-18T13:09:00', arriveAt: '2027-03-18T17:38:00', stops: 0, durationMin: 209 }, total: 640, currency: 'USD', expiresAt: '2099-01-01T00:00:00Z' },
  { id: 'o-jb', airline: 'JetBlue', departAt: '2027-03-13T08:30:00', arriveAt: '2027-03-13T10:50:00', stops: 0, durationMin: 200, total: 655, currency: 'USD', expiresAt: '2099-01-01T00:00:00Z' },
];
const TRIP = { id: 'c-fl', name: 'Anniversary in Cancún', type: 'Couples Trip', date: '2027-03-13', endDate: '2027-03-18',
  createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), venueCity: 'Cancún', venueState: '', venueCountry: 'MX',
  guestMode: 'count', guestEstimate: 2, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [],
  flights: { from: 'IAD', airports: [{ code: 'CUN', name: 'Cancún Intl' }] } };

// fake: null (no service configured) or { mode: 'ok'|'none'|'unreachable'|'hang' }
async function open(page, w, h, trip = TRIP, fake = null) {
  await page.setViewportSize({ width: w, height: h });
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript(([ev, fk, offers, at]) => {
    if (fk) {
      window.__fareCalls = [];
      if (fk.testMode) window.__ngwFareMode = 'test';
      window.__ngwFindFares = (s) => {
        window.__fareCalls.push(s);
        if (fk.mode === 'ok') return Promise.resolve({ status: 'ok', searchedAt: at, offers });
        if (fk.mode === 'none') return Promise.resolve({ status: 'none', searchedAt: at, offers: [] });
        if (fk.mode === 'unreachable') return Promise.reject(new Error('down'));
        if (fk.mode === 'refused') return Promise.resolve({ status: 'unreachable', searchedAt: null, offers: [], reason: 'http_403:authentication_error:insufficient_permissions' });
        return new Promise((res) => { window.__release = () => res({ status: 'ok', searchedAt: at, offers }); });
      };
    }
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [trip, fake, OFFERS, AT]);
  await page.goto('./?neu=1&noanalytics=1'); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  await openSectionByName(page, 'Bookings'); await page.waitForTimeout(800);
  return page.locator('[data-neu-flights]');
}
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events')).find((e) => e.id === 'c-fl'));
const stage = (fl) => fl.getAttribute('data-flights-stage');

test('FLC6: with no airport the stage says nothing is searched, and asks for one', async ({ page }) => {
  const fl = await open(page, 390, 844, { ...TRIP, flights: {} });
  await expect(fl).toHaveAttribute('data-flights-stage', 'empty');
  const t = await fl.innerText();
  expect(t).toMatch(/Nothing to search yet/);
  expect(t).toMatch(/Add where you.re flying from/);
  expect(t).toMatch(/We don.t guess either one/);
  expect(t).toMatch(/1 of 5/);
  await expect(fl.locator('[data-find-fares]')).toHaveCount(0);
  await tapTargets(page, '[data-neu-flights]');
});

test('FLC1: with no fare service the Find stage has search choices and paste, and NO Find fares key', async ({ page }) => {
  const fl = await open(page, 390, 844);
  await expect(fl).toHaveAttribute('data-flights-stage', 'find');
  const t = await fl.innerText();
  expect(t).toMatch(/Go look/); expect(t).toMatch(/Read from your plan/);
  expect(t).toMatch(/IAD → CUN, Mar 13–Mar 18, for 2\./);
  expect(t).toMatch(/None yet\. Found fares and totals you type show here\./);
  expect(t).toMatch(/A fare you find there, you type in\./);
  expect(t).not.toMatch(/Find fares|Duffel/);
  await expect(fl.locator('[data-find-fares]')).toHaveCount(0);
  expect(await fl.locator('[data-flight-choice]').evaluateAll((els) => els.map((e) => e.getAttribute('data-flight-choice')))).toEqual(['Google Flights', 'Kayak', 'Skyscanner']);
  await expect(fl.getByLabel('Paste a flight link')).toBeVisible();
  await tapTargets(page, '[data-neu-flights]'); await noSideScroll(page);
});

test('FLC1: with a fare service the key is drawn, says who it asks, and starts nothing until tapped', async ({ page }) => {
  const fl = await open(page, 390, 844, TRIP, { mode: 'ok' });
  await expect(fl.locator('[data-find-fares]')).toBeVisible();
  expect(await fl.innerText()).toMatch(/Starts only when you tap it\. Asks Duffel, a licensed fare service\./);
  expect(await page.evaluate(() => window.__fareCalls.length)).toBe(0);
  await tapTargets(page, '[data-neu-flights]');
});

test('FLC7 to FLC5: search, results lowest first, compare, choose one, book, add a code', async ({ page }) => {
  const fl = await open(page, 390, 844, TRIP, { mode: 'hang' });
  await fl.locator('[data-find-fares]').click();
  await expect(fl).toHaveAttribute('data-flights-stage', 'searching');       // FLC7
  let t = await fl.innerText();
  expect(t).toMatch(/Asking Duffel/); expect(t).toMatch(/Started \d{1,2}:\d{2} [AP]M\. Nothing is listed until the service answers\. You can stop at any time\./);
  expect(t).toMatch(/Rather not wait/);
  expect(await page.evaluate(() => window.__fareCalls[0])).toEqual({ from: 'IAD', to: 'CUN', depart: '2027-03-13', back: '2027-03-18', travelers: 2 });
  await tapTargets(page, '[data-neu-flights]');
  await page.evaluate(() => window.__release());
  await expect(fl).toHaveAttribute('data-flights-stage', 'results');         // FLC8
  t = await fl.innerText();
  expect(t).toMatch(/Fares from Duffel, searched 3:42 PM\. Prices can change before booking\. Times are local to each airport\./);
  expect(t).toMatch(/Listed by total, lowest first\. That is the only order\./);
  expect(await fl.locator('[data-offer]').evaluateAll((els) => els.map((e) => e.getAttribute('data-offer')))).toEqual(['o-united', 'o-delta', 'o-jb']);
  expect(t).toMatch(/6:10a → 1:45p/); expect(t).toMatch(/1 stop · 8h 35m/); expect(t).toMatch(/Nonstop · 3h 15m/);
  await tapTargets(page, '[data-neu-flights]');
  await fl.locator('[data-offer="o-united"]').click(); await fl.locator('[data-offer="o-delta"]').click();
  await fl.getByRole('button', { name: 'Compare these 2' }).click();
  await expect(fl).toHaveAttribute('data-flights-stage', 'compare');         // FLC3
  t = await fl.innerText();
  expect(t).toMatch(/Two found/); expect(t).toMatch(/Per person/); expect(t).toMatch(/For 2 travelers/);
  expect(t).toMatch(/\$1,180/); expect(t).toMatch(/\$1,280/); expect(t).toMatch(/Lowest total/);
  expect(t).toMatch(/Duffel · 3:42 PM/);
  expect(t).not.toMatch(/deal|save \$|price history/i);
  await fl.getByRole('button', { name: /Use this one · Flights becomes \$1,280/ }).click();
  await expect(fl).toHaveAttribute('data-flights-stage', 'choose');          // FLC4
  t = await fl.innerText();
  expect(t).toMatch(/One fare kept/); expect(t).toMatch(/\$1,280/); expect(t).toMatch(/for two · \$640 each/);
  expect(t).toMatch(/This is the Flights line in Your money:\s*\$1,280 for two/);
  expect(t).toMatch(/Not chosen/); expect(t).toMatch(/United, \$1,180 for two/);
  expect(t).toMatch(/You book on the airline.s site, not here/);
  let ev = await saved(page);
  expect(ev.flights.options.filter((o) => o.status === 'chosen')).toHaveLength(1);
  const d = ev.flights.options.find((o) => o.status === 'chosen');
  expect(d).toMatchObject({ airline: 'Delta', total: 640, source: 'duffel', searchedAt: AT, offerId: 'o-delta' });
  expect(ev.budget.find((r) => r.id === 'trip-flights').budgeted).toBe(1280);
  await tapTargets(page, '[data-neu-flights]');
  await fl.getByRole('button', { name: /I booked it/ }).click();
  await expect(fl).toHaveAttribute('data-flights-stage', 'booked');          // FLC5
  await fl.getByLabel('Flight confirmation number').fill('K7QX2M');
  await fl.getByRole('button', { name: 'Save my code' }).click();
  ev = await saved(page); expect(ev.flights.confirmation).toBe('K7QX2M');
  t = await fl.innerText();
  expect(t).toMatch(/Your record/); expect(t).toMatch(/typed by you/); expect(t).toMatch(/Delta · 2 travelers/);
  expect(t).toMatch(/We can.t change or cancel a booking, and we didn.t take payment/);
  const co = fl.locator('[data-change-or-cancel]');
  await expect(co).toHaveAttribute('href', 'https://www.delta.com');
  expect(await co.innerText()).toMatch(/Change or cancel · opens Delta.s site/);
  await tapTargets(page, '[data-neu-flights]'); await noSideScroll(page);
  await page.reload(); await settled(page);
  await openSectionByName(page, 'Bookings'); await page.waitForTimeout(800);
  await expect(page.locator('[data-neu-flights]')).toHaveAttribute('data-flights-stage', 'booked');   // a kept record reopens on its own stage
});

test('FLC9: no fares says it was the service answer, and offers typing and the sites', async ({ page }) => {
  const fl = await open(page, 390, 844, TRIP, { mode: 'none' });
  await fl.locator('[data-find-fares]').click();
  await expect(fl).toHaveAttribute('data-flights-stage', 'none');
  const t = await fl.innerText();
  expect(t).toMatch(/Duffel, searched 3:42 PM/); expect(t).toMatch(/No fares came back for IAD → CUN, Mar 13–Mar 18\./);
  expect(t).toMatch(/That is the service.s answer for these dates/); expect(t).toMatch(/Type a total/);
  expect((await saved(page)).flights.options || []).toHaveLength(0);
  await tapTargets(page, '[data-neu-flights]');
});

test('FLC10: a service that cannot be reached says nothing was looked up or saved, and Try again asks again', async ({ page }) => {
  const fl = await open(page, 390, 844, TRIP, { mode: 'unreachable' });
  await fl.locator('[data-find-fares]').click();
  await expect(fl).toHaveAttribute('data-flights-stage', 'unreachable');
  const t = await fl.innerText();
  expect(t).toMatch(/Couldn.t reach the fare service/); expect(t).toMatch(/No fares were looked up\./);
  expect(t).toMatch(/Nothing was saved and nothing changed\./); expect(t).toMatch(/Type a total instead/);
  await fl.getByRole('button', { name: /Try again/ }).click();
  await expect.poll(() => page.evaluate(() => window.__fareCalls.length)).toBe(2);
  expect((await saved(page)).flights.options || []).toHaveLength(0);
  await tapTargets(page, '[data-neu-flights]');
});

test('FLC7: Cancel stops the search and a late answer is not listed', async ({ page }) => {
  const fl = await open(page, 390, 844, TRIP, { mode: 'hang' });
  await fl.locator('[data-find-fares]').click();
  await fl.getByRole('button', { name: /Cancel/ }).click();
  await expect(fl).toHaveAttribute('data-flights-stage', 'find');
  await page.evaluate(() => window.__release()); await page.waitForTimeout(300);
  await expect(fl).toHaveAttribute('data-flights-stage', 'find');
});

test('FLC11: a chosen found fare whose offer has expired says so and offers a new search or a typed total', async ({ page }) => {
  const trip = { ...TRIP, flights: { ...TRIP.flights, options: [{ airline: 'Delta', total: 640, status: 'chosen', source: 'duffel', searchedAt: AT, offerId: 'o-delta', expiresAt: '2020-01-01T00:00:00Z', departAt: '2027-03-13T07:05:00', arriveAt: '2027-03-13T09:20:00', stops: 0, durationMin: 195 }] } };
  const fl = await open(page, 390, 844, trip, { mode: 'ok' });
  await expect(fl).toHaveAttribute('data-flights-stage', 'expired');
  const t = await fl.innerText();
  expect(t).toMatch(/Delta offer/); expect(t).toMatch(/Expired/); expect(t).toMatch(/Price changed or expired, search again\./);
  expect(t).toMatch(/Last seen at 3:42 PM/); expect(t).toMatch(/\$1,280 for two/);
  expect(t).toMatch(/Fares are only held for a while/);
  await expect(fl.getByRole('button', { name: 'Search again' })).toBeVisible();
  await tapTargets(page, '[data-neu-flights]');
  await fl.getByLabel('Type a total for this fare').fill('700');
  await fl.getByRole('button', { name: 'Type a total instead' }).click();
  await expect(fl).toHaveAttribute('data-flights-stage', 'choose');
  const ev = await saved(page);
  expect(ev.flights.options[0]).toEqual({ airline: 'Delta', total: 700, status: 'chosen' });   // typed now: no source, time or expiry left
  expect(ev.budget.find((r) => r.id === 'trip-flights').budgeted).toBe(1400);
  expect(await fl.innerText()).toMatch(/typed by you/);
});

test('FLC2: a pasted link is read, then the total is typed; the fare is typed by you', async ({ page }) => {
  const fl = await open(page, 390, 844, { ...TRIP, flights: {} });
  await fl.getByLabel('Paste a flight link').fill('https://www.kayak.com/flights/IAD-CUN/2027-03-13/2027-03-18');
  await fl.getByRole('button', { name: 'Read this link' }).click();
  await expect(fl).toHaveAttribute('data-flights-stage', 'link');
  let t = await fl.innerText();
  expect(t).toMatch(/Link read/); expect(t).toMatch(/Read IAD → CUN, 2027-03-13 to 2027-03-18 from the link/); expect(t).toMatch(/A link has no fare, so type the total\./);
  await fl.getByLabel('Airline for this fare').selectOption('JetBlue');
  await fl.getByLabel('Total for this fare').fill('655');
  await fl.getByRole('button', { name: 'Add to my fares' }).click();
  await expect(fl).toHaveAttribute('data-flights-stage', 'compare');
  t = await fl.innerText();
  expect(t).toMatch(/One typed/); expect(t).toMatch(/typed by you/); expect(t).not.toMatch(/Duffel/);
  expect((await saved(page)).flights.options[0]).toMatchObject({ airline: 'JetBlue', total: 655 });
});

test('FLC2: a link with no route says what to do next and saves nothing', async ({ page }) => {
  const fl = await open(page, 390, 844);
  await fl.getByLabel('Paste a flight link').fill('https://example.com/nope');
  await fl.getByRole('button', { name: 'Read this link' }).click();
  const t = await fl.innerText();
  expect(t).toMatch(/This address has no route we can read\./); expect(t).toMatch(/Open Google/); expect(t).toMatch(/Paste again/);
  expect((await saved(page)).flights.link).toBeUndefined();
});

const THREE = { ...TRIP, flights: { ...TRIP.flights, options: [
  { airline: 'Delta', total: 640, source: 'duffel', searchedAt: AT, offerId: 'a', expiresAt: '2099-01-01T00:00:00Z', departAt: '2027-03-13T07:05:00', arriveAt: '2027-03-13T09:20:00', stops: 0, durationMin: 195 },
  { airline: 'United', total: 590, source: 'duffel', searchedAt: AT, offerId: 'b', expiresAt: '2099-01-01T00:00:00Z', departAt: '2027-03-13T06:10:00', arriveAt: '2027-03-13T13:45:00', stops: 1, durationMin: 515 },
  { airline: 'JetBlue', total: 655 }] } };

for (const [tag, w, h, side] of [['FLC3 phone', 390, 844, false], ['FLC3-IP iPad', 820, 1180, true], ['FLC3-D desktop', 1440, 900, true]]) {
  test(tag + ': compare holds three fares, 44px keys, no sideways scroll; "What choosing changes" only where it fits', async ({ page }) => {
    const fl = await open(page, w, h, THREE);
    await expect(fl).toHaveAttribute('data-flights-stage', 'compare');
    const t = await fl.innerText();
    expect(t).toMatch(/Two found, one typed/); expect(t).toMatch(/typed by you/);
    expect(await fl.locator('[data-fare-row]').count()).toBe(3);
    const aside = fl.locator('[data-flights-changes]');
    if (side) {
      await expect(aside).toBeVisible();
      const at = await aside.innerText();
      expect(at).toMatch(/What choosing changes/); expect(at).toMatch(/If you choose Delta/); expect(at).toMatch(/\$1,280 for two/);
      expect(at).toMatch(/If you choose JetBlue/); expect(at).toMatch(/\$1,310 for two/);
      expect(at).toMatch(/“For two” is the per-person total times 2\./);
    } else await expect(aside).toBeHidden();
    await tapTargets(page, '[data-neu-flights]'); await noSideScroll(page);
    await inkAndLight(page, '[data-neu-flights]');
  });
}

for (const [tag, w, h] of [['FLC4 phone', 390, 844], ['FLC4-D desktop', 1440, 900]]) {
  test(tag + ': one fare kept; the others are listed as not chosen; Undo goes back to comparing', async ({ page }) => {
    const trip = { ...THREE, flights: { ...THREE.flights, options: THREE.flights.options.map((o, i) => (i === 0 ? { ...o, status: 'chosen' } : o)) } };
    const fl = await open(page, w, h, trip);
    await expect(fl).toHaveAttribute('data-flights-stage', 'choose');
    const t = await fl.innerText();
    expect(t).toMatch(/One fare kept/); expect(t).toMatch(/Chosen/); expect(t).toMatch(/Undo/); expect(t).toMatch(/Use this one again/); expect(t).toMatch(/lets it go/);
    // each row now starts with its airline tile (decorative, aria-hidden); the sentence after it is what this checks
    expect((await fl.locator('[data-not-chosen]').allInnerTexts()).map((x) => x.replace(/^[A-Z0-9]{1,2}\s+/, ''))).toEqual(['United, $1,180 for two', 'JetBlue, typed by you']);
    await expect(fl.locator('[data-not-chosen]').first()).toBeVisible();     // on the phone too, not only beside the card
    await tapTargets(page, '[data-neu-flights]'); await noSideScroll(page);
    await inkAndLight(page, '[data-neu-flights]');
    await fl.getByRole('button', { name: /Undo/ }).click();
    await expect(fl).toHaveAttribute('data-flights-stage', 'compare');
    expect((await saved(page)).flights.options.filter((o) => o.status === 'chosen')).toHaveLength(1);   // Undo only goes back; it lets nothing go
    await fl.getByRole('button', { name: w >= 720 ? /^Undo choosing/ : 'Chosen' }).click();             // pressing the chosen fare lets it go (wide screens: its one button reads Undo, build ruling 2)
    expect((await saved(page)).flights.options.filter((o) => o.status === 'chosen')).toHaveLength(0);
  });
}

// owner 12/13/2026, live check: look-alike outbound cards could not be told apart. The return leg is on every card and kept with the fare.
test('the return leg shows on results, compare and the chosen fare, and is saved; a card with no return shows none', async ({ page }) => {
  const fl = await open(page, 390, 844, TRIP, { mode: 'ok' });
  await fl.locator('[data-find-fares]').click();
  await expect(fl).toHaveAttribute('data-flights-stage', 'results');
  const rl = (id) => fl.locator('[data-offer="' + id + '"] [data-return-leg]');
  await expect(rl('o-delta')).toHaveText('Back 1:09p → 5:38p · Nonstop · 3h 29m');
  await expect(rl('o-united')).toHaveText('Back 5:48a → 3:20p · 1 stop · 8h 32m');
  await expect(rl('o-jb')).toHaveCount(0);                                  // no return leg given: nothing drawn, nothing guessed
  await fl.locator('[data-offer="o-united"]').click(); await fl.locator('[data-offer="o-delta"]').click();
  await fl.getByRole('button', { name: 'Compare these 2' }).click();
  await expect(fl.locator('[data-return-leg]')).toHaveCount(2);
  await fl.getByRole('button', { name: /Use this one · Flights becomes \$1,280/ }).click();
  await expect(fl).toHaveAttribute('data-flights-stage', 'choose');
  await expect(fl.locator('[data-return-leg]').first()).toContainText('Back 1:09p → 5:38p');
  const ev = await saved(page);
  expect(ev.flights.options.find((o) => o.status === 'chosen').back).toMatchObject({ departAt: '2027-03-18T13:09:00', arriveAt: '2027-03-18T17:38:00' });
});

// ─── PASTING A LINK BUILDS THE OPTIONS (owner 12/13/2026: "paste flight link should work like the Airbnb functionality and build our options in the app") ───
test('a pasted link asks the fare service for the LINK\'s route and dates, with no further tap, and lands on the results', async ({ page }) => {
  const fl = await open(page, 390, 844, { ...TRIP, flights: {} }, { mode: 'ok' });
  await fl.getByLabel('Paste a flight link').fill('https://www.kayak.com/flights/BWI-CUN/2027-01-15/2027-01-20?sort=bestflight_a');
  await fl.getByRole('button', { name: 'Read this link' }).click();
  await expect(fl).toHaveAttribute('data-flights-stage', 'results');
  const calls = await page.evaluate(() => window.__fareCalls);
  expect(calls).toEqual([{ from: 'BWI', to: 'CUN', depart: '2027-01-15', back: '2027-01-20', travelers: 2 }]);   // the link's dates, not the plan's 3/13
  expect(await fl.locator('[data-offer]').count()).toBe(3);
  expect((await saved(page)).flights.from).toBe('BWI');
});
test('a pasted one-way link searches one way', async ({ page }) => {
  const fl = await open(page, 390, 844, { ...TRIP, flights: {} }, { mode: 'ok' });
  await fl.getByLabel('Paste a flight link').fill('https://www.kayak.com/flights/BWI-CUN/2027-01-15');
  await fl.getByRole('button', { name: 'Read this link' }).click();
  await expect(fl).toHaveAttribute('data-flights-stage', 'results');
  expect((await page.evaluate(() => window.__fareCalls))[0]).toEqual({ from: 'BWI', to: 'CUN', depart: '2027-01-15', back: null, travelers: 2 });
});
test('a pasted link whose date has passed asks nothing and stays on the typed path', async ({ page }) => {
  const fl = await open(page, 390, 844, { ...TRIP, flights: {} }, { mode: 'ok' });
  await fl.getByLabel('Paste a flight link').fill('https://www.kayak.com/flights/BWI-CUN/2020-01-15/2020-01-20');
  await fl.getByRole('button', { name: 'Read this link' }).click();
  await expect(fl).toHaveAttribute('data-flights-stage', 'link');
  expect(await page.evaluate(() => window.__fareCalls.length)).toBe(0);
});
test('a pasted link with no fare service stays on the typed path (as it was)', async ({ page }) => {
  const fl = await open(page, 390, 844, { ...TRIP, flights: {} });
  await fl.getByLabel('Paste a flight link').fill('https://www.kayak.com/flights/BWI-CUN/2027-01-15/2027-01-20');
  await fl.getByRole('button', { name: 'Read this link' }).click();
  await expect(fl).toHaveAttribute('data-flights-stage', 'link');
});

// ─── THE FLIGHT PAGE KNOWS WHERE THE TRIP GOES (owner 12/13/2026: "we've input the location elsewhere in app") ───
test('with no airport saved, the page says where the plan is flying to and Find fares uses it', async ({ page }) => {
  const fl = await open(page, 390, 844, { ...TRIP, flights: { from: 'IAD' } }, { mode: 'ok' });
  await expect(fl.locator('[data-flying-to]')).toHaveText(/Flying to\s*Cancún \(CUN\)/);
  await expect(fl.locator('[data-flying-to]')).toContainText('from your plan');
  await fl.locator('[data-find-fares]').click();
  await expect(fl).toHaveAttribute('data-flights-stage', 'results');
  expect((await page.evaluate(() => window.__fareCalls))[0]).toEqual({ from: 'IAD', to: 'CUN', depart: '2027-03-13', back: '2027-03-18', travelers: 2 });
});
test('the empty page (no home airport yet) still says where the plan is flying to', async ({ page }) => {
  const fl = await open(page, 390, 844, { ...TRIP, flights: {} }, { mode: 'ok' });
  await expect(fl).toHaveAttribute('data-flights-stage', 'empty');
  await expect(fl.locator('[data-flying-to]')).toHaveText(/Flying to\s*Cancún \(CUN\)/);
});
test('a town with two airports names the town and asks which, and never picks one', async ({ page }) => {
  const fl = await open(page, 390, 844, { ...TRIP, venueCity: 'Orlando', venueState: 'FL', venueCountry: 'US', flights: { from: 'IAD' } }, { mode: 'ok' });
  await expect(fl.locator('[data-flying-to]')).toContainText('Orlando');
  await expect(fl.locator('[data-flying-to]')).toContainText(/which airport/i);
  expect(await fl.locator('[data-find-fares]').count()).toBe(0);
});
test('a plan with no place says so, and invents none', async ({ page }) => {
  const fl = await open(page, 390, 844, { ...TRIP, venueCity: '', venueCountry: '', flights: { from: 'IAD' } }, { mode: 'ok' });
  await expect(fl.locator('[data-flying-to]')).toContainText('not in your plan');
});

// ─── A FAILED SEARCH SAYS WHY; TEST FARES SAY THEY ARE TEST FARES (owner 12/13/2026: "didn't bring back results. if error the app should say") ───
test('a refused search says it was refused, in words, with no code', async ({ page }) => {
  const fl = await open(page, 390, 844, TRIP, { mode: 'refused' });
  await fl.locator('[data-find-fares]').click();
  await expect(fl).toHaveAttribute('data-flights-stage', 'unreachable');
  const why = fl.locator('[data-fare-why]');
  await expect(why).toContainText('The fare service refused the request');
  expect(await why.innerText()).not.toMatch(/http_|403|authentication_error/);
});
test('a search that cannot connect says the connection dropped', async ({ page }) => {
  const fl = await open(page, 390, 844, TRIP, { mode: 'unreachable' });
  await fl.locator('[data-find-fares]').click();
  await expect(fl).toHaveAttribute('data-flights-stage', 'unreachable');
  await expect(fl.locator('[data-fare-why]')).toContainText(/connection|did not answer|didn.t say why/i);
});
test('in test mode the results say they are sandbox fares, not real prices; in live mode nothing is said', async ({ page }) => {
  const fl = await open(page, 390, 844, TRIP, { mode: 'ok', testMode: true });
  await fl.locator('[data-find-fares]').click();
  await expect(fl).toHaveAttribute('data-flights-stage', 'results');
  await expect(fl.locator('[data-fare-test-mode]')).toContainText(/Test mode.*sandbox.*not real/is);
});
test('with no test mode set, the results carry no test banner', async ({ page }) => {
  const fl = await open(page, 390, 844, TRIP, { mode: 'ok' });
  await fl.locator('[data-find-fares]').click();
  await expect(fl).toHaveAttribute('data-flights-stage', 'results');
  expect(await fl.locator('[data-fare-test-mode]').count()).toBe(0);
});

// owner 12/13/2026: "still not working ... still only come back with Duffel" — in test mode the fares are made up, so a pasted
// link must not turn into them; the screen says how to get the SITE's own fares (paste the results page).
for (const [site, url] of [['Kayak', 'https://www.kayak.com/flights/BWI-CUN/2027-01-15/2027-01-20?sort=bestflight_a&attempt=1&lastms=1797175160285'],
                           ['Skyscanner', 'https://www.skyscanner.com/transport/flights/bwi/cun/270115/270120/']]) {
  test('test mode: a pasted ' + site + ' link asks Duffel nothing and says how to get ' + site + "'s own fares", async ({ page }) => {
    const fl = await open(page, 390, 844, { ...TRIP, flights: {} }, { mode: 'ok', testMode: true });
    await fl.getByLabel('Paste a flight link').fill(url);
    await fl.getByRole('button', { name: 'Read this link' }).click();
    await expect(fl).toHaveAttribute('data-flights-stage', 'link');
    expect(await page.evaluate(() => window.__fareCalls)).toEqual([]);                 // nothing was asked of the test service
    const g = fl.locator('[data-site-fares-howto]');
    await expect(g).toContainText(site);
    await expect(g).toContainText(/select all|copy/i);
    await expect(g).toContainText(/paste/i);
    expect(await g.locator('a[href*="' + site.toLowerCase() + '.com"]').count()).toBe(1);   // one way to open that search
    expect((await saved(page)).flights.from).toBe('BWI');                               // the route is still read and kept
  });
}
test('live mode (not test): a pasted link still asks the fare service, as before', async ({ page }) => {
  const fl = await open(page, 390, 844, { ...TRIP, flights: {} }, { mode: 'ok' });
  await fl.getByLabel('Paste a flight link').fill('https://www.skyscanner.com/transport/flights/bwi/cun/270115/270120/');
  await fl.getByRole('button', { name: 'Read this link' }).click();
  await expect(fl).toHaveAttribute('data-flights-stage', 'results');
  expect((await page.evaluate(() => window.__fareCalls)).length).toBe(1);
});
