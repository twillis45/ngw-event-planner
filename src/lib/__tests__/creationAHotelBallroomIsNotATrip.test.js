// GAPS-workflow #5: a local party at a hotel was called a trip with an overnight stay, "heard".
import { parseSmartEventText } from '../smartParseEvent';

const now = new Date('2026-12-30T10:00:00');
const read = (s) => parseSmartEventText(s, { now });

it.each([
  'Retirement party at a hotel in Atlanta, 50 guests',
  'Gala in the hotel ballroom in Atlanta for 200',
  'Cookout for 30 in Atlanta, shuttle from the hotel',
  'Birthday dinner at the hotel restaurant in Atlanta for 12',
])('%s', (s) => {
  const p = read(s);
  expect(p.overnight).toBe(null);
  expect(p.destinationBasis).not.toBe('stay-language');
  expect(p.destinationBasis).not.toBe('travel-language');
});

it.each([
  'Wedding in Orlando, FL, hotel room block',
  'Reunion in Atlanta, everyone staying at the hotel',
  'Bachelorette in Nashville, TN, staying at a hotel',
  'Reunion in Atlanta, we booked hotels for the family',
])('a stay she named is still heard: %s', (s) => {
  expect(read(s).overnight).toBe(true);
});
