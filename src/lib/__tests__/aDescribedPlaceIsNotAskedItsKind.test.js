// A place she DESCRIBED ("a private room at a restaurant") already says what kind
// of place it is. The Venue page asked "Is A private room at a restaurant a
// private home, or a venue?" anyway, and had no way to ask which restaurant
// (NYE-25 neighbor check, 12/16/2026). Made-up places only.
import { venueFor } from '../venueFor';
import { venuePathState } from '../partPaths';

const DESCRIBED = { recordKind: 'host_event', venue: 'A private room at a restaurant', venueKind: 'venue', venueCity: 'Alexandria', venueState: 'VA' };
const NAMED = { recordKind: 'host_event', venue: 'Harbor Grill', venueKind: 'venue', venueCity: 'Alexandria', venueState: 'VA' };

describe('a described place is not asked home or venue', () => {
  test('it says it is a description, and what kind', () => {
    const v = venueFor(DESCRIBED);
    expect(v.isDescription).toBe(true);
    expect(v.placeKind).toBe('restaurant');
  });
  test('the kind question is not asked', () => {
    expect(venuePathState(DESCRIBED).qs).not.toContain('kind');
  });
  test('the address is still the open step (which restaurant)', () => {
    const v = venuePathState(DESCRIBED).vf;
    expect(v.addressSettled).toBe(false);
  });
  test('a restaurant she named is not a description', () => {
    expect(venueFor(NAMED).isDescription).toBe(false);
  });
  test('a place with no kind heard still asks (unchanged)', () => {
    expect(venuePathState(NAMED).qs).toContain('kind');
  });
  test('an unnamed host event is still not "At home"', () => {
    expect(venueFor({ recordKind: 'host_event', venueCity: 'Alexandria', venueState: 'VA' }).displayLine).not.toMatch(/^At home/);
  });
});
