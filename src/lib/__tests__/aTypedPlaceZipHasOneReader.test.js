// ─── A TYPED PLACE'S ZIP HAS ONE READER (owner 12/3/2026, 12/4/2026) ─────────
// Class: a place typed by the host is saved without its ZIP, or its ZIP is read
// by a second copy of the "<STATE> <ZIP>" rule. The one reader is cityText's
// readState (the digits through lib/placeZip). Its callers:
//   - lib/typedPlaceEdit: a place typed with no lookup pick (the Venue sheet,
//     Your invite's in-row fix, the Space sheet's Venue row), and
//     typedAddressFields for an address line typed with no pick (the old shell's
//     "Add the address" row, the Space sheet's arrival row);
//   - lib/smartParseEvent: plan-from-a-sentence's ZIP after the state it read.
// These are behavior tests: every door that reads a typed line must agree on
// its ZIP, state and town. Excluded: src/App.js (legacy CRA, frozen).
import { readState } from '../cityText';
import { typedPlaceEdit, typedAddressFields } from '../typedPlaceEdit';
import { parseSmartEventText } from '../smartParseEvent';

describe('readState: the one "<STATE> <ZIP>" reader', () => {
  test('a capital abbreviation at the end of a line', () => {
    expect(readState('The Barn, 100 Example Lane, Annapolis, MD 21401')).toMatchObject({ zip: '21401', code: 'MD' });
    expect(readState('100 Example Lane, Annapolis MD 21401-1234')).toMatchObject({ zip: '21401', code: 'MD' });
  });
  test('a full state name, any case', () => {
    expect(readState('The Barn, Annapolis, Maryland 21401')).toMatchObject({ zip: '21401', code: 'MD' });
    expect(readState('Cabin, Elkins, west virginia 26241')).toMatchObject({ zip: '26241', code: 'WV' });
  });
  test('unpinned, a lowercase two-letter word is never a state ("in", "me", "or")', () => {
    expect(readState('meet me 04101')).toBeNull();
    expect(readState('Hall in 46201')).toBeNull();
  });
  test('pinned to the state already read, its abbreviation counts in any case', () => {
    expect(readState('in springfield, va 22150', { state: 'VA', position: 'anywhere' })).toMatchObject({ zip: '22150', code: 'VA' });
    expect(readState('in Springfield, MD 22150', { state: 'VA', position: 'anywhere' })).toBeNull();
  });
  test('anywhere reads mid-sentence; the default reads only the end of the line', () => {
    const s = 'BBQ in Annapolis, MD 21401 on July 4';
    expect(readState(s)).toBeNull();
    expect(readState(s, { position: 'anywhere' })).toMatchObject({ zip: '21401', code: 'MD' });
  });
  test('no state before the digits, no ZIP', () => {
    for (const s of ['Lot 12345', 'Studio 54', 'Hangar Annapolis 21401', '12345 Elm St', '']) expect(readState(s)).toBeNull();
  });
});

// Every line a host might type. Each door must read the same ZIP and state.
const LINES = [
  ['The Barn, 100 Example Lane, Annapolis, MD 21401', { venueZip: '21401', venueState: 'MD', venueCity: 'Annapolis' }],
  ['The Barn, Annapolis, Maryland 21401', { venueZip: '21401', venueState: 'MD', venueCity: 'Annapolis' }],
  ['100 Example Lane, Springfield, Virginia 22150', { venueZip: '22150', venueState: 'VA', venueCity: 'Springfield' }],
  ['100 Example Lane, Annapolis MD 21401-1234', { venueZip: '21401', venueState: 'MD', venueCity: 'Annapolis' }],
];

describe('every door that reads a typed line agrees on its ZIP', () => {
  test.each(LINES)('a place typed with no pick (typedPlaceEdit): %s', (line, want) => {
    expect(typedPlaceEdit({}, line).patch).toMatchObject({ venue: line, ...want });
  });
  test.each(LINES)('an address line typed with no pick (typedAddressFields): %s', (line, want) => {
    expect(typedAddressFields(line)).toEqual({ venueAddress: line, ...want });
  });
  test.each(LINES)('plan from a sentence (smartParseEvent): "Cookout for 20 at %s"', (line, want) => {
    const p = parseSmartEventText('Cookout for 20 at ' + line);
    expect({ venueZip: p.venueZip, venueState: p.venueState }).toEqual({ venueZip: want.venueZip, venueState: want.venueState });
  });
  test('an address line with no state and ZIP is saved as typed, and nothing is guessed', () => {
    expect(typedAddressFields('  12 Elm St  ')).toEqual({ venueAddress: '12 Elm St' });
    expect(typedAddressFields('Lot 12345')).toEqual({ venueAddress: 'Lot 12345' });
  });
});

// plan-from-a-sentence keeps what its own reader did: full names, any case, ZIP+4,
// a comma or dot after the state, and never a house number, budget or headcount.
describe('smartParseEvent reads the ZIP through the one reader, as before', () => {
  const zipOf = (s) => parseSmartEventText(s).venueZip;
  test.each([
    ['BBQ for 30 at 100 Example Lane, Springfield, VA 22150 on July 4', '22150'],
    ['BBQ for 30 in Springfield, VA 22150 on July 4', '22150'],
    ['BBQ for 30 in Springfield, Virginia 22150', '22150'],
    ['BBQ for 30 in springfield, va 22150', '22150'],
    ['BBQ for 30 in Annapolis, MD 21401-1234', '21401'],
    ['BBQ for 30 in Annapolis MD, 21401', '21401'],
    ['BBQ for 30 in Annapolis, MD. 21401', '21401'],
    ['BBQ for 30 in Annapolis, MD 21401 budget 12345', '21401'],
    ['BBQ for 30 in Annapolis, MD budget 12345', ''],
    ['BBQ for 30 in Annapolis, MD', ''],
  ])('%s → "%s"', (s, zip) => {
    expect(zipOf(s) || '').toBe(zip);
  });
});
