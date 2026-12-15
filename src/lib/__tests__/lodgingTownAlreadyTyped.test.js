// L6 (lodging audit 2026-12-14, C1): the host typed "to Charleston" (kept as cityHeard, no state). The hero said
// "No town yet" and the lodging cockpit asked "Name the town". The typed town is read as the town.
const { venueFor } = require('../venueFor');
const { lodgingSearchBlocked } = require('../lodgingIntel');

const TRIP = (o = {}) => ({ id: 't', type: 'Couples Trip', isDestination: true, venueKind: 'home', date: '2027-06-10', endDate: '2027-06-14', guestCount: 2, ...o });

describe('the town the host already typed', () => {
  test('cityHeard "Charleston" reads as the town', () => {
    expect(venueFor(TRIP({ cityHeard: 'Charleston' })).city).toBe('Charleston');
  });
  test('the lodging cockpit is not blocked for a town', () => {
    expect(lodgingSearchBlocked(TRIP({ cityHeard: 'Charleston' }))).toBeNull();
    expect(lodgingSearchBlocked(TRIP({ cityHeard: '' })).reason).toBe('no-town');
  });
  test('red-proof twin: clearing cityHeard brings the missing town back', () => {
    expect(venueFor(TRIP({ cityHeard: '' })).city).toBe('');
  });
  test('a typed city with a state still wins over what was heard', () => {
    expect(venueFor(TRIP({ cityHeard: 'Charleston', venueCity: 'Nashville', venueState: 'TN' })).city).toBe('Nashville');
  });
});
