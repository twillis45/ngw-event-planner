// ─── AN UNNAMED PLACE IS NOT LABELED "AT HOME" ───────────────────────────────
// NYE-25 walkthrough (12/16/2026), finding #2: the invite WHERE read "At home /
// Alexandria, VA" for a restaurant event, because a host event with no venue
// and no kind said defaulted to home and was LABELED home. 12/20/2026: the
// default is gone altogether — the kind is UNANSWERED, asked of the host, and
// never assumed — so the label says only what she said: the town.
import { venueFor, formatVenueAddress } from '../venueFor';
import { inviteCardModel } from '../inviteCard';

const UNSAID = { recordKind: 'host_event', venueCity: 'Alexandria', venueState: 'VA' };

describe('what the host did not say is not said for her', () => {
  test('no kind and no name: the line is the town', () => {
    expect(venueFor(UNSAID).displayLine).toBe('Alexandria, VA');
    expect(formatVenueAddress(UNSAID)).toBe('Alexandria, VA');
  });
  test('the invite WHERE is the town, not "At home"', () => {
    const w = inviteCardModel({ ...UNSAID, name: 'NYE', type: 'New Year’s Eve Party', date: '2026-12-31', startTime: '18:00' }).facts.find((f) => f.label === 'Where');
    expect(JSON.stringify(w)).not.toMatch(/at home/i);
    expect(JSON.stringify(w)).toMatch(/Alexandria/);
  });
  test('the town is kept for the weather, but a town alone is not a place and not a home', () => {
    const v = venueFor(UNSAID);
    expect(v.city).toBe('Alexandria');
    expect(v.kindState).toBe('unanswered');
    expect(v.isHome).toBe(false);
    expect(v.isSet).toBe(false);
  });
  test('a home she said is still "At home in"', () => {
    expect(venueFor({ ...UNSAID, venueKind: 'home' }).displayLine).toBe('At home in Alexandria, VA');
    expect(venueFor({ ...UNSAID, venueKind: 'home' }).kind).toBe('home');
  });
  test('a ZIP is kept on the town line', () => {
    expect(formatVenueAddress({ recordKind: 'host_event', venueCity: 'Springfield', venueState: 'VA', venueZip: '22150' })).toBe('Springfield, VA 22150');
  });
});
