// ─── KAYAK AND SKYSCANNER AS SEARCH CHOICES BESIDE GOOGLE (owner 12/13/2026: "add them as choices") ───
// Link-outs only. Kayak and Skyscanner want airport codes at both ends, so they are offered only when the plan has both;
// Google stays whenever there is a place. Each link reads back through the same reader the paste box uses.
import { flightSearchChoices } from '../flightSearch';
import { readFlightLink } from '../flightLink';

const base = { date: '2027-03-13', endDate: '2027-03-18', flights: { from: 'IAD', airports: [{ code: 'CUN', name: 'Cancún Intl' }] } };

test('with both airports and dates: Google, Kayak and Skyscanner, in that order', () => {
  expect(flightSearchChoices(base).map((c) => c.name)).toEqual(['Google Flights', 'Kayak', 'Skyscanner']);
});
test('the Kayak and Skyscanner links carry the route and dates, and read back', () => {
  const [, k, s] = flightSearchChoices(base);
  expect(k.href).toBe('https://www.kayak.com/flights/IAD-CUN/2027-03-13/2027-03-18');
  expect(s.href).toBe('https://www.skyscanner.com/transport/flights/iad/cun/270313/270318/');
  for (const c of [k, s]) expect(readFlightLink(c.href)).toMatchObject({ from: 'IAD', to: 'CUN', depart: '2027-03-13', back: '2027-03-18' });
});
test('a one-way trip leaves the return date off', () => {
  const [, k, s] = flightSearchChoices({ ...base, endDate: null });
  expect(k.href).toBe('https://www.kayak.com/flights/IAD-CUN/2027-03-13');
  expect(s.href).toBe('https://www.skyscanner.com/transport/flights/iad/cun/270313/');
});
test('no home airport: Google only, since the other two cannot take a blank end', () => {
  expect(flightSearchChoices({ ...base, flights: { airports: base.flights.airports } }).map((c) => c.name)).toEqual(['Google Flights']);
});
test('a destination that is a town, not an airport code: Google only', () => {
  expect(flightSearchChoices({ date: '2027-03-13', venueCity: 'Cancún', venueCountry: 'MX', flights: { from: 'IAD' } }).map((c) => c.name)).toEqual(['Google Flights']);
});
test('no start date: Google only; no place at all: nothing', () => {
  expect(flightSearchChoices({ ...base, date: null }).map((c) => c.name)).toEqual(['Google Flights']);
  expect(flightSearchChoices({})).toEqual([]);
});
