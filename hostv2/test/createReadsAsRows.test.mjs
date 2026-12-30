// ─── CREATE READS AS ROWS (owner, 12/1/2026: "go with recommendations") ──────
//
// The Create page's chip row became "What I heard": one row per fact, each a
// label and a value, in Next step's row style. lib-free and pure, so the rule
// for what each row says (and what it must NOT claim) is pinned here, not only
// on a screen. Every value is read off what the parser and her corrections
// already hold (effectiveAnswers); a fact nobody said reads "Add" — asked,
// never guessed (skill 06).
import { test, expect } from 'vitest';
import { heardRows } from '../src/createRows.js';

const base = (over = {}) => ({
  parsed: {}, effType: null, effGuests: null, fGuests: null, effDate: '', effEndDate: '', effName: '',
  effCityText: '', effBudget: null, fBudget: null, effIsDestination: null, fIsDestination: null,
  effOvernight: null, fOvernight: null, saidOvernight: false, effTravelMode: null, fTravelMode: null,
  dateBlocking: false, ...over,
});
const row = (rows, key) => rows.find((r) => r.key === key);

test('nothing heard: every fact asks, none is guessed', () => {
  const rows = heardRows(base());
  expect(row(rows, 'type')).toMatchObject({ label: 'Occasion', value: 'Pick one', unset: true, edit: 'type' });
  expect(row(rows, 'count')).toMatchObject({ label: 'Guests', value: 'Add', unset: true, edit: 'count' });
  expect(row(rows, 'date')).toMatchObject({ label: 'Date', value: 'Add', unset: true, edit: 'date' });
  expect(row(rows, 'city')).toMatchObject({ label: 'Town', value: 'Add', unset: true });
  expect(row(rows, 'budget')).toMatchObject({ label: 'Budget', value: 'Add', unset: true });
  expect(row(rows, 'travel')).toMatchObject({ label: 'Travel', value: 'Local, or folks traveling in?', unset: true });
  // Who it is for is asked as it is today (only an occasion that honors nobody
  // drops it); no overnight or getting-there question without a reason to.
  expect(row(rows, 'name')).toMatchObject({ label: 'Who it’s for', value: 'Add', unset: true });
  expect(row(rows, 'overnight')).toBeUndefined();
  expect(row(rows, 'mode')).toBeUndefined();
});

test('a typical count says whose number it is', () => {
  const rows = heardRows(base({ effType: 'Graduation', effGuests: 35 }));
  expect(row(rows, 'count').value).toBe('About 35 · the usual for a graduation');
  const said = heardRows(base({ effType: 'Graduation', effGuests: 35, parsed: { guests: 35 } }));
  expect(row(said, 'count').value).toBe('About 35');
});

test('dates: one day, a span, a month without a day, and a past day', () => {
  expect(row(heardRows(base({ effDate: '2027-06-20' })), 'date')).toMatchObject({ label: 'Date', value: 'Jun 20' });
  expect(row(heardRows(base({ effDate: '2027-06-20', effEndDate: '2027-06-24' })), 'date')).toMatchObject({ label: 'Dates', value: 'Jun 20 – Jun 24' });
  expect(row(heardRows(base({ parsed: { monthYear: { label: 'Nov 2027' } } })), 'date').value).toBe('Nov 2027 · pick a day');
  const past = row(heardRows(base({ effDate: '2025-03-03', dateBlocking: true })), 'date');
  expect(past).toMatchObject({ value: 'Mar 3, 2025', bad: true });
});

test('a town that cannot be saved asks for what is missing', () => {
  expect(row(heardRows(base({ effCityText: 'Santa Fe, NM' })), 'city')).toMatchObject({ value: 'Santa Fe, NM', unset: false });
  expect(row(heardRows(base({ effCityText: 'Chicago' })), 'city').value).toBe('Chicago — which state?');
});

test('"heard" only when she said it', () => {
  expect(row(heardRows(base({ effBudget: 3000, parsed: { budget: 3000 } })), 'budget').value).toBe('$3,000 · heard');
  expect(row(heardRows(base({ effBudget: 3000, fBudget: 3000 })), 'budget').value).toBe('$3,000');
  const guess = heardRows(base({ effIsDestination: null, parsed: { destinationBasis: 'place-named' } }));
  expect(row(guess, 'travel').value).toBe('Local, or folks traveling in?');
  const said = heardRows(base({ effIsDestination: true, parsed: { destinationBasis: 'travel-language' } }));
  expect(row(said, 'travel').value).toBe('Destination event · heard');
  // A span gives an overnight from her dates, not from her words.
  const span = heardRows(base({ effDate: '2027-06-20', effEndDate: '2027-06-24', effOvernight: true }));
  expect(row(span, 'overnight').value).toBe('Staying overnight · from your dates');
  // Getting there is asked only when people travel in.
  expect(row(said, 'mode')).toMatchObject({ label: 'Getting there', value: 'Driving or flying?', unset: true });
});

test('who it is for: asked only where the occasion honors someone, kept when she named them', () => {
  expect(row(heardRows(base({ effType: 'Birthday' })), 'name')).toMatchObject({ label: 'Who it’s for', value: 'Add' });
  expect(row(heardRows(base({ effType: 'Game Night' })), 'name')).toBeUndefined();
  expect(row(heardRows(base({ effType: 'Game Night', effName: 'Sam' })), 'name').value).toBe('Sam');
});

test('read-outs have nothing to tap', () => {
  const rows = heardRows(base({ parsed: { kidsPolicy: 'adults_only', venue: 'The Grange Hall', venueAddress: '8100 Ryan Way' } }));
  expect(row(rows, 'kids')).toMatchObject({ value: 'No kids · heard', readOnly: true });
  expect(row(rows, 'venue')).toMatchObject({ label: 'Place', value: 'The Grange Hall', readOnly: true });
  expect(row(rows, 'address')).toMatchObject({ label: 'Address', value: '8100 Ryan Way', readOnly: true });
  // The town row already says a place that is the town: no second row for it.
  const same = heardRows(base({ effCityText: 'Deep Creek Lake, MD', parsed: { venue: 'Deep Creek Lake' } }));
  expect(row(same, 'venue')).toBeUndefined();
});
