// A PUBLIC PLACE (a park, a beach) is a type of place, not a bookable venue (owner ruling 12/20/2026).
// venueFor derives it ONCE (`placeType` / `isPublic`) from the place kind its name says, or from the host's own
// third answer on the picker. Stored kinds stay 'home' | 'venue'. Every ask that was venue-only reads that one fact.
import { venueFor, confirmVenue, setVenue, VENUE_KINDS } from '../venueFor';
import { venuePathState, VENUE_PART } from '../partPaths';
import { partPath } from '../partPath';
import { derivePlaceIntelligence } from '../placeIntelligence';
import { suggestRainPlan, guestRainMessage } from '../weather';
import { draftVenueInquiry, draftParkingInstructions, venueSearchUrl } from '../doItForMe';

const base = { recordKind: 'host_event', type: 'Birthday', date: '2027-06-12', guestCount: 60 };
const PARK = { ...base, venue: 'Griffith Park', venueCity: 'Los Angeles', venueState: 'CA' };
const BEACH = { ...base, venue: 'Santa Monica Beach', venueCity: 'Santa Monica', venueState: 'CA' };
const RESTAURANT = { ...base, venue: 'Harbor Grill', venueKind: 'venue', venueConfirmed: true, venueCity: 'Annapolis', venueState: 'MD' };
const CHOSEN = { ...base, ...confirmVenue({}, { kind: 'public' }), venueCity: 'Anaheim', venueState: 'CA' };
const section = (ev, key) => derivePlaceIntelligence(ev).sections.find((x) => x.key === key);
const stepKeys = (ev) => partPath(VENUE_PART, venuePathState(ev)).steps.map((x) => x.k);

describe('the one fact: a public place', () => {
  test('a park or a beach by its name reads public; a restaurant does not', () => {
    expect(venueFor(PARK).isPublic).toBe(true);
    expect(venueFor(PARK).placeType).toBe('public');
    expect(venueFor(BEACH).isPublic).toBe(true);
    expect(venueFor(RESTAURANT).isPublic).toBe(false);
    expect(venueFor(RESTAURANT).placeType).toBe('venue');
  });
  test('the third tile is the host’s answer: stored as a venue, answered, public, no name needed', () => {
    expect(CHOSEN.venueKind).toBe('venue');
    const v = venueFor(CHOSEN);
    expect([v.kind, v.kindState, v.isPublic, v.isHome, v.placeType]).toEqual(['venue', 'answered', true, false, 'public']);
  });
  test('the four tiles are home, venue, restaurant, public — in that order', () => {
    expect(VENUE_KINDS.map((k) => k.value)).toEqual(['home', 'venue', 'restaurant', 'public']);
  });
  test('her own answer of venue or home on a named park outranks the name', () => {
    expect(venueFor({ ...PARK, ...confirmVenue({}, { kind: 'venue' }) }).isPublic).toBe(false);
    expect(venueFor({ ...PARK, ...confirmVenue({}, { kind: 'home' }) }).isPublic).toBe(false);
  });
  test('picking venue after public clears it', () => {
    const next = { ...CHOSEN, ...confirmVenue(CHOSEN, { kind: 'venue' }) };
    expect(venueFor(next).isPublic).toBe(false);
  });
  test('a named park with the kind unanswered still asks the kind', () => {
    expect(venueFor(PARK).kindState).toBe('inferred');
    expect(venuePathState(PARK).qs).toContain('kind');
    expect(venuePathState(CHOSEN).qs).not.toContain('kind');
  });
});

describe('a public place gets no booking ask', () => {
  test('no book-the-venue step; a restaurant keeps it', () => {
    expect(stepKeys(PARK)).not.toContain('booked');
    expect(stepKeys(CHOSEN)).not.toContain('booked');
    expect(stepKeys(RESTAURANT)).toContain('booked');
    const p = partPath(VENUE_PART, venuePathState(RESTAURANT));
    expect(p.steps.find((x) => x.k === 'booked').val).toBe('Not booked yet');
  });
  test('the path never offers “Book the venue” at a park', () => {
    const p = partPath(VENUE_PART, venuePathState({ ...PARK, ...confirmVenue({}, { kind: 'public' }), venueAddress: '4730 Crystal Springs Dr' }));
    expect(JSON.stringify(p)).not.toMatch(/Book the venue|Not booked yet/);
  });
  test('no venue letter to a park', () => {
    expect(draftVenueInquiry(PARK)).toBeNull();
    expect(draftVenueInquiry(RESTAURANT)).not.toBeNull();
    expect(venueSearchUrl(CHOSEN)).toBeNull();
    expect(venueSearchUrl({ ...base, venueCity: 'Anaheim', venueState: 'CA' })).not.toBeNull();
  });
});

describe('the place checks do not ask a venue’s questions of a public place', () => {
  const OFF = /with the venue|the venue’s|Ask the venue|venue who your/i;
  test.each([['park', PARK], ['beach', BEACH], ['the chosen tile', CHOSEN]])('%s: no venue contact, rules, parking or backup ask', (_n, ev) => {
    for (const key of ['contact', 'rules', 'parking', 'rain']) {
      const s = section(ev, key);
      expect([key, `${s.detail}`]).not.toEqual([key, expect.stringMatching(OFF)]);
    }
    expect(section(ev, 'contact').state).toBe('na');
    expect(section(ev, 'rules').state).toBe('na');
    expect(section(ev, 'parking').state).toBe('na');
  });
  test('the park rain ask is the neutral one; the permit note is the existing one', () => {
    expect(section(PARK, 'rain').detail).toBe('If any part of the day is outside, note the backup spot.');
    expect(derivePlaceIntelligence(PARK).notes).toContain('Public or large outdoor events often need a city or park permit — check with your city.');
    expect(derivePlaceIntelligence(CHOSEN).notes).toContain('Public or large outdoor events often need a city or park permit — check with your city.');
  });
  test('a restaurant keeps its asks', () => {
    expect(section(RESTAURANT, 'contact').state).toBe('needs');
    expect(section(RESTAURANT, 'rules').detail).toMatch(/room fee/);
    expect(section(RESTAURANT, 'parking').detail).toBe('Confirm parking with the venue so guests aren’t guessing.');
  });
});

describe('rain text at a public place is not a venue’s', () => {
  test('the starter plan and the guest note do not send people indoors at the park', () => {
    expect(suggestRainPlan(PARK)).not.toMatch(/indoors at Griffith Park|venue's indoor backup/);
    expect(suggestRainPlan(RESTAURANT)).toMatch(/Harbor Grill/);
    expect(guestRainMessage(PARK, null)).not.toMatch(/indoors at Griffith Park/);
  });
  test('the parking draft is not “confirm with the venue”', () => {
    expect(draftParkingInstructions(PARK)).not.toMatch(/confirm with the venue|fill in once the location is set|Parking/);
    expect(draftParkingInstructions(RESTAURANT)).toMatch(/confirm with the venue/);
  });
});

describe('only a name that ENDS in park or beach is a public place', () => {
  const of = (venue, more = {}) => venueFor({ ...base, venue, ...more }).isPublic;
  test.each(['Griffith Park', 'Santa Monica Beach', 'Venice Beach Park'])('%s is public', (n) => expect(of(n)).toBe(true));
  test.each(['Beach Club', 'Ocean Shore Inn', 'Sunset Beach House', 'Myrtle Beach Convention Center', 'Park Place Event Center', 'Grand Pavilion', 'Lakeside Pavilion',
    'Parkside Hall', 'Park Avenue Restaurant', 'Parker’s Steakhouse', 'Park Hyatt', 'Beach Grill'])('%s is not', (n) => expect(of(n)).toBe(false));
  test('a booked Lakeside Pavilion is a venue', () => {
    expect(of('Lakeside Pavilion', { vendors: [{ id: 'x', name: 'Lakeside Pavilion', category: 'Venue', status: 'Booked' }] })).toBe(false);
  });
  test('her tile still wins on any name', () => {
    expect(of('Beach Club', confirmVenue({}, { kind: 'public' }))).toBe(true);
  });
  test('saving a different name clears the public mark', () => {
    const ev = { ...base, ...confirmVenue({}, { kind: 'public' }), venue: 'Griffith Park' };
    expect(venueFor({ ...ev, ...setVenue(ev, { name: 'Maple Hall' }) }).isPublic).toBe(false);
  });
  test('a trip’s done label is never undefined with the mark set', () => {
    expect(venueFor({ ...base, type: 'Trip', venuePublic: true, venue: 'X' }).placeType).not.toBe('public');
  });
});
