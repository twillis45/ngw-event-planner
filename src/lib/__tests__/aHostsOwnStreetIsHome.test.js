// A HOST'S OWN STREET IS HOME ONLY WHEN SHE SAYS SO (owner, 12/11/2026,
// reversed 12/20/2026). The cookout's Venue read Open on 6211 Dimrill Court and
// asked a hall's questions — venue contact, venue rules, "Book the venue". The
// 12/11 fix made an unnamed host event home; the owner then ruled the kind is
// ASKED for every event and never assumed, so a street alone is an unanswered
// kind. Her answer ('home') is what asks no hall's questions.
import { eventFromSentence } from '../eventFromSentence';
import { venueFor } from '../venueFor';
import { derivePlaceIntelligence } from '../placeIntelligence';

const dimrill = { venue: '', venueStreet: '6211 Dimrill Court', venueCity: 'Fort Washington', venueState: 'MD', venueZip: '20744' };

describe("a host's own street is home", () => {
  test('creation stamps the event as a host event', () => {
    const ev = eventFromSentence({ text: 'cookout for 10', parsed: { type: 'The Cookout' }, id: 'e1', rsvpCode: 'x' });
    expect(ev.recordKind).toBe('host_event');
  });

  test('an unnamed street on a host event is unanswered, not home; she says home and it is', () => {
    const unsaid = venueFor({ ...dimrill, recordKind: 'host_event' });
    expect(unsaid.isHome).toBe(false);
    expect(unsaid.kindState).toBe('unanswered');
    expect(venueFor({ ...dimrill, recordKind: 'host_event', venueKind: 'home', venueConfirmed: true }).isHome).toBe(true);
    expect(venueFor({}).isHome).toBe(false);
  });

  test("home, once she says it, asks no hall's questions", () => {
    const pi = derivePlaceIntelligence({ ...dimrill, recordKind: 'host_event', venueKind: 'home', venueConfirmed: true, type: 'The Cookout' });
    expect(pi.missingItems).not.toContain('Venue contact');
    expect(pi.missingItems).not.toContain('Venue rules');
  });

  test('a named venue on a host event stays a venue, and an explicit kind wins', () => {
    expect(venueFor({ recordKind: 'host_event', venue: 'VFW Post 3150' }).isHome).toBe(false);
    expect(venueFor({ ...dimrill, recordKind: 'host_event', venueKind: 'venue' }).isHome).toBe(false);
  });
});
