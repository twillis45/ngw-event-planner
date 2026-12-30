// ONE ROW PER KIND (owner, 12/28/2026: "Host doesn't need certain info. Rideshare gives too much info"). Every playbook
// role and the words a host types land on a named kind, and no kind is asked for what it does not have.
import fs from 'fs';
import path from 'path';
import { VENDOR_KINDS, vendorKind, cardShows, vendorSearchWord, PERSON_PARTS, ARRIVAL_QUESTION } from '../vendorKinds';
import { vendorCoiRequirement } from '../vendorIntelligence';
import { deriveVendorExpectedPromises } from '../vendorAccountability/derive';
import { draftVendorReconfirm, draftRideLine, vendorSearchUrl } from '../doItForMe';
import { arrivalAsk } from '../vendorAsks';
import { vendorPricingBasis } from '../knowledge/vendorPricing';
import { vendorsPathState } from '../partPaths';

const roles = (() => {
  const dir = path.join(__dirname, '../playbooks/data');
  const out = new Set();
  const seen = new Set();
  const walk = (o) => {
    if (!o || typeof o !== 'object' || seen.has(o)) return;
    seen.add(o);
    if (Array.isArray(o.vendors)) o.vendors.forEach((v) => v && v.category && out.add(v.category));
    Object.values(o).forEach(walk);
  };
  fs.readdirSync(dir).forEach((f) => walk(require('../playbooks/data/' + f)));
  return [...out];
})();

// Roles with no trade of their own: they get the short card on purpose. A new role that lands here is either added
// to a kind or written down here.
const GENERAL_CARD_ROLES = [
  'Crab house (steam & season crabs for pickup)', 'Boiled-by-the-pound seafood place (skip the rig)',
  'Adventure guide / driver (remote sites)', 'Auctioneer / benefit auctioneer', 'Buna / ceremony culture-bearer to lead',
  'Choreographer', 'Church / parish (if a Mass)', 'Drummer / dancer / cultural performer (Karamu)',
  'Face painter / balloon artist (kids and family parties)', 'Face painter or balloon artist', 'Facilitator (working sessions)',
  'Keynote / featured speakers (fees + travel + AV rider)', 'MC / event host', 'Professional minute-taker / court reporter',
  'Repast committee / church kitchen', 'Stationery (invitations + day-of paper)', 'Team-building activity provider',
];

const home = { date: '2027-06-12', venueKind: 'home', venueConfirmed: true, venueAddress: '12 Elm St, Dover, DE', type: 'Party' };
const hall = { date: '2027-06-12', venueKind: 'venue', venueName: 'Elks Hall', venue: 'Elks Hall', type: 'Party' };
const at = (category, more = {}) => ({ id: 'v1', name: 'Sam Co', category, status: 'Contracted', ...more });

describe('every hire lands on one kind', () => {
  test('all playbook roles', () => {
    expect(roles.length).toBeGreaterThan(150);
    expect(roles.filter((r) => vendorKind(r).key === 'other' && !GENERAL_CARD_ROLES.includes(r))).toEqual([]);
    expect(GENERAL_CARD_ROLES.filter((r) => !roles.includes(r) || vendorKind(r).key !== 'other')).toEqual([]);
  });

  test.each([
    ['party bus', 'hired'], ['shuttle', 'hired'], ['baker', 'baker'], ['cleaner', 'cleaner'], ['Rideshare', 'rides'],
    ['Rides home', 'rides'], ['Rideshare / car service staging', 'rides'], ['Transport (party bus / van / pre-booked rideshare)', 'hired'],
    ['Event insurance / liability rider', 'paper'], ['Babysitter', 'sitter'], ['Hotel', 'lodging'], ['Content creator', 'photographer'],
    ['Crab supplier (by the bushel)', 'shop'], ['DJ', 'entertainment'], ['Tent rental', 'rentals'],
  ])('%s is %s', (words, key) => expect(vendorKind(words).key).toBe(key));

  test('every row fills in every part', () => {
    const want = Object.keys(VENDOR_KINDS.caterer).sort();
    Object.entries(VENDOR_KINDS).forEach(([key, r]) => {
      expect([key, want.filter((p) => r[p] === undefined && p !== 'search')]).toEqual([key, []]);
    });
    expect(VENDOR_KINDS.other.fields).toEqual(PERSON_PARTS);
  });
});

describe('a kind is never asked for what it does not have', () => {
  const ride = at('Rideshare / car service staging', { name: '' });
  test('rides home: no deposit, contract, insurance, promises, arrival ask or price hint', () => {
    ['deposit', 'balance', 'payDue', 'contract', 'insurance', 'promises', 'contact', 'outreach', 'details', 'find'].forEach((p) => expect([p, cardShows(ride, p)]).toEqual([p, false]));
    expect(vendorCoiRequirement(ride, hall).level).toBe('not_needed');
    expect(deriveVendorExpectedPromises(ride, hall)).toEqual([]);
    expect(arrivalAsk({ ...ride, name: 'Uber' }, hall)).toBeNull();
    expect(vendorPricingBasis(ride.category)).toBeNull();
    expect(vendorSearchUrl(ride.category, 'Dover, DE')).toBeNull();
  });
  test('rides home: a tick, and the Hiring steps have no one to pay or write to', () => {
    expect(vendorKind(ride).status).toEqual(['Confirmed']);
    const s = vendorsPathState({ ...home, vendors: [{ ...ride, status: 'Confirmed', cost: 80 }] });
    expect([s.booked, s.confirmed, s.owed.length, s.coi.length, s.unsent.length]).toEqual([1, 1, 0, 0, 0]);
  });
  test('saved data is still shown', () => {
    expect(cardShows({ ...ride, depositAmt: 20 }, 'deposit')).toBe(true);
    expect(cardShows({ ...ride, contactName: 'Jo' }, 'contact')).toBe(true);
  });
  test('the line for guests carries the facts the host saved, and no others', () => {
    const body = draftRideLine(home, { ...ride, ridePickup: 'the front porch', arrivalTime: '01:00', ridePays: 'host' }).body;
    expect(body).toContain('the front porch');
    expect(body).toContain('1:00 AM');
    expect(body).toContain('I’m paying for rides.');
    const bare = draftRideLine(home, ride).body;
    expect(bare).not.toMatch(/undefined|Pickup|AM|paying/);
  });
  test('lodging and paper have no arrival', () => {
    ['Lodging / room block', 'Event insurance / liability rider'].forEach((c) => {
      expect(cardShows(at(c), 'time')).toBe(false);
      expect(arrivalAsk(at(c), hall)).toBeNull();
      expect(deriveVendorExpectedPromises(at(c), hall).map((p) => p.promiseKey)).toEqual([]);
    });
  });
});

describe('insurance at a private home', () => {
  const home0 = (c, more) => vendorCoiRequirement(at(c), { ...home, ...more }).level;
  test('no kind raises it', () => {
    const asked = roles.filter((r) => !/\b(bounce|tent|bar|bartender|bartending|mixologist)\b/i.test(r))
      .filter((r) => home0(r) !== 'not_needed');
    expect(asked).toEqual([]);
  });
  // A question only, never a required step (REVIEW-vendor, 12/30/2026; owner not yet ruled).
  test('a bounce house, a tent and a bartender are asked about, not required', () => {
    ['Bounce house / kids entertainer', 'Tent / canopy rental', 'Bartender', 'Bar / Beverage'].forEach((c) => expect([c, home0(c)]).toEqual([c, 'home_ask']));
  });
  test('the venue’s own words still ask', () => expect(home0('DJ', { houseRules: 'Certificate of insurance required' })).toBe('required'));
  test('away from home it is asked as before', () => expect(vendorCoiRequirement(at('Caterer'), hall).level).toBe('recommended'));
});

describe('whole words', () => {
  test('a content creator is not a tent', () => expect(vendorCoiRequirement(at('Content creator'), hall).level).not.toBe('required'));
  test('a bushel is not a bus', () => expect((vendorPricingBasis('Seafood supplier (by the bushel)') || {}).slug).not.toBe('transport'));
  test('staging a car service is no rental', () => expect(vendorPricingBasis('Car service staging').slug).toBe('transport'));
});

describe('the ask asks', () => {
  test('no arrival time yet: the draft asks for it and does not say all is set', () => {
    const d = draftVendorReconfirm(hall, at('DJ'), {});
    expect(d.body).toContain(ARRIVAL_QUESTION);
    expect(d.body).not.toContain('all set');
  });
  test('a time on the card: the day-before confirm stays', () => expect(draftVendorReconfirm(hall, at('DJ', { arrivalTime: '18:00' }), {}).body).toContain('Just confirming we’re all set'));
});

describe('find another', () => {
  test.each([['Chair / table rental', 'party rental'], ['Transportation (shuttle / limo)', 'shuttle service'], ['DJ', 'DJ'], ['Event insurance / liability rider', null]])('%s', (c, w) => expect(vendorSearchWord(c)).toBe(w));
});
