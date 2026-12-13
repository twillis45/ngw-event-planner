// ─── THE INVITE CARRIES THE TRIP (owner 12/9/2026 11:11 PM: "Missing invite with destination info") ──
import { draftInvite, tripLines } from '../doItForMe';
import { STAY_FROM_PICK } from '../lodgingIntel';

const trip = {
  name: 'Destination Trip', type: 'Group Trip', isDestination: true, date: '2099-12-26', endDate: '2099-12-31',
  venue: 'Nizuc Resort and Spa', venueCity: 'Cancún', venueCountry: 'MX',
  airportOptions: [{ code: 'CUN', name: 'Cancún International' }],
};

describe('a destination invite says where to fly and when to book, from her data only', () => {
  it('names the airports she listed and the cited booking window', () => {
    const t = tripLines(trip);
    expect(t).toContain('Fly into Cancún International (CUN)');
    expect(t.some((l) => /^Book flights soon: fares are lowest 74–21 days out and climb inside 21\.$/.test(l))).toBe(true);
  });
  it('never says where everyone stays until it is held', () => {
    expect(tripLines({ ...trip, lodging: { hotelName: 'A place we like', from: STAY_FROM_PICK } }).some((l) => /Staying at/.test(l))).toBe(false);
    expect(tripLines({ ...trip, lodging: { hotelName: 'The Villa' } })).toContain('Staying at The Villa');
  });
  it('a local event carries none of it', () => {
    expect(tripLines({ ...trip, isDestination: false })).toEqual([]);
  });
  it('the draft that goes out carries the lines', () => {
    expect(draftInvite(trip, null, { rsvpUrl: 'https://x' }).body).toContain('Fly into Cancún International (CUN)');
  });
});
