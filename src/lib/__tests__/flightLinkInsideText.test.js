// A phone's Copy link / Share often copies the page title with the address, and a paste can carry quotes or a trailing period.
// The reader finds the address inside the text instead of failing on the whole (owner 12/13/2026: "This address has no route we can read.").
import { readFlightLink } from '../flightLink';
const K = 'https://www.kayak.com/flights/BWI-CUN/2027-01-15/2027-01-20?sort=bestflight_a';
const WANT = { from: 'BWI', to: 'CUN', depart: '2027-01-15', back: '2027-01-20', source: 'Kayak' };
test('a title line above the address still reads', () => {
  expect(readFlightLink('BWI to CUN, 1/15 – 1/20\n' + K)).toMatchObject(WANT);
  expect(readFlightLink('Cheap Flights from BWI to CUN | KAYAK ' + K + ' ')).toMatchObject(WANT);
});
test('quotes, brackets and a trailing period around the address are ignored', () => {
  for (const w of ['"' + K + '"', '<' + K + '>', '(' + K + ')', K + '.', K + ',']) expect(readFlightLink(w)).toMatchObject(WANT);
});
test('two addresses: the first one that has a route wins', () => {
  expect(readFlightLink('https://www.kayak.com/hotels/Cancun ' + K)).toMatchObject(WANT);
});
test('text with no readable address, or only a bad one, is still null', () => {
  expect(readFlightLink('BWI to CUN, 1/15 – 1/20')).toBeNull();
  expect(readFlightLink('https://www.kayak.com/hotels/Cancun')).toBeNull();
  expect(readFlightLink('')).toBeNull();
});
