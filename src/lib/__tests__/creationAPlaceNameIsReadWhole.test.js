// GAPS-workflow #10 and #11 ("St" alone): a place she named became a person, or two letters.
import { parseSmartEventText } from '../smartParseEvent';

const now = new Date('2026-12-30T10:00:00');
const read = (s) => parseSmartEventText(s, { now });

it('"St." does not end the place', () => {
  expect(read('wedding at St. Mark\'s Church then reception at Ruby Hall').venue).toBe('St. Mark\'s Church');
});

it.each([
  ['Birthday for 20 at Dave & Buster\'s', 'Dave & Buster\'s'],
  ['party at Ben & Jerry\'s', 'Ben & Jerry\'s'],
])('%s is a place, not whose party it is', (s, place) => {
  expect(read(s).honoree || null).toBe(null);
  expect(read(s).venue).toBe(place);
});

it('a person is still the honoree', () => {
  expect(read('dinner at Ruby Hall for Dave and Buster\'s anniversary').honoree).toBe('Dave and Buster');
});
