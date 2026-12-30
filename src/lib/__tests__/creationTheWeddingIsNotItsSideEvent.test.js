// GAPS-workflow #3: a wedding that mentions its rehearsal dinner or brunch became that side event.
import { parseSmartEventText, unusedClauses } from '../smartParseEvent';

const now = new Date('2026-12-30T10:00:00');
const read = (s) => parseSmartEventText(s, { now });

it.each([
  ['Wedding June 12 2027, rehearsal dinner June 11 2027', '2027-06-12', null, /rehearsal dinner June 11/],
  ['rehearsal dinner June 11 2027, wedding June 12 2027', '2027-06-12', null, /rehearsal dinner June 11/],
  ['Wedding for 100, rehearsal dinner Friday, brunch Sunday', null, 100, /rehearsal dinner Friday.*brunch Sunday/],
  ['Our wedding for 120 with a rehearsal dinner for 20', null, 120, /rehearsal dinner for 20/],
])('%s', (s, date, guests, listed) => {
  expect(read(s).type).toBe('Wedding');
  expect(read(s).date).toBe(date);
  expect(read(s).guests).toBe(guests);
  expect(unusedClauses(s, { now }).join(' | ')).toMatch(listed);
});

it.each([
  ['rehearsal dinner for Sam\'s wedding, 20 people', 'Dinner Party'],
  ['brunch the day after the wedding', 'Brunch'],
  ['wedding brunch for 20', 'Brunch'],
])('the side event alone stays itself: %s', (s, type) => {
  expect(read(s).type).toBe(type);
  expect(read(s).setAside).toEqual([]);
});
