// ─── A VENUE SEARCH KEEPS ITS ROWS AND ITS ZIP (owner report, 12/7/2026) ─────
// "Some venue geo search outputs aren't showing and saving zip with address
// find." Rendered, with the lookup (OpenStreetMap Nominatim) mocked on every
// request; no live geocoder is called. Made-up addresses only.
//
//   - a lookup that FAILED (429, an error page) says so, calmly, instead of
//     reading as "no results"; an honest empty list stays silent;
//   - a slower, earlier answer never overwrites a newer list;
//   - rows with only a suburb, or with no ISO state code, still show and save
//     their town, state and ZIP;
//   - fixing the house number of a picked address keeps its town, state, ZIP;
//   - a typed "Md" is Maryland, on the Venue sheet and in Create's town field.
import { test, expect, settled, dateIn, openSectionByName, openPartMore } from './fixtures.mjs';

const CALM = 'We couldn’t look that up. Type the address and we’ll save it as typed.';
const EVENT = {
  id: 'e2e-venue-rows', name: 'Game night', type: 'Game Night', date: dateIn(12), time: '19:00',
  recordKind: 'host_event', venue: 'Backyard', venueKind: 'home', venueConfirmed: true,
  venueCity: 'Greenbelt', venueState: 'MD',
  guestMode: 'count', guestEstimate: 8, guestCountSource: 'host', budget: [], vendors: [], guests: [],
};
const row = (address, extra = {}) => ({
  lat: '38.9900', lon: '-76.8800', name: '', category: 'place', type: 'house',
  display_name: 'Example, Greenbelt, Prince George\'s County, Maryland, 20770, United States',
  address: { road: 'Example Way', state: 'Maryland', postcode: '20770', country: 'United States', country_code: 'us', ...address },
  ...extra,
});
const NORMAL = row({ house_number: '8100', city: 'Greenbelt', 'ISO3166-2-lvl4': 'US-MD' });
const SUBURB = row({ house_number: '8102', suburb: 'Springhill Lake', 'ISO3166-2-lvl4': 'US-MD' });
const NO_ISO = row({ house_number: '8104', city: 'Greenbelt' });
const HALL = row({ city: 'Greenbelt', 'ISO3166-2-lvl4': 'US-MD', road: undefined }, { name: 'Example Hall' });

const seed = async (page, lookup, event = EVENT, query = '') => {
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
  await page.route('https://nominatim.openstreetmap.org/**', lookup);
  await page.goto('?elegant=1' + query);
  await settled(page);
};
const ok = (rows) => (route) => route.fulfill({ status: 200, json: rows });
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]')[0] || {});

const openVenueBox = async (page) => {
  await openSectionByName(page, 'Venue');
  await openPartMore(page, 'venue', 'Everything on one page');
  const box = page.locator('.sheet input[data-venue-field]:visible').first();
  await box.click();
  await box.fill('');
  return box;
};
const typeVenue = async (page, text) => {
  const box = await openVenueBox(page);
  await page.keyboard.type(text, { delay: 5 });
  await page.keyboard.press('Enter');   // Find: nothing is asked as she types (12/25/2026)
  return box;
};
const save = (box) => box.locator('xpath=../..').getByRole('button', { name: 'Save' }).click();
const sugs = (page) => page.locator('.sheet [data-venue-suggestion]');

test('a lookup that failed says so, calmly, and an empty one stays silent', async ({ page }) => {
  test.setTimeout(90000);
  await seed(page, (route) => route.fulfill({ status: 429, contentType: 'text/html', body: '<html>Too many requests</html>' }));
  const box = await typeVenue(page, '8100 Example Way');
  const line = page.locator('.sheet [data-lookup-failed]');
  await expect(line).toHaveText(CALM);
  await expect(sugs(page)).toHaveCount(0);
  // Typing on clears the line until the next answer; and the typed address still saves as typed.
  await save(box);
  await expect(page.locator('.toast').first()).toContainText('Saved as typed');
  expect((await stored(page)).venue).toBe('8100 Example Way');
});

test('an honest empty list shows no failure line', async ({ page }) => {
  test.setTimeout(90000);
  await seed(page, ok([]));
  await typeVenue(page, '8100 Example Way');
  await page.waitForTimeout(900);
  await expect(page.locator('.sheet [data-lookup-failed]')).toHaveCount(0);
});

test('?shell=old: the "Add the address" field says so too when the lookup failed', async ({ page }) => {
  test.setTimeout(90000);
  await seed(page, (route) => route.fulfill({ status: 429, contentType: 'text/html', body: '<html>Too many</html>' }),
    { ...EVENT, id: 'e2e-venue-rows-old', venue: 'Lake House', venueKind: 'venue', venueConfirmed: false }, '&shell=old');
  const ask = page.getByText(/add the address for lake house/i).first();
  await expect(ask).toBeVisible();
  await ask.locator('xpath=..').getByRole('button', { name: 'Add it' }).click();
  const box = page.getByRole('textbox', { name: 'Venue address' });
  await box.click();
  await page.keyboard.type('8100 Example Way', { delay: 5 });
  await page.keyboard.press('Enter');   // Find: nothing is asked as she types (12/25/2026)
  await expect(page.locator('[data-lookup-failed]')).toHaveText(CALM);
});

test('two answers out of order keep the newer list', async ({ page }) => {
  test.setTimeout(90000);
  let n = 0, release;
  const gate = new Promise((r) => { release = r; });
  const STALE = row({ house_number: '1', city: 'Greenbelt', 'ISO3166-2-lvl4': 'US-MD' });
  await seed(page, async (route) => {
    const k = ++n;
    if (k === 1) { await gate; return route.fulfill({ status: 200, json: [STALE] }); }
    await route.fulfill({ status: 200, json: [NORMAL] });
    release();
  });
  await typeVenue(page, '8100 Exa');
  await page.waitForTimeout(700);                 // the first request is out and held
  await page.keyboard.type('mple Way', { delay: 5 });
  await page.keyboard.press('Enter');   // Find: nothing is asked as she types (12/25/2026)
  await expect(sugs(page).first()).toHaveText('8100 Example Way, Greenbelt, MD 20770');
  await page.waitForTimeout(500);                 // the held answer arrives late
  await expect(sugs(page)).toHaveCount(1);
  await expect(sugs(page).first()).toHaveText('8100 Example Way, Greenbelt, MD 20770');
});

test('suburb-only and no-ISO rows show, and each pick saves its town, state and ZIP', async ({ page }) => {
  test.setTimeout(90000);
  await seed(page, ok([NORMAL, SUBURB, NO_ISO]));
  const box = await typeVenue(page, '810 Example Way');
  await expect(sugs(page)).toHaveCount(3);
  await expect(sugs(page).nth(1)).toHaveText('8102 Example Way, Springhill Lake, MD 20770');
  await expect(sugs(page).nth(2)).toHaveText('8104 Example Way, Greenbelt, MD 20770');
  await sugs(page).nth(1).click();
  await save(box);
  await page.waitForTimeout(600);
  expect(await stored(page)).toMatchObject({ venueStreet: '8102 Example Way', venueCity: 'Springhill Lake', venueState: 'MD', venueZip: '20770' });
});

test('fixing the house number of a picked address keeps its town, state and ZIP', async ({ page }) => {
  test.setTimeout(90000);
  await seed(page, ok([NORMAL]));
  const box = await typeVenue(page, '8100 Example Way');
  await sugs(page).first().click();
  await expect(box).toHaveValue('8100 Example Way, Greenbelt, MD 20770');
  await box.press('Home');
  for (let i = 0; i < 4; i += 1) await box.press('Delete');
  await page.keyboard.type('8106', { delay: 5 });
  await expect(box).toHaveValue('8106 Example Way, Greenbelt, MD 20770');
  await save(box);
  await page.waitForTimeout(600);
  const e = await stored(page);
  expect(e).toMatchObject({ venueStreet: '8106 Example Way', venueCity: 'Greenbelt', venueState: 'MD', venueZip: '20770',
    venueAddress: '8106 Example Way, Greenbelt, MD 20770' });
  expect(e.venueLat ?? null).toBeNull();   // the old number's coordinates are not kept
});

test('a place with no street saves its ZIP as a field', async ({ page }) => {
  test.setTimeout(90000);
  await seed(page, ok([HALL]));
  const box = await typeVenue(page, 'Example Hall');
  await expect(sugs(page).first()).toHaveText('Example Hall, Greenbelt, MD 20770');
  await sugs(page).first().click();
  await save(box);
  await page.waitForTimeout(600);
  const e = await stored(page);
  expect(e).toMatchObject({ venueCity: 'Greenbelt', venueState: 'MD', venueZip: '20770' });
  expect(e.venueAddress || '').toBe('');
});

test('an address typed with "Md" saves as Maryland, with and without a ZIP', async ({ page }) => {
  test.setTimeout(90000);
  await seed(page, ok([]), { ...EVENT, venueCity: '', venueState: '' });
  const box = await typeVenue(page, '8100 Example Way, Greenbelt, Md 20770');
  await save(box);
  await page.waitForTimeout(600);
  expect(await stored(page)).toMatchObject({ venueCity: 'Greenbelt', venueState: 'MD', venueZip: '20770' });
  const again = await openVenueBox(page);
  await page.keyboard.type('8100 Example Way, Greenbelt, Md', { delay: 5 });
  await save(again);
  await page.waitForTimeout(600);
  const e = await stored(page);
  expect(e).toMatchObject({ venueCity: 'Greenbelt', venueState: 'MD' });
  expect(e.venueZip || '').toBe('');
});

// ─── CREATE'S TOWN FIELD ─────────────────────────────────────────────────────
// Create asks for the town in CityField (the local city list), not the address
// lookup: no request goes to Nominatim, and what she types is read by the
// sentence's reader (lib/readPlace). "Md" is Maryland there with and without a ZIP.
const TEXT = 'Thanksgiving dinner for 14 at my house on Thursday 11/26 at 3pm, budget $400';
for (const [typed, zip] of [['8100 Example Way, Greenbelt, Md', ''], ['8100 Example Way, Greenbelt, Md 20770', '20770']]) {
  test(`Create's town field reads "${typed}" as Maryland`, async ({ page }) => {
    test.setTimeout(90000);
    let asked = 0;
    await page.route('https://nominatim.openstreetmap.org/**', (route) => { asked += 1; return route.fulfill({ status: 200, json: [] }); });
    await page.clock.setFixedTime(new Date('2026-11-23T12:00:00'));
    await page.goto('./?elegant=1');
    await page.getByRole('button', { name: 'Start my event' }).first().click();
    await expect(page.getByText(/what are we planning/i)).toBeVisible({ timeout: 20000 });
    await page.getByPlaceholder(/crab feast/i).first().fill(TEXT);
    await page.locator('[data-heard-row="city"]').click();
    const field = page.getByLabel('Town or ZIP');
    await field.fill(typed);
    await field.press('Enter');
    await page.getByRole('button', { name: /^Put my plan together$/ }).click();
    await expect(page.getByRole('button', { name: /^Open (your|my) plan/ })).toBeVisible({ timeout: 25000 });
    const ev = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1));
    expect(ev).toMatchObject({ venueAddress: '8100 Example Way', venueCity: 'Greenbelt', venueState: 'MD' });
    expect(ev.venueZip || '').toBe(zip);
    expect(asked).toBe(0);
  });
}
