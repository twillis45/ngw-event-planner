// ─── "READ THIS LINK" ON A TRIP'S FLIGHTS CARD, CLICKED FOR REAL (owner 12/13/2026: "is read this link working yet?") ───
import { test, expect } from '@playwright/test';
import { settled, dateIn, openSectionByName } from './fixtures.mjs';

const TRIP = { id: 'c-link', name: 'Anniversary in Cancún', type: 'Couples Trip', date: dateIn(90), endDate: dateIn(95),
  createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), venueCity: 'Cancún', venueState: '', venueCountry: 'MX',
  guestMode: 'count', guestEstimate: 2, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [] };

const LINKS = [
  ['Kayak', 'https://www.kayak.com/flights/IAD-CUN/2027-03-13/2027-03-18', 'IAD'],
  ['Google ?q=', 'https://www.google.com/travel/flights?q=Flights%20to%20CUN%20from%20BWI%20on%202027-03-13%20through%202027-03-18', 'BWI'],
  ['Skyscanner', 'https://www.skyscanner.com/transport/flights/dca/cun/270313/270318/', 'DCA'],
  // the owner's own paste (12/13/2026): a city name, not a code, and Google's trailing session parameters
  ['Google ?q= naming a city', 'https://www.google.com/travel/flights?q=Flights+from+BWI+to+Cancun+on+2027-01-15+returning+2027-01-20&sei=iGYea9zBA7GX4O0PqsqWCQ&sgst=1797154440_AeR99zmUvjKj0DaetksnxAqKxHIwG0b1eSM6zzOcjCn_9zXrLg', 'BWI'],
];

for (const [name, url, from] of LINKS) {
  test('Read this link reads a ' + name + ' link and fills the route', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
    await page.addInitScript((ev) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, TRIP);
    await page.goto('./?neu=1&noanalytics=1'); await settled(page);
    if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
    await openSectionByName(page, 'Bookings'); await page.waitForTimeout(800);
    const btn = page.getByRole('button', { name: 'Read this link' });
    await expect(btn).toBeDisabled();                                   // nothing pasted yet
    await page.getByLabel(/Paste a flight link/i).fill(url);
    await expect(btn).toBeEnabled();
    await btn.click(); await page.waitForTimeout(500);
    const ev = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events')).find((e) => e.id === 'c-link'));
    expect(ev.flights.from).toBe(from);
    expect(ev.flights.link).toBe(url);
    expect(ev.flights.airports.some((a) => a.code === 'CUN')).toBe(true);
    await expect(page.locator('label:has-text("Flying from") input')).toHaveValue(from);
    // and the card now offers Google, Kayak and Skyscanner, opened on the route just read
    const names = await page.locator('[data-flight-choice]').evaluateAll((els) => els.map((e) => e.getAttribute('data-flight-choice')));
    expect(names).toEqual(['Google Flights', 'Kayak', 'Skyscanner']);
  });
}
test('a link that is not a flight search says so and saves nothing', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript((ev) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, TRIP);
  await page.goto('./?neu=1&noanalytics=1'); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  await openSectionByName(page, 'Bookings'); await page.waitForTimeout(800);
  await page.getByLabel(/Paste a flight link/i).fill('https://example.com/not-a-flight');
  await page.getByRole('button', { name: 'Read this link' }).click(); await page.waitForTimeout(400);
  const ev = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events')).find((e) => e.id === 'c-link'));
  expect((ev.flights || {}).link).toBeUndefined();
});

// owner 12/13/2026: "screen doesn't have kayak or skyscanner" — a trip with only a town said nothing about why
for (const [tag, town, flights, expectNames, expectMissing] of [
  ['a town with two airports: Google alone, and it says what is missing', 'New York', { from: 'BWI' }, ['Google Flights'], /Add the airport you are flying into to search Kayak and Skyscanner too/],
  ['home airport typed, the town gives the destination', 'Cancún', { from: 'BWI' }, ['Google Flights', 'Kayak', 'Skyscanner'], null],
]) {
  test('Kayak and Skyscanner on a trip with only a town: ' + tag, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
    await page.addInitScript((ev) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, { ...TRIP, id: 'c-town', venueCity: town, flights });
    await page.goto('./?neu=1&noanalytics=1'); await settled(page);
    if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
    await openSectionByName(page, 'Bookings'); await page.waitForTimeout(1500);
    const names = await page.locator('[data-flight-choice]').evaluateAll((els) => els.map((e) => e.getAttribute('data-flight-choice')));
    expect(names).toEqual(expectNames);
    if (expectMissing) await expect(page.locator('[data-flight-missing]')).toHaveText(expectMissing);
    else await expect(page.locator('[data-flight-missing]')).toHaveCount(0);
  });
}

// owner 12/13/2026: "This address has no route we can read." — a phone's Copy link copies the page title with the address
test('a title line above a Kayak address still reads, and is not mistaken for pasted results', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((ev) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, TRIP);
  await page.goto('./?neu=1&noanalytics=1'); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  await openSectionByName(page, 'Bookings'); await page.waitForTimeout(800);
  await page.getByLabel(/Paste a flight link/i).fill('BWI to CUN, 1/15 – 1/20\nhttps://www.kayak.com/flights/BWI-CUN/2027-01-15/2027-01-20?sort=bestflight_a');
  await page.getByRole('button', { name: 'Read this link' }).click(); await page.waitForTimeout(600);
  expect(await page.locator('[data-flight-link-bad]').count()).toBe(0);
  const ev = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events')).find((e) => e.id === 'c-link'));
  expect(ev.flights.from).toBe('BWI');
  expect(ev.flights.airports.some((a) => a.code === 'CUN')).toBe(true);
});
