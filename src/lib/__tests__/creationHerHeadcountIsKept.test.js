// GAPS-workflow #12 and GAPS4 #8: her own count was replaced by the typical number.
import { parseSmartEventText } from '../smartParseEvent';

const now = new Date('2026-12-30T10:00:00');
const read = (s) => parseSmartEventText(s, { now }).guests;

it.each([
  ['Bridal shower, 25 women', 25],
  ['retirement dinner for the team, 18 men', 18],
  ['12 women and 30 men retirement party', 42],
  ['Dinner for two June 12', 2],
  ['anniversary dinner for two', 2],
  ['lunch for two of us', 2],
  ['brunch for 40 women', 40],
])('%s', (s, n) => { expect(read(s)).toBe(n); });

it.each([
  'birthday for two sisters',
  'a party for two of my kids',
  'planning for two weeks in June',
  'cookout for 30, two women are vegan',
])('not a headcount of two: %s', (s) => { expect(read(s)).not.toBe(2); });
