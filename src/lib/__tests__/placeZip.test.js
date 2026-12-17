// ─── ONE ZIP, ONE SOURCE (owner, 12/3/2026) ─────────────────────────────────
// "Every geocoding search input should pull the zip ... make a single source
// function for everywhere else." placeZip is that function: what the host typed
// first, then the postcode the lookup returned, and nothing else. A city alone
// never yields a ZIP. No live geocoder here: every shape below is a fixture.
import { placeZip, zip5, addressLineZip } from '../placeZip';

// The shapes our lookups return (fixtures, not live calls).
const nominatim = (postcode, country_code = 'us') => ({
  display_name: '100 Example Ln, Annapolis, Anne Arundel County, Maryland, 21401, United States',
  address: { house_number: '100', road: 'Example Ln', city: 'Annapolis', state: 'Maryland',
    'ISO3166-2-lvl4': 'US-MD', ...(postcode == null ? {} : { postcode }), country_code },
});
const google = (postal, country = 'US') => ({
  formatted_address: '100 Example Ln, Annapolis, MD 21401, USA',
  address_components: [
    { long_name: 'Annapolis', short_name: 'Annapolis', types: ['locality'] },
    { long_name: 'Maryland', short_name: 'MD', types: ['administrative_area_level_1'] },
    ...(postal == null ? [] : [{ long_name: postal, short_name: postal, types: ['postal_code'] }]),
    { long_name: 'United States', short_name: country, types: ['country'] },
  ],
});

describe('placeZip: what the lookup returned', () => {
  test('a US 5-digit postcode (OpenStreetMap)', () => {
    expect(placeZip({ geo: nominatim('21401') })).toBe('21401');
  });
  test('ZIP+4 is read as its five digits', () => {
    expect(placeZip({ geo: nominatim('21401-1234') })).toBe('21401');
    expect(placeZip({ geo: google('21401-1234') })).toBe('21401');
    expect(placeZip({ geo: { zip: '21401-1234' } })).toBe('21401');
  });
  test('a Google result reads its postal_code', () => {
    expect(placeZip({ geo: google('21401') })).toBe('21401');
  });
  test('a flat suggestion reads zip or postcode', () => {
    expect(placeZip({ geo: { zip: '21401' } })).toBe('21401');
    expect(placeZip({ geo: { postcode: '21401' } })).toBe('21401');
  });
  test('a result with no postcode gives no ZIP', () => {
    expect(placeZip({ geo: nominatim(null) })).toBe('');
    expect(placeZip({ geo: google(null) })).toBe('');
    expect(placeZip({ geo: { zip: '' } })).toBe('');
    expect(placeZip({ geo: null })).toBe('');
    expect(placeZip()).toBe('');
  });
  test('a non-US postcode is not a ZIP, even five digits', () => {
    expect(placeZip({ geo: nominatim('10115', 'de') })).toBe('');
    expect(placeZip({ geo: google('10115', 'DE') })).toBe('');
    expect(placeZip({ geo: { postcode: '10115', country: 'DE' } })).toBe('');
    expect(placeZip({ geo: nominatim('SW1A 1AA', 'gb') })).toBe('');
    expect(placeZip({ geo: { postcode: 'K1A 0B1' } })).toBe('');
  });
  test('a malformed postcode gives no ZIP', () => {
    expect(placeZip({ geo: { zip: '2140' } })).toBe('');
    expect(placeZip({ geo: { zip: '214011' } })).toBe('');
  });
});

describe('placeZip: what the host typed wins', () => {
  test('a ZIP typed at the end of the line wins over the lookup (venueFor rule, 11/21/2026)', () => {
    expect(placeZip({ typed: '100 Example Ln, Annapolis, MD 21403', geo: nominatim('21401') })).toBe('21403');
    expect(placeZip({ typed: '100 Example Ln, Annapolis, MD 21403-0001', geo: { zip: '21401' } })).toBe('21403');
  });
  test('a line with no ZIP of its own takes the lookup\'s', () => {
    expect(placeZip({ typed: '100 Example Ln, Annapolis, MD', geo: nominatim('21401') })).toBe('21401');
  });
  test('a bare ZIP typed is the ZIP', () => {
    expect(placeZip({ typed: '21401' })).toBe('21401');
    expect(placeZip({ typed: ' 21401-1234 ' })).toBe('21401');
  });
  test('a house number alone is never a ZIP', () => {
    expect(placeZip({ typed: '12345' + ' ' })).toBe('12345'); // a bare 5-digit line IS a ZIP answer
    expect(placeZip({ typed: '12 Elm St' })).toBe('');
    expect(placeZip({ typed: '12345 Elm St' })).toBe('');
  });
  test('a city alone never yields a ZIP', () => {
    expect(placeZip({ typed: 'Annapolis, MD' })).toBe('');
    expect(placeZip({ typed: 'Annapolis' })).toBe('');
    expect(placeZip({ typed: 'Annapolis, MD', geo: { cityName: 'Annapolis', stateCode: 'MD' } })).toBe('');
  });
});

describe('zip5: one ZIP, whole', () => {
  test('reads a whole ZIP or ZIP+4, nothing else', () => {
    expect(zip5('21401')).toBe('21401');
    expect(zip5('21401-1234')).toBe('21401');
    expect(zip5(' 21401 ')).toBe('21401');
    expect(zip5('Annapolis, MD 21401')).toBe('');
    expect(zip5('2140')).toBe('');
    expect(zip5(null)).toBe('');
  });
});

describe('addressLineZip: a street line whose town ends in a ZIP, with no state', () => {
  test('reads the ZIP after a street part', () => {
    expect(addressLineZip('100 Example Ln, Annapolis 21401')).toBe('21401');
    expect(addressLineZip('100 Example Ln, Annapolis, 21401-1234')).toBe('21401');
    expect(addressLineZip('Elm Hall, 100 Example Ln, Annapolis 21401')).toBe('21401');
  });
  test('reads nothing without a street part, or without a ZIP', () => {
    for (const s of ['Hangar Annapolis 21401', 'Lot 12345', 'Elm Hall, Lot 12345', '12345 Elm St', '12345 Elm St, Annapolis', '100 Example Ln, Annapolis', '', null]) {
      expect(addressLineZip(s)).toBe('');
    }
  });
});
