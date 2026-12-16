// ─── A VENUE OUTSIDE THE US, READ WHOLE (owner 12/15/2026: "find nizuc.com for venue") ──
// A pick from the address lookup outside the US kept its town and dropped its country, its region
// and its postcode, so "Nizuc Resort & Spa" saved as a venue whose town was said twice and whose
// weather was asked for by the venue's own name. The lookup is a recorded-shape fixture, never live.
import rows from './fixtures/nominatimNizuc.json';
import { nominatimToSuggestion, preferState } from '../addressSuggest';
import { setVenue, venueFor, formatVenueAddress } from '../venueFor';
import { typedPlaceEdit } from '../typedPlaceEdit';
import { eventGeoQuery } from '../eventGeoQuery';
import { placeZip } from '../placeZip';

const MX = rows[0];
const US = {
  name: '', display_name: '100, Example Ln, Annapolis, Anne Arundel County, Maryland, 21401, United States',
  lat: '38.97', lon: '-76.49',
  address: { house_number: '100', road: 'Example Ln', city: 'Annapolis', state: 'Maryland',
    'ISO3166-2-lvl4': 'US-MD', postcode: '21401', country_code: 'us' },
};

describe('a. the suggestion keeps what the lookup returned outside the US', () => {
  const s = nominatimToSuggestion(MX);
  test('country, region and postcode are carried; no fake state code', () => {
    expect(s.countryCode).toBe('MX');
    expect(s.countryName).toBe('Mexico');
    expect(s.region).toBe('Quintana Roo');
    expect(s.regionCode).toBe('ROO');
    expect(s.postcode).toBe('77500');
    expect(s.stateCode).toBe('');
    expect(s.zip).toBe('');
  });
  test('the line is the one the host reads: name, town, region, country', () => {
    expect(s.line).toBe('Nizuc Resort & Spa, Punta Brava, Quintana Roo, Mexico');
  });
  test('a US row is byte-identical: none of the new keys appear', () => {
    expect(Object.keys(nominatimToSuggestion(US)).sort()).toEqual(
      ['city', 'cityName', 'label', 'lat', 'line', 'lon', 'name', 'stateCode', 'street', 'zip']);
  });
  test('a postcode outside the US is never a ZIP, even at five digits', () => {
    expect(placeZip({ geo: MX })).toBe('');
  });
  test('order only, never filter: a Mexico row is neither hidden nor promoted by the host state', () => {
    const sugs = [s, nominatimToSuggestion(US)];
    expect(preferState(sugs, 'MD').map((x) => x.stateCode)).toEqual(['MD', '']);
    expect(preferState(sugs, 'MD')).toHaveLength(2);
    expect(preferState(sugs, '')).toEqual(sugs);
  });
});

describe('b. picking it saves the country and region through the one write path', () => {
  const s = nominatimToSuggestion(MX);
  const { patch } = typedPlaceEdit({}, s.line, { city: s.city, pick: s });
  test('the patch names the place and where it is, as fields', () => {
    expect(patch.venue).toBe('Nizuc Resort & Spa');
    expect(patch.venueCity).toBe('Punta Brava');
    expect(patch.venueRegion).toBe('Quintana Roo');
    expect(patch.venueCountry).toBe('MX');
    expect(patch.venuePostcode).toBe('77500');
    expect(patch.venueState || '').toBe('');
  });
  const vf = venueFor(patch);
  test('venueFor publishes them: one town line, no town said twice', () => {
    expect(vf.country).toBe('MX');
    expect(vf.countryName).toBe('Mexico');
    expect(vf.region).toBe('Quintana Roo');
    expect(vf.postcode).toBe('77500');
    expect(vf.state).toBe('');
    expect(vf.townLine).toBe('Punta Brava, Quintana Roo, Mexico');
    expect(vf.displayLine).toBe('Nizuc Resort & Spa · Punta Brava, Quintana Roo, Mexico');
    expect(vf.mapsQuery).toBe('Nizuc Resort & Spa, Punta Brava, Quintana Roo, Mexico');
    expect(formatVenueAddress(patch, { style: 'town' })).toBe('Punta Brava, Quintana Roo, Mexico');
    expect(vf.isSet).toBe(true);
  });
  test('the weather is asked for the town and its country, not the venue name', () => {
    expect(eventGeoQuery(patch)).toBe('Punta Brava,,MX');
  });
  test('a US place keeps no region or country', () => {
    const u = venueFor({ venue: 'The Boathouse', venueCity: 'Annapolis', venueState: 'MD', venueZip: '21401' });
    expect(u.region).toBe('');
    expect(u.townLine).toBe('Annapolis, MD 21401');
  });
  test('a street pick outside the US keeps its country too', () => {
    const street = nominatimToSuggestion({ ...MX, name: '', address: { ...MX.address, tourism: undefined, road: 'Carretera Cancún-Tulum', house_number: '' } });
    const p = setVenue({}, { resolved: street, typed: street.line });
    expect(p.venueCountry).toBe('MX');
    expect(p.venueRegion).toBe('Quintana Roo');
    expect(p.venueZip).toBe('');
    expect(venueFor(p).fullAddress).toBe('Carretera Cancún-Tulum, Punta Brava, Quintana Roo, Mexico');
  });
  test('a pick the host retyped is saved as typed, with no country guessed', () => {
    const typed = typedPlaceEdit({}, 'The big hotel', { city: s.city, pick: s }).patch;
    expect(typed.venue).toBe('The big hotel');
    expect(typed.venueCountry).toBeUndefined();
  });
});
