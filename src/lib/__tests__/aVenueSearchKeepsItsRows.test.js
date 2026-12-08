// ─── A VENUE SEARCH KEEPS ITS ROWS AND ITS ZIP (owner report, 12/7/2026) ─────
// "Some venue geo search outputs aren't showing and saving zip with address
// find." Each test names one way a lookup result was dropped or lost its ZIP.
// The lookup (OpenStreetMap Nominatim) is a fixture here, never live. Every
// address is made up. The shell's wiring is in
// hostv2/e2e/aVenueSearchKeepsItsRows.spec.mjs.
import { nominatimToSuggestion, keepPickAfterEdit } from '../addressSuggest';
import { nominatimSuggestions, latestOnly, LOOKUP_FAILED } from '../addressLookup';
import { placeZip } from '../placeZip';
import { setVenue, venueFor } from '../venueFor';
import { typedPlaceEdit, typedAddressFields } from '../typedPlaceEdit';
import { townFieldsToPersist } from '../townFieldsToPersist';
import { readState } from '../cityText';

const ROW = {
  name: '', display_name: '100, Example Ln, Annapolis, Anne Arundel County, Maryland, 21401, United States',
  lat: '38.97', lon: '-76.49',
  address: { house_number: '100', road: 'Example Ln', city: 'Annapolis', state: 'Maryland',
    'ISO3166-2-lvl4': 'US-MD', postcode: '21401', country_code: 'us' },
};
const withAddress = (over) => ({ ...ROW, address: { ...ROW.address, ...over } });

describe('c. a row names its town and state from what the lookup does return', () => {
  test('a suburb-only row still has a town', () => {
    const { city, ...rest } = ROW.address;
    const s = nominatimToSuggestion({ ...ROW, address: { ...rest, suburb: 'Eastport' } });
    expect(s.cityName).toBe('Eastport');
    expect(s.line).toBe('100 Example Ln, Eastport, MD 21401');
  });
  test.each(['municipality', 'borough'])('a %s-only row still has a town', (key) => {
    const { city, ...rest } = ROW.address;
    expect(nominatimToSuggestion({ ...ROW, address: { ...rest, [key]: 'Somewhere' } }).cityName).toBe('Somewhere');
  });
  test('a county is not a town: a county-only row names no town', () => {
    const { city, ...rest } = ROW.address;
    expect(nominatimToSuggestion({ ...ROW, address: { ...rest, county: 'Anne Arundel County' } }).cityName).toBe('');
  });
  test('a real city wins over a suburb', () => {
    expect(nominatimToSuggestion(withAddress({ suburb: 'Eastport' })).cityName).toBe('Annapolis');
  });
  test('a row with no ISO code gets its state from the state name', () => {
    const { ['ISO3166-2-lvl4']: _iso, ...rest } = ROW.address;
    const s = nominatimToSuggestion({ ...ROW, address: rest });
    expect(s.stateCode).toBe('MD');
    expect(s.line).toBe('100 Example Ln, Annapolis, MD 21401');
  });
  test('a state name nobody knows gives no state (nothing is guessed)', () => {
    const { ['ISO3166-2-lvl4']: _iso, ...rest } = ROW.address;
    expect(nominatimToSuggestion({ ...ROW, address: { ...rest, state: 'Atlantis' } }).stateCode).toBe('');
  });
});

describe('f. a postcode with several values keeps the first valid ZIP', () => {
  test('"21401;21403" is 21401', () => {
    expect(placeZip({ geo: withAddress({ postcode: '21401;21403' }) })).toBe('21401');
  });
  test('the first value may be junk', () => {
    expect(placeZip({ geo: withAddress({ postcode: 'n/a;21403' }) })).toBe('21403');
  });
  test('a single ZIP+4 and a non-US code are unchanged', () => {
    expect(placeZip({ geo: withAddress({ postcode: '21401-1234' }) })).toBe('21401');
    expect(placeZip({ geo: withAddress({ postcode: '21401;21403', country_code: 'de' }) })).toBe('');
  });
});

describe('d. editing the street of a pick keeps the pick\'s town, state and ZIP', () => {
  const PICK = nominatimToSuggestion(ROW);   // "100 Example Ln, Annapolis, MD 21401"
  test('only the house number changed: the pick is kept with the typed street', () => {
    const kept = keepPickAfterEdit(PICK, '102 Example Ln, Annapolis, MD 21401');
    expect(kept).toMatchObject({ street: '102 Example Ln', cityName: 'Annapolis', stateCode: 'MD', zip: '21401' });
  });
  test('the old house\'s coordinates are dropped, not carried to the new number', () => {
    const kept = keepPickAfterEdit(PICK, '102 Example Ln, Annapolis, MD 21401');
    expect(kept.lat).toBeNull();
    expect(kept.lon).toBeNull();
  });
  test('an untouched line keeps the pick whole, coordinates and all', () => {
    expect(keepPickAfterEdit(PICK, PICK.line)).toBe(PICK);
  });
  test('"Md" typed for "MD" is the same tail', () => {
    expect(keepPickAfterEdit(PICK, '102 Example Ln, Annapolis, Md 21401')).not.toBeNull();
  });
  test('a tail that no longer matches drops the pick', () => {
    expect(keepPickAfterEdit(PICK, '102 Example Ln, Annapolis, MD 21403')).toBeNull();
    expect(keepPickAfterEdit(PICK, '102 Example Ln, Bowie, MD 21401')).toBeNull();
    expect(keepPickAfterEdit(PICK, '102 Example Ln')).toBeNull();
    expect(keepPickAfterEdit(PICK, 'Annapolis, MD 21401')).toBeNull();   // no street left
  });
  test('a tail glued to other letters is not the tail', () => {
    expect(keepPickAfterEdit(PICK, '102 Example LnAnnapolis, MD 21401')).toBeNull();
  });
  test('no pick, or a pick with no street, keeps nothing', () => {
    expect(keepPickAfterEdit(null, '102 Example Ln, Annapolis, MD 21401')).toBeNull();
    expect(keepPickAfterEdit({ ...PICK, street: '' }, '102 Example Ln, Annapolis, MD 21401')).toBeNull();
  });
  test('saved through setVenue, the edited pick still saves city, state and ZIP and the typed street', () => {
    const typed = '102 Example Ln, Annapolis, MD 21401';
    const patch = setVenue({}, { resolved: keepPickAfterEdit(PICK, typed), typed });
    expect(patch).toMatchObject({ venueStreet: '102 Example Ln', venueCity: 'Annapolis', venueState: 'MD', venueZip: '21401',
      venueAddress: '102 Example Ln, Annapolis, MD 21401', venueLat: null, venueLon: null });
  });
  test('a named pick keeps its name in front of the edited street', () => {
    const named = nominatimToSuggestion({ ...ROW, name: 'Elm Court Hall' });
    const kept = keepPickAfterEdit(named, 'Elm Court Hall, 102 Example Ln, Annapolis, MD 21401');
    expect(kept).toMatchObject({ street: '102 Example Ln', name: 'Elm Court Hall' });
  });
});

describe('e. a pick with no street saves its town, state and ZIP as fields', () => {
  const HALL = nominatimToSuggestion({ name: 'Example Hall', display_name: 'Example Hall, Annapolis, Maryland, 21401, United States',
    lat: '38.97', lon: '-76.49', address: { city: 'Annapolis', state: 'Maryland', 'ISO3166-2-lvl4': 'US-MD', postcode: '21401', country_code: 'us' } });
  test('the pick has no street but has a ZIP', () => {
    expect(HALL.street).toBe('');
    expect(HALL.zip).toBe('21401');
  });
  test('saved by typedPlaceEdit, venueCity, venueState and venueZip are fields; the address stays empty', () => {
    const { patch } = typedPlaceEdit({}, HALL.line, { city: HALL.city, pick: HALL });
    expect(patch).toMatchObject({ venue: 'Example Hall, Annapolis, MD 21401', venueCity: 'Annapolis', venueState: 'MD', venueZip: '21401' });
    expect(patch.venueAddress || '').toBe('');
  });
  test('a ZIP the host typed after the pick still wins', () => {
    const { patch } = typedPlaceEdit({}, 'Example Hall, Annapolis, MD 21403', { city: HALL.city, pick: HALL });
    expect(patch.venueZip).toBe('21403');
  });
  test('the venue reads the ZIP back from the field', () => {
    const { patch } = typedPlaceEdit({}, HALL.line, { pick: HALL });
    expect(venueFor(patch).zip).toBe('21401');
  });
  test('the ZIP is a field even when the line has no state to read it after', () => {
    // A row whose state the lookup did not give: the line reads "Example Hall, Annapolis 21401",
    // which no "<STATE> <ZIP>" reader can place, so the pick itself must carry the ZIP.
    const noState = nominatimToSuggestion({ name: 'Example Hall', display_name: 'Example Hall, Annapolis, 21401, United States',
      address: { city: 'Annapolis', postcode: '21401', country_code: 'us' } });
    expect(noState.line).toBe('Example Hall, Annapolis 21401');
    const { patch } = typedPlaceEdit({}, noState.line, { pick: noState });
    expect(patch).toMatchObject({ venueCity: 'Annapolis', venueZip: '21401' });
    expect(patch.venueAddress || '').toBe('');
  });
  test('a pick with no ZIP saves none (nothing is guessed)', () => {
    const noZip = nominatimToSuggestion({ ...ROW, address: { city: 'Annapolis', state: 'Maryland', 'ISO3166-2-lvl4': 'US-MD', country_code: 'us' }, name: 'Example Hall' });
    const { patch } = typedPlaceEdit({}, noZip.line, { pick: noZip });
    expect(patch.venueZip || '').toBe('');
  });
});

describe('a typed "Md" is Maryland, with and without a ZIP', () => {
  // A made-up analog of an address typed in Create's town field and on the Venue sheet.
  const WITH = '8100 Example Way, Greenbelt, Md 20770';
  const WITHOUT = '8100 Example Way, Greenbelt, Md';
  test('Create\'s town field (the sentence reader) already reads both', () => {
    expect(townFieldsToPersist(WITH)).toMatchObject({ venueAddress: '8100 Example Way', venueCity: 'Greenbelt', venueState: 'MD', venueZip: '20770' });
    expect(townFieldsToPersist(WITHOUT)).toMatchObject({ venueAddress: '8100 Example Way', venueCity: 'Greenbelt', venueState: 'MD' });
  });
  test('"<State> <ZIP>" reads a capitalized code after a comma', () => {
    expect(readState(WITH)).toMatchObject({ zip: '20770', code: 'MD' });
  });
  test('an ordinary word is still not a state', () => {
    // The full policy table is oneReaderForTheState.test.js: a code that is also
    // a word counts only after a comma ("Hall, in 46201" is Indiana by the owner's rule).
    expect(readState('Example Hall in 46201')).toBeNull();
    expect(readState('Example Hall Or 46201')).toBeNull();
  });
  test('an address typed on the Venue sheet keeps its ZIP, state and town', () => {
    expect(typedAddressFields(WITH)).toMatchObject({ venueZip: '20770', venueState: 'MD', venueCity: 'Greenbelt' });
    expect(typedPlaceEdit({}, WITH).patch).toMatchObject({ venueZip: '20770', venueState: 'MD', venueCity: 'Greenbelt' });
  });
  test('with no ZIP it still keeps the state and town, and no ZIP', () => {
    const f = typedAddressFields(WITHOUT);
    expect(f).toMatchObject({ venueState: 'MD', venueCity: 'Greenbelt' });
    expect(f.venueZip || '').toBe('');
  });
  test('a street alone keeps no town (nothing is guessed)', () => {
    expect(typedAddressFields('200 Example Ln')).toEqual({ venueAddress: '200 Example Ln' });
  });
});

describe('S1. a lookup that failed is not an empty list', () => {
  const res = (ok, body) => ({ ok, status: ok ? 200 : 429, json: async () => body });
  test('a 429 throws, so the shell can say so', async () => {
    await expect(nominatimSuggestions(res(false, '<html>Too many requests</html>'))).rejects.toThrow();
  });
  test('a body that is not a list throws', async () => {
    await expect(nominatimSuggestions(res(true, { error: 'x' }))).rejects.toThrow();
  });
  test('an honest empty list is an empty list', async () => {
    await expect(nominatimSuggestions(res(true, []))).resolves.toEqual([]);
  });
  test('rows are read whole and led by the host\'s state', async () => {
    const other = withAddress({ state: 'California', 'ISO3166-2-lvl4': 'US-CA', postcode: '90001' });
    const out = await nominatimSuggestions(res(true, [other, ROW]), 'MD');
    expect(out.map((s) => s.stateCode)).toEqual(['MD', 'CA']);
  });
  test('the calm line says what to do next', () => {
    expect(LOOKUP_FAILED).toBe('We couldn’t look that up. Type the address and we’ll save it as typed.');
  });
});

describe('S1. only the latest response is applied', () => {
  test('an earlier request is stale once a later one started', () => {
    const g = latestOnly();
    const a = g.next(), b = g.next();
    expect(g.isLatest(a)).toBe(false);
    expect(g.isLatest(b)).toBe(true);
  });
});
