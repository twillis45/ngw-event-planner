// ─── COUPLES TRIP: WHICH SENTENCES REACH IT, AND WHICH MUST NOT MOVE ─────────
// Owner approval 12/10/2026. The rule routes a trip for two; this file pins both
// halves: the phrases that now resolve to Couples Trip, and the neighbors that
// were already resolving elsewhere and must keep doing so (honeymoon, a bare
// cruise or getaway, anniversary dinners and parties, group trips, bachelor and
// bachelorette weekends).
import { resolveCanonicalType, EVENT_TAXONOMY, solveFamilyFor } from '../eventTaxonomy.mjs';
import { HOST_TYPES } from '../smartParseEvent';
import { proposedVendorCategories } from '../vendorCategoriesByType';
import { identityStatement } from '../eventIdentity';
import { momentsForType } from '../momentLibrary';

describe('what now routes to Couples Trip', () => {
  test.each([
    'Couples getaway to Napa',
    "couple's trip to Lisbon",
    'couples vacation in March',
    'a romantic getaway for two',
    'babymoon in Hawaii',
    'anniversary trip to Charleston',
    'wedding anniversary weekend trip to Savannah',
    'couples cruise to Alaska',
    'a getaway for two',
    'vacation for 2',
  ])('"%s"', (text) => {
    expect(resolveCanonicalType(text.toLowerCase())).toBe('Couples Trip');
  });
});

describe('what must NOT move', () => {
  test.each([
    ['honeymoon in bali', 'Wellness Retreat'],
    ['honeymoon getaway', 'Wellness Retreat'],
    ['cruise to the bahamas', 'Wellness Retreat'],
    ['getaway to the mountains', 'Wellness Retreat'],
    ['anniversary dinner', 'Anniversary'],
    ['25th anniversary party', 'Anniversary'],
    ['anniversary party for 40', 'Anniversary'],
    ['girls trip to nashville', 'Group Trip'],
    ['friends trip to tulum', 'Group Trip'],
    ['bachelorette weekend trip', 'Bachelorette Party'],
    ['destination wedding in mexico', 'Wedding'],
  ])('"%s" stays %s', (text, type) => {
    expect(resolveCanonicalType(text)).toBe(type);
  });
});

describe('the type is registered like its siblings', () => {
  test('taxonomy entry: a travel-led, multi-day type with no solve model of its own', () => {
    const e = EVENT_TAXONOMY['Couples Trip'];
    expect(e).toMatchObject({ family: 'travel_led', travel: true, multiDay: true, solveFamily: null });
    expect(solveFamilyFor('Couples Trip')).toBeNull();
  });
  test('it is a host-shell type, with vendor categories, an identity line and a moment menu', () => {
    expect(HOST_TYPES).toContain('Couples Trip');
    expect(proposedVendorCategories('Couples Trip').length).toBeGreaterThan(0);
    expect(identityStatement({ type: 'Couples Trip', title: 'Napa' })).toMatch(/trip for two/i);
    expect(momentsForType('Couples Trip').length).toBeGreaterThan(0);
  });
});
