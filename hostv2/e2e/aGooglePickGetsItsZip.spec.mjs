// ─── A GOOGLE PICK GETS ITS ZIP FROM THE FREE LOOKUP (owner, 12/3/2026) ──────
// "We always want the zip." With Google Places on, a suggestion carries no
// postcode and the details call that has one is billed. A picked Google
// suggestion is sent once to the free OpenStreetMap lookup, and the ZIP it finds
// is saved. A miss saves the place without one.
//
// Google is stubbed (window.google.maps.places.AutocompleteService) and
// OpenStreetMap is mocked; no live geocoder is called. Made-up address.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';

const LABEL = '100 Example Ln, Annapolis, MD, USA';
const HIT = {
  lat: '38.9700', lon: '-76.4900', name: '', category: 'place', type: 'house',
  display_name: '100, Example Lane, Annapolis, Anne Arundel County, Maryland, 21401, United States',
  address: {
    house_number: '100', road: 'Example Lane', town: 'Annapolis', county: 'Anne Arundel County',
    state: 'Maryland', 'ISO3166-2-lvl4': 'US-MD', postcode: '21401', country: 'United States', country_code: 'us',
  },
};
const BASE = {
  name: 'Game night', type: 'Game Night', date: dateIn(12), time: '19:00', recordKind: 'host_event',
  guestMode: 'count', guestEstimate: 8, guestCountSource: 'host', budget: [], vendors: [], guests: [],
};

const seed = async (page, event, osm) => {
  const lookups = [];
  await page.addInitScript((label) => {
    window.google = { maps: { places: { AutocompleteService: function AutocompleteService() {
      this.getPlacePredictions = (req, cb) => cb([{ description: label }]);
    } } } };
  }, LABEL);
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, event);
  await page.route('https://e2e-mock.invalid/**', (route) => route.fulfill({ status: 404, json: { detail: 'not found' } }));
  await page.route('https://nominatim.openstreetmap.org/**', (route) => { lookups.push(route.request().url()); return route.fulfill({ status: 200, json: osm }); });
  await page.goto('?elegant=1');
  await settled(page);
  return lookups;
};
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]')[0] || {});

const pickInVenue = async (page) => {
  await openSectionByName(page, 'Venue');
  const box = page.locator('.sheet input[data-venue-field]:visible').first();
  await box.click();
  await box.fill('');
  await page.keyboard.type('100 Example', { delay: 5 });
  const sug = page.locator('.sheet [data-venue-suggestion]').first();
  await expect(sug).toHaveText(LABEL);
  await sug.click();
  await expect(box).toHaveValue(LABEL);
  return box;
};
const saveVenue = (page, box) => box.locator('xpath=../..').getByRole('button', { name: 'Save' }).click();

test('a Google pick in the venue picker saves the ZIP the free lookup found, with one request', async ({ page }) => {
  test.setTimeout(90000);
  const lookups = await seed(page, { ...BASE, id: 'e2e-google-zip', venue: '' }, [HIT]);
  const box = await pickInVenue(page);
  await saveVenue(page, box);
  await expect.poll(async () => (await stored(page)).venueZip).toBe('21401');
  expect(lookups).toHaveLength(1);
  const u = new URL(lookups[0]);
  expect(u.searchParams.get('q')).toBe(LABEL);
  expect(u.searchParams.get('limit')).toBe('1');
});

test('a Google pick the free lookup cannot place saves without a ZIP and no error', async ({ page }) => {
  test.setTimeout(90000);
  const lookups = await seed(page, { ...BASE, id: 'e2e-google-zip-miss', venue: '' }, []);
  const box = await pickInVenue(page);
  await saveVenue(page, box);
  // Saved where the venue box saves this line for a plan with no town yet (the street and town).
  await expect.poll(async () => { const e = await stored(page); return !!(e.venue || e.venueAddress || e.venueCity); }).toBe(true);
  expect((await stored(page)).venueZip || '').toBe('');
  expect(lookups).toHaveLength(1);
  await expect(page.locator('.toast').filter({ hasText: /error|went wrong|try again/i })).toHaveCount(0);
});

test('"Add the address" with a Google pick saves the ZIP the free lookup found', async ({ page }) => {
  test.setTimeout(90000);
  const lookups = await seed(page, { ...BASE, id: 'e2e-google-zip-add', venue: 'Lake House', venueKind: 'venue', venueCity: 'Annapolis', venueState: 'MD' }, [HIT]);
  const ask = page.getByText(/add the address for lake house/i).first();
  await expect(ask).toBeVisible();
  await ask.locator('xpath=..').getByRole('button', { name: 'Add it' }).click();
  const box = page.getByRole('textbox', { name: 'Venue address' });
  await box.click();
  await page.keyboard.type('100 Example', { delay: 5 });
  await page.getByRole('button', { name: LABEL }).first().click();
  await expect(box).toHaveValue(LABEL);
  await expect.poll(() => lookups.length).toBe(1);
  await page.waitForTimeout(300);   // the ZIP comes back with the pick
  await box.locator('xpath=../..').getByRole('button', { name: 'Save' }).click();
  await expect.poll(async () => (await stored(page)).venueZip).toBe('21401');
  const e = await stored(page);
  expect(e).toMatchObject({ venue: 'Lake House', venueAddress: LABEL, venueZip: '21401' });
  expect(lookups).toHaveLength(1);
});
