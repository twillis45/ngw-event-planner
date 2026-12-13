import { readFlightLink } from '../flightLink';
import { flightSearchLink } from '../flightSearch';

const G = 'https://www.google.com/travel/flights?q=';
test('the link the app itself opens on Google reads back', () => {
  const ev = { date: '2027-03-13', endDate: '2027-03-18', flights: { from: 'BWI', airports: [{ code: 'CUN', name: 'Cancún Intl' }] } };
  expect(readFlightLink(flightSearchLink(ev).href)).toMatchObject({ from: 'BWI', to: 'CUN', depart: '2027-03-13', back: '2027-03-18' });
});
test('a Google ?q= link with the destination first reads the same', () => {
  expect(readFlightLink(G + 'Flights%20to%20CUN%20from%20BWI%20on%202027-03-13%20through%202027-03-18'))
    .toMatchObject({ from: 'BWI', to: 'CUN', depart: '2027-03-13', back: '2027-03-18' });
  expect(readFlightLink(G + 'Flights%20to%20CUN%20from%20BWI%20on%202027-03-13%20returning%202027-03-18'))
    .toMatchObject({ from: 'BWI', to: 'CUN', depart: '2027-03-13', back: '2027-03-18' });
});
test('a ?q= link with no route or no date is not read', () => {
  expect(readFlightLink(G + 'cheap%20flights')).toBeNull();
  expect(readFlightLink(G + 'Flights%20from%20BWI%20to%20CUN')).toBeNull();
});
