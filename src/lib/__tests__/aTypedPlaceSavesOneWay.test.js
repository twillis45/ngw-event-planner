// A TYPED PLACE SAVES ONE WAY (owner-approved invite renders, frame 2,
// 12/4/2026; coordinator OK to extract, 12/4/2026). A place the host types and
// saves without picking a lookup result goes through lib/typedPlaceEdit, from
// hostv2's Venue capture (saveVenue) and from the kit's in-row fix on Your
// invite. Each case asserts the patch and the saved line.
import fs from 'fs';
import path from 'path';
import { typedPlaceEdit, isRealPlace, PLACE_PROBLEM } from '../typedPlaceEdit';

describe('typedPlaceEdit', () => {
  test('at home, a full address lands in the address fields and the place stays her home', () => {
    const home = { venue: 'Our place', venueKind: 'home', venueConfirmed: true };
    expect(typedPlaceEdit(home, '12 Elm St, Springfield, VA 22150')).toEqual({
      patch: { venueAddress: '12 Elm St', venueCity: 'Springfield', venueState: 'VA', venueZip: '22150' },
      msg: 'Venue on the plan — invites, maps, and the rain note now carry it.',
    });
  });
  test('a bare town is a town, not a place: the name is left to ask for', () => {
    expect(typedPlaceEdit({}, 'Springfield, VA')).toEqual({
      patch: { venueCity: 'Springfield', venueState: 'VA' },
      msg: 'Springfield, VA noted. Add the place’s name when you have it.',
    });
  });
  test('a name replaces the venue that was there, clears its old address, and ends "I’ll sort this"', () => {
    const ev = { venue: 'Old Hall', venueKind: 'venue', venueAddress: '1 Main St, Annapolis, MD 21401', venueCity: 'Annapolis', venueState: 'MD', venueZip: '21401',
      decisionBlockerStatus: { 'venue-selection': 'acknowledged', other: 'x' } };
    expect(typedPlaceEdit(ev, 'The Barn at Elm Farm')).toEqual({
      patch: { venue: 'The Barn at Elm Farm', venueKind: 'venue', venueConfirmed: false, venueStreet: '', venueZip: '', venueAddress: '', venueLat: null, venueLon: null,
        decisionBlockerStatus: { other: 'x' } },
      msg: 'Venue on the plan — invites, maps, and the rain note now carry it.',
    });
  });
  test('stray digits are not a place; a ZIP is', () => {
    expect(typedPlaceEdit({}, '12')).toEqual({ error: PLACE_PROBLEM });
    expect(typedPlaceEdit({}, '  ')).toEqual({ error: PLACE_PROBLEM });
    expect(isRealPlace('22150')).toBe(true);
    expect(typedPlaceEdit({}, '22150').patch).toEqual({ venueCity: '22150', venueZip: '22150' });
  });
});

// A TYPED ADDRESS KEEPS ITS ZIP (owner rule 12/3/2026, "every place input pulls
// its zip"; coordinator, 12/4/2026). The whole line stays the place's name; a
// trailing ZIP is read by lib/placeZip, the one ZIP reader, only when a US state
// typed in capitals comes right before it ("MD 21401"), so a name ending in five
// digits ("Lot 12345") or holding stray ones ("Studio 54") keeps no ZIP. The town
// is the comma part just before the state, when it reads as a town.
describe('typedPlaceEdit: a typed address keeps its ZIP', () => {
  test('a place, its street, its town, "MD 21401": the name is the whole line, the ZIP, town and state are kept', () => {
    const t = 'The Barn, 100 Example Lane, Annapolis, MD 21401';
    expect(typedPlaceEdit({}, t).patch).toEqual({
      venue: t, venueKind: '', venueConfirmed: false, venueCity: 'Annapolis', venueState: 'MD', venueZip: '21401',
    });
  });
  test('ZIP+4 is read as its five, with no comma before the state', () => {
    const r = typedPlaceEdit({}, '100 Example Lane, Annapolis MD 21401-1234');
    expect(r.patch).toMatchObject({ venue: '100 Example Lane, Annapolis MD 21401-1234', venueCity: 'Annapolis', venueState: 'MD', venueZip: '21401' });
  });
  test('stray digits in a name are no ZIP', () => {
    expect(typedPlaceEdit({}, 'Studio 54').patch).toEqual({ venue: 'Studio 54', venueKind: '', venueConfirmed: false });
  });
  test('five digits with no state before them are a number, not a ZIP', () => {
    expect(typedPlaceEdit({}, 'Lot 12345').patch).toEqual({ venue: 'Lot 12345', venueKind: '', venueConfirmed: false });
    expect(typedPlaceEdit({}, 'Hangar Annapolis 21401').patch).not.toHaveProperty('venueZip');
  });
  test('a new address replaces the old place’s ZIP, never keeps it', () => {
    const ev = { venue: 'Old Hall', venueZip: '22150', venueCity: 'Springfield', venueState: 'VA', venueAddress: '1 Old Rd' };
    expect(typedPlaceEdit(ev, 'The Barn, Annapolis, MD 21401').patch).toMatchObject({ venueZip: '21401', venueCity: 'Annapolis', venueState: 'MD', venueAddress: '' });
  });
});

// THE SWEEP: the kit's in-row fix calls typedPlaceEdit and keeps no copy of the
// rule (the home reader, the bare-town check, the name write). The shell's side
// is proved by behavior, not by reading its source (coordinator, 12/4/2026):
// e2e aPlaceTypedOnTheInviteSavesLikeTheVenueSheet types the same words on Your
// invite and on the Venue sheet and finds the same venue fields saved, and
// everyPlaceInputSavesItsZip covers the Venue sheet's own inputs.
const ROOT = path.join(__dirname, '..', '..', '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
test('the in-row place fix on Your invite calls it and keeps no copy of the rule', () => {
  const src = read('src/guestsKit/InvitePage.jsx');
  expect(src).toMatch(/\btypedPlaceEdit\(ev, place\)/);
  expect(src).not.toMatch(/bareTownFields\(|townFieldsToPersist\(|setVenue\(/);
});
