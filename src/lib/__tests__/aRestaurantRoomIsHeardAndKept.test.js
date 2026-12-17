// ─── A PRIVATE ROOM AT A RESTAURANT IS HEARD, AND KEPT AS THE PLACE ──────────
// NYE-25 walkthrough (12/16/2026), findings #1 and #54: "renting a private room
// at a restaurant" was listed under "Didn't make it into the plan" and no venue
// was recorded. The way "at a restaurant downtown" is already kept (verbatim as
// the venue, so the one kind reader knows it is a restaurant) now holds for the
// private room too. Made-up places only.
import { parseSmartEventText, unusedClauses } from '../smartParseEvent';
import { eventFromSentence } from '../eventFromSentence';
import { venueFor } from '../venueFor';

const NYE = "New Year's Eve party for 25 on Dec 31 at 6 PM in Alexandria, VA, renting a private room at a restaurant";

describe('a private room at a restaurant is kept as the place', () => {
  test('the walkthrough sentence records a venue, a venue kind and the town', () => {
    const p = parseSmartEventText(NYE);
    expect(p.venue).toBe('A private room at a restaurant');
    expect(p.venueKind).toBe('venue');
    expect(p.venueCity).toBe('Alexandria');
  });
  test('it is not reported as left out of the plan', () => {
    expect(unusedClauses(NYE).join(' · ')).not.toMatch(/restaurant|private room/i);
  });
  test('the one kind reader calls it a restaurant', () => {
    const ev = { recordKind: 'host_event', ...(() => { const p = parseSmartEventText(NYE); return { venue: p.venue, venueKind: p.venueKind, venueCity: p.venueCity, venueState: p.venueState }; })() };
    expect(venueFor(ev).isHome).toBe(false);
    expect(venueFor(ev).placeKind).toBe('restaurant');
  });
  test('the event made from the sentence carries it', () => {
    const ev = eventFromSentence({ text: NYE, parsed: parseSmartEventText(NYE), id: 'e1', rsvpCode: 'r1' });
    expect(ev.venue).toBe('A private room at a restaurant');
    expect(ev.venueKind).toBe('venue');
  });
  for (const said of [
    'Birthday dinner for 12 on June 5, booking a private dining room at a restaurant',
    'Rehearsal dinner for 30 next Friday, reserving a private room at a restaurant',
  ]) {
    test(`"${said.split(', ').pop()}"`, () => {
      const p = parseSmartEventText(said);
      expect(p.venue).toMatch(/private (dining )?room at a restaurant/i);
      expect(p.venueKind).toBe('venue');
      expect(unusedClauses(said).join(' · ')).not.toMatch(/restaurant/i);
    });
  }
  test('a home dinner is still a home, and no restaurant is invented', () => {
    const p = parseSmartEventText('Dinner for 8 at my house on June 5');
    expect(p.venueKind).toBe('home');
    expect(p.venue).not.toMatch(/restaurant/i);
  });
  test('a restaurant she did not say is not recorded', () => {
    const p = parseSmartEventText('New Year’s Eve party for 25 on Dec 31 at 6 PM in Alexandria, VA');
    expect(p.venue).toBe('');
  });
});

describe('what she said is kept, and the one she did not name is still asked', () => {
  const ev = { recordKind: 'host_event', venue: 'A private room at a restaurant', venueKind: 'venue', venueCity: 'Alexandria', venueState: 'VA' };
  test('the place is set, as a restaurant, with a line a guest can read', () => {
    const v = venueFor(ev);
    expect(v.isSet).toBe(true);
    expect(v.displayLine).toBe('A private room at a restaurant · Alexandria, VA');
  });
  test('but it is not an address a guest can find, so the address is still open', () => {
    const v = venueFor(ev);
    expect(v.addressSettled).toBe(false);
    expect(v.findable).toBe(false);
  });
  test('naming the restaurant settles it', () => {
    expect(venueFor({ ...ev, venue: 'Harbor Grill, Birch Room' }).addressSettled).toBe(true);
    expect(venueFor({ ...ev, venueAddress: '110 King St, Alexandria, VA' }).findable).toBe(true);
  });
});
