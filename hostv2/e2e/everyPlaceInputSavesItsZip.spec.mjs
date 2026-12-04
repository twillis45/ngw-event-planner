// ─── EVERY PLACE INPUT SAVES ITS ZIP (owner, 12/3/2026) ──────────────────────
// "Every geocoding search input should pull the zip ... make a single source
// function for everywhere else." The venue picker already did
// (aVenueAddressIsFoundWhole.spec.mjs). These are the inputs that did not:
//
//   - "Add the address" under a place's name kept only the suggestion's label,
//     so the ZIP, town and state the lookup returned were thrown away.
//   - The Venue sheet's city chip kept a typed ZIP as the town only, so
//     `venueZip` stayed empty for every reader of that field.
//
// The lookup (OpenStreetMap Nominatim) is mocked, as other specs mock it; no
// live geocoder is called. Made-up address.
import { test, expect, settled, dateIn, openSectionByName, openPartMore } from './fixtures.mjs';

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

const seed = async (page, event, query = '') => {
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
  await page.route('https://nominatim.openstreetmap.org/**', (route) => route.fulfill({ status: 200, json: [HIT] }));
  await page.goto('?elegant=1' + query);
  await settled(page);
};
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]')[0] || {});

// ?shell=old: the "Add the address" row under the place's name is the old
// shell's board; the default shell has no such row. Its counterpart on the
// default path is aVenueAddressIsFoundWhole's "a picked address shows street,
// city, ST and ZIP": Venue, then ⋯ "Everything on one page", the same lookup,
// venueZip 21401 saved.
test('?shell=old: "Add the address" under the place\'s name saves the ZIP the lookup found', async ({ page }) => {
  test.setTimeout(90000);
  // A named place that reads like a house, with no street yet: the row asks for it.
  await seed(page, { ...BASE, id: 'e2e-zip-add-address', venue: 'Lake House', venueKind: 'venue', venueCity: 'Annapolis', venueState: 'MD' }, '&shell=old');
  const ask = page.getByText(/add the address for lake house/i).first();
  await expect(ask).toBeVisible();
  await ask.locator('xpath=..').getByRole('button', { name: 'Add it' }).click();
  const box = page.getByRole('textbox', { name: 'Venue address' });
  await box.click();
  await page.keyboard.type('100 Example Ln', { delay: 5 });
  const sug = page.getByRole('button', { name: '100, Example Lane, Annapolis' }).first();
  await expect(sug).toBeVisible();
  await sug.click();
  // The field shows what it always showed after a pick: the suggestion's label.
  await expect(box).toHaveValue('100, Example Lane, Annapolis');
  await box.locator('xpath=../..').getByRole('button', { name: 'Save' }).click();
  await page.waitForTimeout(600);

  const e = await stored(page);
  expect(e).toMatchObject({
    venue: 'Lake House', venueKind: 'venue',
    venueStreet: '100 Example Lane', venueCity: 'Annapolis', venueState: 'MD', venueZip: '21401',
    venueAddress: '100 Example Lane, Annapolis, MD 21401',
  });
});

test('a ZIP typed in the Venue sheet\'s city chip is saved as the ZIP', async ({ page }) => {
  test.setTimeout(90000);
  // At home with no town yet: the Venue sheet asks for the city, state or ZIP.
  await seed(page, { ...BASE, id: 'e2e-zip-city-chip', venue: 'Home', venueKind: 'home', venueConfirmed: true });
  await openSectionByName(page, 'Venue');
  // The default path (#417): the Venue page's ⋯ "Everything on one page" is the
  // Venue sheet. A no-op on ?parts=old, where the sheet is the door.
  await openPartMore(page, 'venue', 'Everything on one page');
  const chip = page.locator('.sheet').last().getByRole('textbox', { name: 'City, state or ZIP' });
  await chip.click();
  await page.keyboard.type('21401', { delay: 5 });
  await page.keyboard.press('Enter');   // the chip's onEnter is the same saveCity as its Save button
  await page.waitForTimeout(600);
  const e = await stored(page);
  expect(e.venueZip).toBe('21401');
  expect(e.venueCity).toBe('21401');
});
