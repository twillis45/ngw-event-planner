// The Where-is-it keys (depth look, "A venue" / "A private home") are tapped BEFORE the place has a name or an address.
// Naming the place after that must not throw the host's answer away ("kind sticks", preview 898b5fe12). The other side
// is aResidenceIsALocation: changing a place that is already set clears the confirmation. Both are one rule: "no place
// yet" is venueFor's isSet, not a blank name.
import { venueFor, setVenue, confirmVenue } from '../venueFor';

test('a kind confirmed before there is any place stays confirmed once the place is named', () => {
  const confirmed = { ...confirmVenue({}, { kind: 'venue' }) };
  const named = { ...confirmed, ...setVenue(confirmed, { name: 'The Ironwood Room' }) };
  expect(venueFor(named).confirmed).toBe(true);
  expect(venueFor(named).isHome).toBe(false);
});

test('a place that is already set loses its confirmation when it changes, named or address-only', () => {
  const addressOnly = { ...confirmVenue({ venue: '', venueAddress: '12 Sample Rd', venueCity: 'Pasadena', venueState: 'MD' }, { kind: 'home' }), venue: '', venueAddress: '12 Sample Rd', venueCity: 'Pasadena', venueState: 'MD' };
  expect(venueFor({ ...addressOnly, ...setVenue(addressOnly, { name: '40 Other St, Pasadena, MD' }) }).confirmed).toBe(false);
  const named = { ...addressOnly, venue: 'The Ironwood Room' };
  expect(venueFor({ ...named, ...setVenue(named, { name: 'The Other Room' }) }).confirmed).toBe(false);
});
