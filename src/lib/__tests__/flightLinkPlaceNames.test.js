// ─── A GOOGLE LINK THAT NAMES A CITY, NOT AN AIRPORT CODE (owner paste 12/13/2026) ───
// "Flights from BWI to Cancun on 2027-01-15 returning 2027-01-20" said "I could not read a route".
// A place name is resolved to a code only from airports we hold, and only when exactly one matches; else it is not read.
import { readFlightLink, linkPlaceLookup } from '../flightLink';

const G = 'https://www.google.com/travel/flights?q=';
const CUN = { code: 'CUN', name: 'Cancún Intl', city: 'Cancún' };
const lookup = (name) => [CUN, { code: 'JFK', name: 'John F. Kennedy Intl', city: 'New York' }, { code: 'LGA', name: 'LaGuardia', city: 'New York' }]
  .filter((a) => (a.city + ' ' + a.name).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(String(name).toLowerCase()));

test("the owner's pasted link reads: a code, then a city we hold", () => {
  const url = G + 'Flights+from+BWI+to+Cancun+on+2027-01-15+returning+2027-01-20&sei=iGYea9zBA7GX4O0PqsqWCQ&sgst=1797154440_AeR99zmUvjKj0DaetksnxAqKxHIwG0b1eSM6zzOcjCn_9zXrLg';
  expect(readFlightLink(url, lookup)).toMatchObject({ from: 'BWI', to: 'CUN', depart: '2027-01-15', back: '2027-01-20' });
});
test('a city at the origin reads too, and the reverse order', () => {
  expect(readFlightLink(G + 'Flights+from+Cancun+to+BWI+on+2027-01-20', lookup)).toMatchObject({ from: 'CUN', to: 'BWI', depart: '2027-01-20' });
  expect(readFlightLink(G + 'Flights+to+Cancun+from+BWI+on+2027-01-15', lookup)).toMatchObject({ from: 'BWI', to: 'CUN' });
});
test('a city with two airports is not guessed, and an unknown place is not read', () => {
  expect(readFlightLink(G + 'Flights+from+BWI+to+New+York+on+2027-01-15', lookup)).toBeNull();
  expect(readFlightLink(G + 'Flights+from+BWI+to+Atlantis+on+2027-01-15', lookup)).toBeNull();
});
test('without a lookup a name is still not read, and codes still are', () => {
  expect(readFlightLink(G + 'Flights+from+BWI+to+Cancun+on+2027-01-15')).toBeNull();
  expect(readFlightLink(G + 'Flights+from+BWI+to+CUN+on+2027-01-15')).toMatchObject({ from: 'BWI', to: 'CUN' });
});
test("the trip's own airports are looked up first", () => {
  const ev = { flights: { airports: [{ code: 'CUN', name: 'Cancún Intl' }] } };
  expect(readFlightLink(G + 'Flights+from+BWI+to+Cancun+on+2027-01-15', linkPlaceLookup(ev))).toMatchObject({ to: 'CUN' });
});
