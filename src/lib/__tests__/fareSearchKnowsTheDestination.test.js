// The flight page knows where the trip is going: the plan's town gives the airport when the host saved none (owner 12/13/2026).
import { fareSearchFrom } from '../fareLookup';
import { destinationPlace } from '../flightSearch';

const trip = { date: '2027-03-13', endDate: '2027-03-18', venueCity: 'Cancún', venueCountry: 'MX', guestEstimate: 2, flights: { from: 'IAD' } };
const lookup = (n) => (/canc/i.test(n) ? [{ code: 'CUN', city: 'Cancún' }] : /orlando/i.test(n) ? [{ code: 'MCO', city: 'Orlando' }, { code: 'SFB', city: 'Orlando' }] : []);

test('the fare search uses the plan\'s airport when none is saved', () => {
  expect(fareSearchFrom(trip)).toBeNull();                                   // today: needs a saved airport
  expect(fareSearchFrom(trip, 'cun')).toMatchObject({ from: 'IAD', to: 'CUN', depart: '2027-03-13', back: '2027-03-18' });
});
test('a saved airport still wins over the plan\'s town', () => {
  expect(fareSearchFrom({ ...trip, flights: { from: 'IAD', airports: [{ code: 'CZM' }] } }, 'CUN').to).toBe('CZM');
});
test('destinationPlace names the town and its one airport, never guesses between two', () => {
  expect(destinationPlace(trip, lookup)).toEqual({ city: 'Cancún', code: 'CUN' });
  expect(destinationPlace({ ...trip, venueCity: 'Orlando' }, lookup)).toEqual({ city: 'Orlando', code: '' });
  expect(destinationPlace({ ...trip, venueCity: '' }, lookup)).toEqual({ city: '', code: '' });
});
