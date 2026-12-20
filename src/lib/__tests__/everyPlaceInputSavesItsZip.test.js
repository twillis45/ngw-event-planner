// ─── EVERY PLACE INPUT SAVES ITS ZIP (owner, 12/3/2026) ──────────────────────
// "Every geocoding search input should pull the zip." One test per call site:
// each runs the exact lib call that input makes, with a lookup fixture (never a
// live geocoder), and proves venueZip is saved. The shell's wiring is pinned in
// hostv2/test/everyPlaceInputSavesItsZip.test.mjs (vitest), and the rendered
// inputs in hostv2/e2e/everyPlaceInputSavesItsZip.spec.mjs.
//
// Not covered, by ruling: the lodging Place and backup fields (HostShellV2
// AddressField for hotelName / backups[i].name) have no ZIP slot, and no schema
// is invented for them. The Google Places branch of fetchAddressSuggestions
// returns predictions without a postcode; a details call per pick is the
// owner's billing decision. App.js (CRA) is frozen.
import { nominatimToSuggestion } from '../addressSuggest';
import { setVenue, addressPickFields, venueFor } from '../venueFor';
import { townFieldsToPersist, bareTownFields, townChipFields } from '../townFieldsToPersist';
import { parseSmartEventText } from '../smartParseEvent';
import { typedPlaceEdit, typedAddressFields } from '../typedPlaceEdit';

// One OpenStreetMap result, as fetchAddressSuggestions receives it.
const OSM = {
  name: '', display_name: '100, Example Ln, Annapolis, Anne Arundel County, Maryland, 21401, United States',
  lat: '38.97', lon: '-76.49',
  address: { house_number: '100', road: 'Example Ln', city: 'Annapolis', state: 'Maryland',
    'ISO3166-2-lvl4': 'US-MD', postcode: '21401-1234', country_code: 'us' },
};
const PICK = nominatimToSuggestion(OSM);
const BACKYARD = { recordKind: 'host_event', venue: 'Backyard', venueKind: 'home', venueConfirmed: true, venueCity: 'Annapolis', venueState: 'MD' };

describe('A. each call site saves the ZIP', () => {
  test('the lookup reader keeps the postcode (addressSuggest)', () => {
    expect(PICK.zip).toBe('21401');
    expect(PICK.line).toBe('100 Example Ln, Annapolis, MD 21401');
  });

  test('venue picker: a picked address saves venueZip', () => {
    const patch = setVenue({}, { resolved: PICK });
    expect(patch.venueZip).toBe('21401');
    expect(patch.venueAddress).toBe('100 Example Ln, Annapolis, MD 21401');
  });

  test('venue picker: a ZIP the host typed after picking wins', () => {
    const patch = setVenue({}, { resolved: PICK, typed: '100 Example Ln, Annapolis, MD 21403' });
    expect(patch.venueZip).toBe('21403');
    expect(patch.venueAddress).toBe('100 Example Ln, Annapolis, MD 21403');
  });

  test('"Add the address" under the venue name: a picked address saves venueZip and keeps the name', () => {
    const patch = addressPickFields(BACKYARD, PICK, PICK.line);
    expect(patch.venueZip).toBe('21401');
    expect(patch.venueStreet).toBe('100 Example Ln');
    expect(patch.venueAddress).toBe('100 Example Ln, Annapolis, MD 21401');
    expect(patch).not.toHaveProperty('venue');
    expect(patch).not.toHaveProperty('venueKind');
    expect(patch).not.toHaveProperty('venueConfirmed');
    const after = venueFor({ ...BACKYARD, ...patch });
    expect(after.name).toBe('Backyard');
    expect(after.zip).toBe('21401');
  });

  test('arrival note (edits venueAddress): a picked address saves venueZip', () => {
    const patch = addressPickFields({ ...BACKYARD, venueAddress: '' }, PICK, PICK.line);
    expect(patch.venueZip).toBe('21401');
  });

  test('address fields: the label the pick left in the field (unchanged UI) still saves the ZIP', () => {
    // OpenStreetMap's label starts "100, Example Ln, ..." and has no ZIP in it.
    expect(PICK.label).toBe('100, Example Ln, Annapolis');
    expect(addressPickFields(BACKYARD, PICK, PICK.label).venueZip).toBe('21401');
  });

  test('address fields: a street retyped away from the pick is saved as typed, no lookup parts', () => {
    expect(addressPickFields(BACKYARD, PICK, '9 Other Rd')).toBeNull();
    expect(addressPickFields(BACKYARD, null, PICK.line)).toBeNull();
  });

  test('address fields: a ZIP typed at the end of the picked line wins', () => {
    expect(addressPickFields(BACKYARD, PICK, '100 Example Ln, Annapolis, MD 21403').venueZip).toBe('21403');
  });

  test('city chips (saveCity): a ZIP typed saves venueZip', () => {
    expect(townChipFields('21401')).toEqual({ venueCity: '21401', venueZip: '21401' });
    expect(townChipFields('21401-1234')).toEqual({ venueCity: '21401', venueZip: '21401' });
  });

  test('city chips (saveCity): a town clears the old ZIP and never invents one', () => {
    expect(townChipFields('Annapolis, MD')).toEqual({ venueCity: 'Annapolis', venueState: 'MD', venueZip: '' });
    expect(townChipFields('Annapolis')).toBeNull();
  });

  test('setVenue with typed town text: a ZIP saves venueZip', () => {
    expect(setVenue({}, { name: 'Elm Hall', locationText: '21401' }).venueZip).toBe('21401');
    expect(setVenue({}, { name: 'Elm Hall', locationText: 'Annapolis, MD' })).not.toHaveProperty('venueZip');
  });

  test('venue box, a bare ZIP: saves venueZip', () => {
    expect(bareTownFields('21401')).toEqual({ venueCity: '21401', venueZip: '21401' });
    expect(bareTownFields('21401-1234')).toEqual({ venueCity: '21401', venueZip: '21401' });
  });

  test('create "Which town?" chip: a full address saves venueZip', () => {
    expect(townFieldsToPersist('100 Example Ln, Annapolis, MD 21401').venueZip).toBe('21401');
  });

  test('create sentence: a ZIP said saves venueZip', () => {
    const p = parseSmartEventText('Game night for 8 at 100 Example Ln, Annapolis, MD 21401 on Friday');
    expect(townFieldsToPersist('', p).venueZip).toBe('21401');
  });
});

// ─── B. THE AUDIT OF 12/17/2026 (owner: "those geos should save the zipcode with the address") ───────────────
// Each case below is one door a place goes in by, with a lookup fixture (never a live geocoder) or a typed
// line. (a) a pick with a postcode and (c) a typed line with a ZIP keep it; (b) a pick with no postcode and
// (d) a typed line with none leave it empty: nothing is guessed.
const OSM_NO_ZIP = { ...OSM, display_name: '100, Example Ln, Annapolis, Anne Arundel County, Maryland, United States',
  address: { house_number: '100', road: 'Example Ln', city: 'Annapolis', state: 'Maryland', 'ISO3166-2-lvl4': 'US-MD', country_code: 'us' } };
const HALL = nominatimToSuggestion({ name: 'Elm Hall', display_name: 'Elm Hall, Elm St, Annapolis, Maryland, 21401, United States', lat: '38.97', lon: '-76.49',
  address: { road: 'Elm St', city: 'Annapolis', state: 'Maryland', 'ISO3166-2-lvl4': 'US-MD', postcode: '21401', country_code: 'us' } });
const TOWN = nominatimToSuggestion({ name: 'Annapolis', display_name: 'Annapolis, Anne Arundel County, Maryland, United States', lat: '38.97', lon: '-76.49',
  address: { city: 'Annapolis', state: 'Maryland', 'ISO3166-2-lvl4': 'US-MD', postcode: '21401', country_code: 'us' } });
const NONE = { recordKind: 'host_event' };

describe('B. (a) a pick with a postcode keeps it, whatever the pick is', () => {
  test('a named hall keeps its name and its ZIP (the Venue capture, new page and old)', () => {
    const p = setVenue(NONE, { resolved: HALL, typed: HALL.line });
    expect(p).toMatchObject({ venue: 'Elm Hall', venueStreet: 'Elm St', venueZip: '21401' });
  });
  test('a town picked in the town capture keeps its ZIP (typedPlaceEdit with the pick)', () => {
    expect(typedPlaceEdit(NONE, TOWN.line, { pick: TOWN }).patch).toMatchObject({ venueCity: 'Annapolis', venueState: 'MD', venueZip: '21401' });
  });
});

describe('B. (b) a pick with no postcode: the ZIP stays empty, never invented', () => {
  const NZ = nominatimToSuggestion(OSM_NO_ZIP);
  test('the lookup reader finds none', () => { expect(NZ.zip).toBe(''); });
  test('venue picker and address rows save the street, town and state and an empty ZIP', () => {
    const v = setVenue(NONE, { resolved: NZ, typed: NZ.line });
    expect(v).toMatchObject({ venueStreet: '100 Example Ln', venueCity: 'Annapolis', venueState: 'MD', venueZip: '' });
    expect(addressPickFields(BACKYARD, NZ, NZ.label)).toMatchObject({ venueZip: '' });
  });
});

describe('B. (c) a typed line with a ZIP keeps it, with or without a state before it', () => {
  test.each([
    '100 Example Ln, Annapolis 21401',
    '100 Example Ln, Annapolis, 21401',
    '100 Example Ln, Annapolis 21401-1234',
  ])('an address line (a street with its town and ZIP): %s', (line) => {
    expect(typedPlaceEdit(NONE, line).patch.venueZip).toBe('21401');
    expect(typedAddressFields(line)).toMatchObject({ venueAddress: line, venueZip: '21401' });
    expect(venueFor({ ...NONE, ...typedAddressFields(line) }).zip).toBe('21401');
  });
  test('the Create flow and the home "Which town?" box (townFieldsToPersist) keep it too', () => {
    expect(townFieldsToPersist('100 Example Ln, Annapolis 21401').venueZip).toBe('21401');
    expect(townFieldsToPersist('100 Example Ln, Annapolis, 21401').venueZip).toBe('21401');
  });
  test('a named place with a street and a ZIP: Elm Hall, 100 Example Ln, Annapolis 21401', () => {
    expect(typedPlaceEdit(NONE, 'Elm Hall, 100 Example Ln, Annapolis 21401').patch.venueZip).toBe('21401');
  });
});

describe('B. (d) a typed line with no ZIP, or only digits that are not one: none saved', () => {
  test.each(['100 Example Ln, Annapolis, MD', '100 Example Ln, Annapolis', 'Lot 12345', 'Studio 54', 'Hangar Annapolis 21401',
    '12345 Elm St', '12345 Elm St, Annapolis', 'Elm Hall, Lot 12345'])('%s', (line) => {
    expect(typedAddressFields(line)).not.toHaveProperty('venueZip');
    expect(typedPlaceEdit(NONE, line).patch.venueZip || '').toBe('');
    expect(townFieldsToPersist(line).venueZip || '').toBe('');
  });
});
