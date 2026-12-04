// A TYPED PLACE SAVES ONE WAY (owner-approved invite renders, frame 2,
// 12/4/2026; coordinator OK to extract, 12/4/2026). A place the host types and
// saves without picking a lookup result goes through lib/typedPlaceEdit, from
// hostv2's Venue capture (saveVenue) and from the kit's in-row fix on Your
// invite. Each case asserts the patch and the saved line. The sweep below reads
// every place-typing path's source.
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

// THE SWEEP: every path that saves a typed place calls typedPlaceEdit, and none
// keeps its own copy of the rule (the home reader, the bare-town check, the
// name write, the real-place gate).
const ROOT = path.join(__dirname, '..', '..', '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const CALLERS = ['hostv2/src/HostShellV2.jsx', 'src/guestsKit/InvitePage.jsx'];
test('every place-typing path calls it', () => {
  for (const f of CALLERS) expect([f, /\btypedPlaceEdit\(/.test(read(f))]).toEqual([f, true]);
  const shell = read('hostv2/src/HostShellV2.jsx');
  const save = shell.slice(shell.indexOf('const saveVenue = () =>'), shell.indexOf('// ── ONE VENUE CAPTURE, FOUR DOORS'));
  expect(save).toMatch(/typedPlaceEdit\(event, venueDraft, \{ city: pendingCity \}\)/);
  // The rule is not kept a second time in the shell or the kit.
  for (const f of CALLERS) {
    const src = read(f);
    expect([f, /bareTownFields\(|townFieldsToPersist\(v\)|setVenue\(event, \{ name:/.test(src)]).toEqual([f, false]);
  }
  expect(shell).not.toMatch(/t\.length >= 3 && \/\[a-zA-Z\]\/\.test\(t\)/);
});
