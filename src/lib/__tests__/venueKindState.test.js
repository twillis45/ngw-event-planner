// The venue KIND is a question the host answers, never a guess (owner ruling
// 12/20/2026). venueFor is the one reader; it publishes how far the question
// got — kindState — so no caller has to re-derive "did she say home?".
//
//   answered   the host said the kind (venueKind + venueConfirmed)
//   inferred   a kind is on the record but the host never confirmed it
//              (set at creation, or implied by a named place)
//   unanswered nothing names the place or its kind. The kind is null and the
//              app never assumes home.
//
// Reverses the 12/11 rule that a host_event with no venue reads as home.

import { venueFor, VENUE_KINDS } from '../venueFor';

describe('venueFor kindState', () => {
  test('a host_event with no kind and no name is unanswered — never home', () => {
    const v = venueFor({ recordKind: 'host_event' });
    expect(v.kindState).toBe('unanswered');
    expect(v.kind).toBeNull();
    expect(v.isHome).toBe(false);
  });

  test('a town alone does not answer it, on a trip or at home', () => {
    expect(venueFor({ recordKind: 'host_event', venueCity: 'Decatur', venueState: 'GA' }).kindState).toBe('unanswered');
    expect(venueFor({ recordKind: 'host_event', isDestination: true, venueCity: 'Santa Fe', venueState: 'NM' }).kind).toBeNull();
  });

  test.each(['home', 'venue'])('a confirmed %s with the name still pending is answered, name pending', (kind) => {
    const v = venueFor({ recordKind: 'host_event', venueKind: kind, venueConfirmed: true });
    expect(v.kindState).toBe('answered');
    expect(v.kind).toBe(kind);
    expect(v.namePending).toBe(true);
  });

  test('a kind on the record the host never confirmed is inferred', () => {
    const v = venueFor({ recordKind: 'host_event', venueKind: 'venue' });
    expect(v.kindState).toBe('inferred');
    expect(v.kind).toBe('venue');
  });

  test('a named place is a venue by inference, and its name is not pending', () => {
    const v = venueFor({ recordKind: 'host_event', venue: 'VFW Post 3150' });
    expect(v.kind).toBe('venue');
    expect(v.kindState).toBe('inferred');
    expect(v.namePending).toBe(false);
  });

  test('a name with no kind is never read as home', () => {
    expect(venueFor({ recordKind: 'host_event', venue: 'Backyard' }).isHome).toBe(false);
  });

  test('VENUE_KINDS is the one vocabulary: two stored kinds, and the restaurant and public place, types stored as a venue', () => {
    expect(VENUE_KINDS.map((k) => k.value)).toEqual(['home', 'venue', 'restaurant', 'public']);
    expect(VENUE_KINDS.filter((k) => !k.stores).map((k) => k.value)).toEqual(['home', 'venue']);
  });
});

// Naming the place must not erase the kind she already answered (review, 12/20/2026).
import { setVenue } from '../venueFor';
import { venuePathState } from '../partPaths';

describe('naming the place keeps the kind she answered', () => {
  const kindOnly = (kind) => ({ recordKind: 'host_event', venueKind: kind, venueConfirmed: true });
  const asks = (ev) => venuePathState(ev).qs;
  test.each(['home', 'venue'])('%s answered, then setVenue(name): still answered, kind not asked again', (kind) => {
    const ev = kindOnly(kind);
    const next = { ...ev, ...setVenue(ev, { name: kind === 'home' ? 'Our place' : 'Lakeside Pavilion' }) };
    expect(venueFor(next).kindState).toBe('answered');
    expect(asks(next)).not.toContain('kind');
  });
  test('a home answered with a town only, then a name: still answered', () => {
    const ev = { ...kindOnly('home'), venueCity: 'Decatur', venueState: 'GA' };
    expect(venueFor({ ...ev, ...setVenue(ev, { name: 'Our place' }) }).kindState).toBe('answered');
  });
  test('a venue answered, then a resolved street: still answered, kind not asked again', () => {
    const ev = kindOnly('venue');
    const next = { ...ev, ...setVenue(ev, { resolved: { street: '12 Elm St', city: 'Bowie', state: 'MD', zip: '20715', name: 'Maple Hall' } }) };
    expect(venueFor(next).kindState).toBe('answered');
    expect(asks(next)).not.toContain('kind');
  });
  test('a place already named and confirmed is still a new question when it changes', () => {
    const ev = { ...kindOnly('venue'), venue: 'Maple Hall' };
    expect(venueFor({ ...ev, ...setVenue(ev, { name: 'Other Hall' }) }).kindState).toBe('inferred');
  });
});
