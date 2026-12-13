// ─── WHY KAYAK AND SKYSCANNER ARE MISSING, AND THE AIRPORT WE CAN FILL FROM THE TOWN (owner 12/13/2026: "screen doesn't have kayak or skyscanner") ───
import { flightSearchChoices, flightSearchMissing } from '../flightSearch';

const base = { date: '2027-01-15', endDate: '2027-01-20', venueCity: 'Cancún', venueCountry: 'MX' };

test('with only a town, Google shows and the screen says what brings the others back', () => {
  const ev = { ...base, flights: {} };
  expect(flightSearchChoices(ev).map((c) => c.name)).toEqual(['Google Flights']);
  expect(flightSearchMissing(ev)).toEqual(['your home airport', 'the airport you are flying into']);
});
test('a typed home airport and a saved destination airport bring back all three, and nothing is missing', () => {
  const ev = { ...base, flights: { from: 'BWI', airports: [{ code: 'CUN', name: 'Cancún Intl' }] } };
  expect(flightSearchChoices(ev).map((c) => c.name)).toEqual(['Google Flights', 'Kayak', 'Skyscanner']);
  expect(flightSearchMissing(ev)).toEqual([]);
});
test('the destination airport is taken from the town only when one airport in the town matches', () => {
  const lookup = (n) => (/cancun/i.test(n.normalize('NFD').replace(/[̀-ͯ]/g, '')) ? [{ code: 'CUN', name: 'Cancún Intl', city: 'Cancún' }] : [{ code: 'JFK', name: 'JFK', city: 'New York' }, { code: 'LGA', name: 'LaGuardia', city: 'New York' }]);
  expect(flightSearchChoices({ ...base, flights: { from: 'BWI' } }, lookup).map((c) => c.name)).toEqual(['Google Flights', 'Kayak', 'Skyscanner']);
  expect(flightSearchChoices({ ...base, venueCity: 'New York', flights: { from: 'BWI' } }, lookup).map((c) => c.name)).toEqual(['Google Flights']);
});
test('no start date is named as missing too', () => {
  expect(flightSearchMissing({ venueCity: 'Cancún', flights: { from: 'BWI', airports: [{ code: 'CUN' }] } })).toEqual(['a start date']);
});
