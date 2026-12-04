// ─── A GOOGLE PICK GETS ITS ZIP FROM THE FREE LOOKUP (owner, 12/3/2026) ──────
// "We always want the zip." Google's autocomplete predictions carry no postcode,
// and the place-details call that has one is billed. So a picked Google
// suggestion is sent, once, to the free OpenStreetMap lookup the app already
// uses (limit 1, US only), and that result is read by placeZip.
//   - A ZIP found is saved.
//   - None found: the place is kept, the ZIP left empty, nothing said.
//   - Never a ZIP from a city alone: only an address-level hit on the same
//     street counts.
//   - One request per pick, no retry; none at all for a pick that already
//     carries its ZIP or street (OpenStreetMap's own suggestions).
// fetch is mocked: no live geocoder is called.
import { zipForPick } from '../addressSuggest';
import { addressPickFields } from '../venueFor';

const GOOGLE = { label: '100 Example Ln, Annapolis, MD, USA', city: '', source: 'google' };
const HIT = {
  name: '', display_name: '100, Example Lane, Annapolis, Anne Arundel County, Maryland, 21401, United States',
  lat: '38.97', lon: '-76.49',
  address: { house_number: '100', road: 'Example Lane', town: 'Annapolis', state: 'Maryland',
    'ISO3166-2-lvl4': 'US-MD', postcode: '21401', country_code: 'us' },
};
const CITY_HIT = {
  name: 'Annapolis', display_name: 'Annapolis, Anne Arundel County, Maryland, 21401, United States',
  address: { city: 'Annapolis', state: 'Maryland', 'ISO3166-2-lvl4': 'US-MD', postcode: '21401', country_code: 'us' },
};

let calls;
const mockFetch = (body, { fail = false } = {}) => {
  calls = [];
  global.fetch = jest.fn((url) => {
    calls.push(String(url));
    if (fail) return Promise.reject(new Error('offline'));
    return Promise.resolve({ ok: true, json: () => Promise.resolve(body) });
  });
};
afterEach(() => { delete global.fetch; });

describe('zipForPick', () => {
  test('a Google pick gains the ZIP from the OpenStreetMap result', async () => {
    mockFetch([HIT]);
    expect(await zipForPick(GOOGLE)).toBe('21401');
  });

  test('exactly one request per pick: limit 1, US only, the full label', async () => {
    mockFetch([HIT]);
    await zipForPick(GOOGLE);
    expect(calls).toHaveLength(1);
    const u = new URL(calls[0]);
    expect(u.origin + u.pathname).toBe('https://nominatim.openstreetmap.org/search');
    expect(u.searchParams.get('limit')).toBe('1');
    expect(u.searchParams.get('countrycodes')).toBe('us');
    expect(u.searchParams.get('addressdetails')).toBe('1');
    expect(u.searchParams.get('q')).toBe(GOOGLE.label);
  });

  test('a miss keeps no ZIP and throws nothing', async () => {
    mockFetch([]);
    await expect(zipForPick(GOOGLE)).resolves.toBe('');
    expect(calls).toHaveLength(1);
  });

  test('offline keeps no ZIP, throws nothing, and does not retry', async () => {
    mockFetch(null, { fail: true });
    await expect(zipForPick(GOOGLE)).resolves.toBe('');
    expect(calls).toHaveLength(1);
  });

  test('never a ZIP from a city alone', async () => {
    mockFetch([CITY_HIT]);
    expect(await zipForPick({ label: 'Annapolis, MD, USA', city: '', source: 'google' })).toBe('');
  });

  test('a hit on a different street is not this place', async () => {
    mockFetch([{ ...HIT, address: { ...HIT.address, road: 'Other Road' } }]);
    expect(await zipForPick(GOOGLE)).toBe('');
  });

  test('a pick that already has its street or ZIP makes no request', async () => {
    mockFetch([HIT]);
    expect(await zipForPick({ label: 'x', street: '100 Example Lane', zip: '21401' })).toBe('21401');
    expect(await zipForPick({ label: 'x', street: '100 Example Lane', zip: '' })).toBe('');
    expect(await zipForPick(null)).toBe('');
    // An OpenStreetMap suggestion with no street (a park) is not asked again.
    expect(await zipForPick({ label: 'Quiet Waters Park, Annapolis', street: '', zip: '', stateCode: 'MD' })).toBe('');
    expect(calls).toHaveLength(0);
  });
});

describe('address fields save a Google pick\'s ZIP', () => {
  const PLACE = { recordKind: 'host_event', venue: 'Lake House', venueKind: 'venue', venueCity: 'Annapolis', venueState: 'MD' };
  test('the label it left in the field saves with its ZIP', () => {
    expect(addressPickFields(PLACE, { ...GOOGLE, zip: '21401' }, GOOGLE.label))
      .toEqual({ venueAddress: GOOGLE.label, venueZip: '21401' });
  });
  test('without a ZIP it is saved as typed (null: the caller keeps the text)', () => {
    expect(addressPickFields(PLACE, { ...GOOGLE, zip: '' }, GOOGLE.label)).toBeNull();
  });
  test('a line retyped away from the pick does not take its ZIP', () => {
    expect(addressPickFields(PLACE, { ...GOOGLE, zip: '21401' }, '9 Other Rd, Annapolis, MD')).toBeNull();
  });
});
