// GAPS-workflow #2: the first date won, even when it was the rain date or the reply date.
import { parseSmartEventText, unusedClauses } from '../smartParseEvent';

const now = new Date('2026-12-30T10:00:00');
const read = (s) => parseSmartEventText(s, { now });

it.each([
  ['RSVP by June 1 2027, party June 12 2027', '2027-06-12', /RSVP by June 1/],
  ['Reply by 6/1, cookout 6/12 for 30', '2027-06-12', /Reply by 6\/1/],
  ['RSVP deadline June 1, party June 12 2027', '2027-06-12', /RSVP deadline June 1/],
])('%s', (s, date, listed) => {
  expect(read(s).date).toBe(date);
  expect(read(s).endDate).toBe(null);
  expect(unusedClauses(s, { now }).join(' | ')).toMatch(listed);
});

// A rain date after the party is kept as the rain date since 1/1/2027 (owner-approved, audit batch 4); it is still never the party's day.
it.each([
  ['cookout, rain date May 31, 40 people May 30 2027', '2027-05-30', '2027-05-31'],
  ['cookout May 30 2027, rain date: June 6', '2027-05-30', '2027-06-06'],
  ['June 6 rain date, cookout May 30 2027', '2027-05-30', '2027-06-06'],
])('%s', (s, date, rain) => {
  expect(read(s).date).toBe(date);
  expect(read(s).endDate).toBe(null);
  expect(read(s).rainDate).toBe(rain);
  expect(unusedClauses(s, { now }).join(' | ')).not.toMatch(/rain date/i);
});

it('a rain date before the party is not kept, and is listed', () => {
  const s = 'cookout May 30 2027, rain date: May 2 2027';
  expect(read(s).rainDate).toBeUndefined();
  expect(unusedClauses(s, { now }).join(' | ')).toMatch(/rain date: May 2/);
});

it('a reply date alone is not the party date', () => {
  expect(read('birthday party, RSVP by June 1').date).toBe(null);
});

it('an ordinary date is untouched', () => {
  expect(read('cookout May 30 2027 for 40').date).toBe('2027-05-30');
  expect(read('cookout May 30 2027 for 40').setAside).toEqual([]);
});
