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
