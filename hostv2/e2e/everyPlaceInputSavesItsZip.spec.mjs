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
import { test, expect, settled, sheetSettled, dateIn, openSectionByName, openPartMore, partTitle, quietDateIn } from './fixtures.mjs';
import { bootNeu } from './neuBoardMeasure.mjs';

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

const seed = async (page, event, query = '', hits = [HIT]) => {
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
  await page.route('https://nominatim.openstreetmap.org/**', (route) => route.fulfill({ status: 200, json: hits }));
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

// ─── A LINE TYPED WITH NO PICK KEEPS ITS ZIP (owner 12/3/2026; one source,
// 12/4/2026) ─────────────────────────────────────────────────────────────────
// The lookup finds nothing, so nothing is picked: the line the host typed is
// all there is. Each row saves it through lib/typedPlaceEdit, which reads the
// "<STATE> <ZIP>" at its end with cityText's readState, the one reader.
// No real sends: every request that is not a GET is aborted. Made-up address.
const TYPED = 'The Barn, 100 Example Lane, Annapolis, MD 21401';
const noSends = (page) => page.route('**/*', (route) => (route.request().method() === 'GET' ? route.fallback() : route.abort()));

test('?shell=old: "Add the address" with a line typed and nothing picked saves its ZIP, state and town', async ({ page }) => {
  test.setTimeout(90000);
  await noSends(page);
  await seed(page, { ...BASE, id: 'e2e-zip-typed-address', venue: 'Lake House', venueKind: 'venue' }, '&shell=old', []);
  const ask = page.getByText(/add the address for lake house/i).first();
  await expect(ask).toBeVisible();
  await ask.locator('xpath=..').getByRole('button', { name: 'Add it' }).click();
  const box = page.getByRole('textbox', { name: 'Venue address' });
  await box.click();
  await page.keyboard.type(TYPED, { delay: 2 });
  await expect(box).toHaveValue(TYPED);
  await box.locator('xpath=../..').getByRole('button', { name: 'Save' }).click();
  await page.waitForTimeout(600);
  const e = await stored(page);
  expect(e).toMatchObject({ venue: 'Lake House', venueAddress: TYPED, venueZip: '21401', venueState: 'MD', venueCity: 'Annapolis' });
});

// The Space sheet's place rows (every shell): ⋯ "Everything on one page" on the
// Space page, as smallLinksAreTappable opens it. A no-op on ?parts=old.
const spaceSheet = async (page) => {
  await openSectionByName(page, 'Space, seats');
  await settled(page);
  const kit = page.locator('[data-parts-kit="space"]');
  if (await kit.count()) {
    await kit.getByRole('button', { name: 'More', exact: true }).first().click();
    await page.locator('[data-more="space"] [data-row="everything"]').click();
    await expect(partTitle(page)).toHaveText('Space, seats & helpers');
    await sheetSettled(page);
  }
};
const typeInRow = async (page, label, text) => {
  const row = page.getByRole('button', { name: 'Add note for ' + label });
  await row.scrollIntoViewIfNeeded();
  await row.click();
  const box = page.getByRole('textbox', { name: label });
  await box.click();
  await page.keyboard.type(text, { delay: 2 });
  await expect(box).toHaveValue(text);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(600);
};

test('the Space sheet\'s Guest arrival row: a typed address keeps its ZIP, state and town', async ({ page }) => {
  test.setTimeout(90000);
  await noSends(page);
  // At her home with no street yet: a named hall is findable, a home is not.
  await seed(page, { ...BASE, id: 'e2e-zip-arrival', venue: 'Backyard', venueKind: 'home', venueConfirmed: true, venueCity: 'Annapolis', venueState: 'MD' }, '', []);
  await spaceSheet(page);
  await typeInRow(page, 'Guest arrival', TYPED);
  const e = await stored(page);
  expect(e).toMatchObject({ venue: 'Backyard', venueAddress: TYPED, venueZip: '21401', venueState: 'MD', venueCity: 'Annapolis' });
});

test('the Space sheet\'s Venue row: a typed place keeps its ZIP, state and town', async ({ page }) => {
  test.setTimeout(90000);
  await noSends(page);
  await seed(page, { ...BASE, id: 'e2e-zip-venue-row', venue: '' }, '', []);
  await spaceSheet(page);
  await typeInRow(page, 'Venue / location', TYPED);
  const e = await stored(page);
  // Where the line lands (her home's address or a named place) is typedPlaceEdit's
  // call, the same as the Venue sheet's; the ZIP, state and town are kept either way.
  expect(e).toMatchObject({ venueZip: '21401', venueState: 'MD', venueCity: 'Annapolis' });
});

// ─── THE NEW VENUE PAGE (owner, 12/17/2026: "those geos should save the zipcode with the address") ────────────────
// "The address" step on the Venue page (?neu=1) shows the same capture the old sheets do (a.capture, a.captureTown,
// HostShellV2 renderVenueCapture, saveVenue). Each case: (a) a pick with a postcode, (b) a pick without one,
// (c) a typed line with a ZIP, (d) a typed line with none. The lookup is mocked; nothing leaves the page.
const NO_ZIP = { ...HIT, display_name: '100, Example Lane, Annapolis, Anne Arundel County, Maryland, United States',
  address: { ...HIT.address, postcode: undefined } };
const TOWN_HIT = { lat: '38.9784', lon: '-76.4922', name: 'Annapolis', category: 'boundary', type: 'administrative',
  display_name: 'Annapolis, Anne Arundel County, Maryland, United States',
  address: { city: 'Annapolis', county: 'Anne Arundel County', state: 'Maryland', 'ISO3166-2-lvl4': 'US-MD', postcode: '21401', country: 'United States', country_code: 'us' } };
const VBASE = { type: 'Cookout', name: 'Test Cookout', date: quietDateIn(24), startTime: '3:00 PM', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host',
  totalBudget: 800, budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example', recordKind: 'host_event' };
const KITV = '[data-parts-kit="venue"]';
// A place she described but did not name, in a known town: the page asks which one ("The address"). A named venue is its own address.
const NAMED = { ...VBASE, venue: 'A private room at a restaurant', venueKind: 'venue', venueConfirmed: true, venueCity: 'Annapolis', venueState: 'MD' };
// Her home with no town yet: the page asks "Which town?" (the town capture).
const HOME = { ...VBASE, venue: 'Our place', venueKind: 'home', venueConfirmed: true };

const bootVenue = async (page, plan, hits, reverse = null) => {
  await page.route('https://e2e-mock.invalid/**', (route) => route.fulfill({ status: 404, json: { detail: 'not found' } }));
  await page.route('https://nominatim.openstreetmap.org/**', (route) => route.fulfill({ status: 200, json: hits }));
  // Registered after the search route, so it answers first: the /reverse endpoint, counted, never live.
  if (reverse) await page.route('https://nominatim.openstreetmap.org/reverse**', reverse);
  await bootNeu(page, plan, { section: 'Venue' });
  const ask = page.locator(KITV + ' [data-vn-ask]').first();
  await expect(ask).toBeVisible();
  return ask;
};
const typeLine = async (ask, text) => {
  const box = ask.locator('input[data-venue-field]').first();
  await box.click();
  await box.pressSequentially(text, { delay: 5 });
  return box;
};

test.describe('the new Venue page keeps the ZIP with the address', () => {
  test('(a) a picked street with a postcode saves the street, town, state and ZIP', async ({ page }) => {
    test.setTimeout(90000);
    const ask = await bootVenue(page, { ...NAMED, id: 'e2e-vn-zip-a' }, [HIT]);
    await expect(ask.getByText('The address', { exact: true })).toBeVisible();
    await typeLine(ask, '100 Example Ln');
    await ask.locator('[data-venue-suggestion]').first().click();
    await ask.getByRole('button', { name: 'Save', exact: true }).click();
    await page.waitForTimeout(600);
    expect(await stored(page)).toMatchObject({ venueStreet: '100 Example Lane', venueCity: 'Annapolis', venueState: 'MD', venueZip: '21401', venueAddress: '100 Example Lane, Annapolis, MD 21401' });
  });

  test('(b) a picked street with no postcode saves the street and leaves the ZIP empty', async ({ page }) => {
    test.setTimeout(90000);
    const ask = await bootVenue(page, { ...NAMED, id: 'e2e-vn-zip-b' }, [NO_ZIP]);
    await typeLine(ask, '100 Example Ln');
    await ask.locator('[data-venue-suggestion]').first().click();
    await ask.getByRole('button', { name: 'Save', exact: true }).click();
    await page.waitForTimeout(600);
    const e = await stored(page);
    expect(e).toMatchObject({ venueStreet: '100 Example Lane', venueCity: 'Annapolis', venueState: 'MD' });
    expect(e.venueZip || '').toBe('');
  });

  test('(c) a typed street line with a ZIP and no state saves the ZIP', async ({ page }) => {
    test.setTimeout(90000);
    const ask = await bootVenue(page, { ...NAMED, id: 'e2e-vn-zip-c' }, []);
    await typeLine(ask, '100 Example Ln, Annapolis 21401');
    await ask.getByRole('button', { name: 'Save', exact: true }).click();
    await page.waitForTimeout(600);
    expect((await stored(page)).venueZip).toBe('21401');
  });

  test('(d) a typed street line with no ZIP saves none', async ({ page }) => {
    test.setTimeout(90000);
    const ask = await bootVenue(page, { ...NAMED, id: 'e2e-vn-zip-d' }, []);
    await typeLine(ask, '100 Example Ln, Annapolis, MD');
    await ask.getByRole('button', { name: 'Save', exact: true }).click();
    await page.waitForTimeout(600);
    expect((await stored(page)).venueZip || '').toBe('');
  });

  test('town capture: a picked town with a postcode saves the town, state and ZIP', async ({ page }) => {
    test.setTimeout(90000);
    const ask = await bootVenue(page, { ...HOME, id: 'e2e-vn-zip-town-pick' }, [TOWN_HIT]);
    await expect(ask.getByText('Which town?')).toBeVisible();
    await typeLine(ask, 'Annapolis');
    await ask.locator('[data-venue-suggestion]').first().click();
    await ask.getByRole('button', { name: 'Add the town', exact: true }).click();
    await page.waitForTimeout(600);
    expect(await stored(page)).toMatchObject({ venueCity: 'Annapolis', venueState: 'MD', venueZip: '21401' });
  });

  test('town capture: a typed town and ZIP saves the ZIP', async ({ page }) => {
    test.setTimeout(90000);
    const ask = await bootVenue(page, { ...HOME, id: 'e2e-vn-zip-town-typed' }, []);
    await typeLine(ask, 'Annapolis, MD 21401');
    await ask.getByRole('button', { name: 'Add the town', exact: true }).click();
    await page.waitForTimeout(600);
    expect(await stored(page)).toMatchObject({ venueCity: 'Annapolis', venueState: 'MD', venueZip: '21401' });
  });

  test('town capture: a typed street line with a ZIP and no state saves the ZIP', async ({ page }) => {
    test.setTimeout(90000);
    const ask = await bootVenue(page, { ...HOME, id: 'e2e-vn-zip-town-line' }, []);
    await typeLine(ask, '100 Example Ln, Annapolis 21401');
    await ask.getByRole('button', { name: 'Add the town', exact: true }).click();
    await page.waitForTimeout(600);
    expect((await stored(page)).venueZip).toBe('21401');
  });
});

// ─── A PICK WITH NO POSTCODE ASKS ONCE (owner, 12/17/2026) ───────────────────────────────────────────────────────
// A search result with no postcode makes ONE Nominatim /reverse call from its own lat/lon and saves the postcode it
// returns; no answer, a failed answer or no postcode leaves the ZIP empty and the pick still saves, with nothing said.
// A pick with its postcode makes no /reverse call, and neither does a typed line. Both endpoints are mocked.
test.describe('a pick with no postcode asks Nominatim\'s /reverse once', () => {
  const ZIP_BACK = { address: { postcode: '21401', country_code: 'us' } };
  // A /reverse stub that counts its calls and keeps their URLs.
  const reverseStub = (answer) => {
    const seen = [];
    return { seen, handler: (route) => { seen.push(route.request().url()); return answer(route); } };
  };
  const pickAndSave = async (page, plan, hits, stub, { waitForReverse = true } = {}) => {
    const ask = await bootVenue(page, plan, hits, stub.handler);
    await typeLine(ask, '100 Example Ln');
    await ask.locator('[data-venue-suggestion]').first().click();
    if (waitForReverse) await expect.poll(() => stub.seen.length, { timeout: 8000 }).toBe(1);
    await page.waitForTimeout(500);                       // the answer lands on the held pick
    await ask.getByRole('button', { name: 'Save', exact: true }).click();
    await page.waitForTimeout(600);
    return stored(page);
  };

  test('(e) reverse returns a postcode: it is saved as the ZIP, after one call from the pick\'s coordinates', async ({ page }) => {
    test.setTimeout(90000);
    const stub = reverseStub((route) => route.fulfill({ status: 200, json: ZIP_BACK }));
    const e = await pickAndSave(page, { ...NAMED, id: 'e2e-vn-rev-e' }, [NO_ZIP], stub);
    expect(stub.seen).toHaveLength(1);
    expect(stub.seen[0]).toMatch(/\/reverse\?.*lat=38\.97(&|$)/);
    expect(stub.seen[0]).toMatch(/lon=-76\.49(&|$)/);
    expect(e).toMatchObject({ venueStreet: '100 Example Lane', venueCity: 'Annapolis', venueState: 'MD', venueZip: '21401', venueAddress: '100 Example Lane, Annapolis, MD 21401' });
  });

  for (const [label, answer] of [
    ['returns no postcode', (route) => route.fulfill({ status: 200, json: { address: { country_code: 'us' } } })],
    ['answers with an error', (route) => route.fulfill({ status: 429, body: '<html>Too many requests</html>', contentType: 'text/html' })],
    ['cannot be reached', (route) => route.abort('internetdisconnected')],
  ]) {
    test(`(f) reverse ${label}: the ZIP stays empty, the pick still saves, and no error shows`, async ({ page }) => {
      test.setTimeout(90000);
      const stub = reverseStub(answer);
      const e = await pickAndSave(page, { ...NAMED, id: 'e2e-vn-rev-f-' + label.length }, [NO_ZIP], stub);
      expect(stub.seen).toHaveLength(1);
      expect(e).toMatchObject({ venueStreet: '100 Example Lane', venueCity: 'Annapolis', venueState: 'MD' });
      expect(e.venueZip || '').toBe('');
      await expect(page.getByText(/couldn.t look that up/i)).toHaveCount(0);
    });
  }

  test('(g) a pick that has its postcode makes no /reverse call at all', async ({ page }) => {
    test.setTimeout(90000);
    const stub = reverseStub((route) => route.fulfill({ status: 200, json: { address: { postcode: '99999', country_code: 'us' } } }));
    const e = await pickAndSave(page, { ...NAMED, id: 'e2e-vn-rev-g' }, [HIT], stub, { waitForReverse: false });
    await page.waitForTimeout(1500);                      // longer than the one-a-second gap a call would wait out
    expect(stub.seen).toHaveLength(0);
    expect(e.venueZip).toBe('21401');
  });

  test('(h) a typed line never calls /reverse, even when the lookup has a result with no postcode', async ({ page }) => {
    test.setTimeout(90000);
    const stub = reverseStub((route) => route.fulfill({ status: 200, json: ZIP_BACK }));
    const ask = await bootVenue(page, { ...NAMED, id: 'e2e-vn-rev-h' }, [NO_ZIP], stub.handler);
    await typeLine(ask, '100 Example Ln, Annapolis, MD');
    await ask.getByRole('button', { name: 'Save', exact: true }).click();
    await page.waitForTimeout(1500);
    expect(stub.seen).toHaveLength(0);
    expect((await stored(page)).venueZip || '').toBe('');
  });
});

// The lodging cockpit's "Save the venue" field wrote the text as the venue's name, so a typed address lost its ZIP.
test('the lodging cockpit venue field: a typed address keeps its ZIP, state and town', async ({ page }) => {
  test.setTimeout(90000);
  const plan = { id: 'E2E_zip_lodging', type: 'Birthday', name: "Mom's 70th", isDestination: true, venueCity: 'Santa Fe', venueState: 'NM',
    date: '2027-06-20', endDate: '2027-06-24', guestMode: 'count', guestEstimate: 24, guestCount: 24, totalBudget: 9000, budget: [], guests: [], vendors: [], timeline: [] };
  await page.addInitScript((e) => {
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, plan);
  await page.goto('./?demo=lodging');
  await page.locator('.lc-venuegap').waitFor({ state: 'visible', timeout: 20_000 });
  await page.locator('.lc-venuegap button').click();
  const field = page.locator('#lc-venue[data-venue-field]');
  await field.fill('The Lodge, 100 Example Ln, Santa Fe, NM 87501');
  await page.getByRole('button', { name: 'Save the venue' }).click();
  await page.waitForTimeout(600);
  expect(await stored(page)).toMatchObject({ venueZip: '87501', venueState: 'NM', venueCity: 'Santa Fe' });
});
