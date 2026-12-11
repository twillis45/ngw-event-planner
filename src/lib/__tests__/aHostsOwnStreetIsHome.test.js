// A HOST'S OWN STREET IS HOME (owner, 12/11/2026). The cookout's Venue read
// Open on 6211 Dimrill Court and asked a hall's questions — venue contact,
// venue rules, "Book the venue" — because venueFor makes an unnamed place a
// home only on a host_event record and no host event was ever stamped one.
import { eventFromSentence } from '../eventFromSentence';
import { venueFor } from '../venueFor';
import { derivePlaceIntelligence } from '../placeIntelligence';

const dimrill = { venue: '', venueStreet: '6211 Dimrill Court', venueCity: 'Fort Washington', venueState: 'MD', venueZip: '20744' };

describe("a host's own street is home", () => {
  test('creation stamps the event as a host event', () => {
    const ev = eventFromSentence({ text: 'cookout for 10', parsed: { type: 'The Cookout' }, id: 'e1', rsvpCode: 'x' });
    expect(ev.recordKind).toBe('host_event');
  });

  test('an unnamed street on a host event is home; on a bare record it is still not', () => {
    expect(venueFor({ ...dimrill, recordKind: 'host_event' }).isHome).toBe(true);
    expect(venueFor({}).isHome).toBe(false);
  });

  test("home asks no hall's questions", () => {
    const pi = derivePlaceIntelligence({ ...dimrill, recordKind: 'host_event', type: 'The Cookout' });
    expect(pi.missingItems).not.toContain('Venue contact');
    expect(pi.missingItems).not.toContain('Venue rules');
  });

  test('a named venue on a host event stays a venue, and an explicit kind wins', () => {
    expect(venueFor({ recordKind: 'host_event', venue: 'VFW Post 3150' }).isHome).toBe(false);
    expect(venueFor({ ...dimrill, recordKind: 'host_event', venueKind: 'venue' }).isHome).toBe(false);
  });
});
