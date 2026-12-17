// ─── SEARCH READS THE SAME NAMES THE TILES SHOW (owner 12/17/2026, P4-2, finding #205) ───
// "venue" returned "Nothing matches" while a tile was named Venue, because Search matched a list of places typed in the shell, on a
// sentence it wrote for each. searchPlaces (src/searchIndex.js) builds them from the door rows and the part names the plan shows.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { sectionGroups } from '../../src/lib/sectionDirectory.js';
import { venueFor } from '../../src/lib/venueFor.js';
import { searchResults } from '../src/shellLists.js';
import { searchPlaces } from '../src/searchIndex.js';

const PARTY = { id: 'b', type: 'Birthday Party', name: 'Maya’s 30th', date: '2027-03-20', guestCount: 20 };
const TRIP = { id: 't', type: 'Group Trip', name: 'Lake week', date: '2027-06-04', endDate: '2027-06-07', guestCount: 8 };
const PARTS = ['datetime', 'location', 'headcount', 'food', 'budget', 'vendors', 'rentals'];
const placesFor = (event, partIds = PARTS) => searchPlaces({
  event, rows: sectionGroups({ event }).flatMap((g) => g.rows), partIds, venue: venueFor(event),
}).map((p) => ({ ...p, kind: 'go' }));
const find = (event, q, partIds) => searchResults({ plans: [], places: placesFor(event, partIds), q }).all.map((x) => x.label);

describe('search reads the tiles', () => {
  it('"venue" finds Venue, the tile that is named Venue', () => {
    expect(find(PARTY, 'venue')).toContain('Venue');
  });
  it('"food" still finds Food, drinks & supplies, and the old words still find it', () => {
    for (const q of ['food', 'spread', 'menu']) expect(find(PARTY, q)).toContain('Food, drinks & supplies');
  });
  it('a saved venue name finds the Venue row, and the row says it', () => {
    const ev = { ...PARTY, venue: 'Lakeside Pavilion', venueAddress: '12 Shore Rd' };
    expect(find(ev, 'lakeside')).toEqual(['Venue']);
    expect(find(ev, 'shore rd')).toEqual(['Venue']);
    expect(placesFor(ev).find((p) => p.k === 'venue').sub).toMatch(/^Lakeside Pavilion/);
  });
  it('no saved venue: nothing is searchable by a name the plan does not hold', () => {
    expect(find(PARTY, 'lakeside')).toEqual([]);
    expect(find({ ...PARTY, venue: 'TBD' }, 'tbd')).toEqual([]);
  });
  it('a part with no door of its own is a row, named by partTitle; a part under a door finds that door', () => {
    expect(find(PARTY, 'date & time')).toEqual(['Date & time']);
    expect(find(PARTY, 'where it happens')).toEqual(['Venue']);
    expect(find(PARTY, 'payments', [...PARTS, 'payments'])).toEqual(['People you’re hiring']);
  });
  it('a part the plan does not count is not searchable', () => {
    expect(find(PARTY, 'where it happens', ['datetime'])).toEqual([]);
    expect(find(PARTY, 'rain plan', PARTS)).toEqual([]);
  });
  it('a trip finds its own names: the door rows and the parts read the one voiced name', () => {
    expect(find(TRIP, 'where you’re going')).toEqual(['Where you’re going']);
    expect(find(TRIP, 'bookings')).toContain('Bookings');
  });
  it('an unknown word still returns nothing, and an empty field lists every door the plan has', () => {
    expect(find(PARTY, 'zzzqx')).toEqual([]);
    expect(find(PARTY, '').length).toBeGreaterThan(10);
  });
  it('guest names are not in the index', () => {
    const ev = { ...PARTY, guests: [{ id: 'g1', name: 'Wanda Quillfeather', status: 'yes' }] };
    expect(find(ev, 'quillfeather')).toEqual([]);
  });
});

describe('the shell does not carry its own list of places', () => {
  it('the typed list is gone: the shell builds Search from searchPlaces', () => {
    const shell = fs.readFileSync(path.join(__dirname, '..', 'src', 'HostShellV2.jsx'), 'utf8');
    expect(shell).not.toContain('const dRaw = [');
    expect(shell).toContain('searchPlaces(');
  });
});
