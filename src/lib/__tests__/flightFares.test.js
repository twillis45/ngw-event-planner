// ─── FARES YOU ARE COMPARING: ADD, CHOOSE, KEEP THE LINK (owner 12/13/2026: "finish the google first") ───
// Same shape as the stay shortlist: options, one chosen. Choosing is saved, not a half-filled form.
import { addFare, chooseFare, chosenFare } from '../flightFares';

test('adding a fare keeps the airline, the total and the link it came from', () => {
  const o = addFare([], { airline: 'Delta', total: 412, link: 'https://www.kayak.com/flights/IAD-MCO/2026-12-20' });
  expect(o).toEqual([{ airline: 'Delta', total: 412, link: 'https://www.kayak.com/flights/IAD-MCO/2026-12-20' }]);
});

test('no airline named says Another airline; a blank link is left off, never invented', () => {
  const o = addFare([], { airline: '', total: 99, link: '  ' });
  expect(o[0]).toEqual({ airline: 'Another airline', total: 99 });
});

test('a fare with no usable total is not added', () => {
  expect(addFare([{ airline: 'A', total: 1 }], { airline: 'B', total: null })).toHaveLength(1);
  expect(addFare([], { airline: 'B', total: 0 })).toHaveLength(0);
});

test('choosing marks exactly one fare chosen and clears the others', () => {
  let o = addFare(addFare([], { airline: 'A', total: 300 }), { airline: 'B', total: 250 });
  o = chooseFare(o, 1);
  expect(o.map((x) => x.status)).toEqual([undefined, 'chosen']);
  o = chooseFare(o, 0);
  expect(o.map((x) => x.status)).toEqual(['chosen', undefined]);
  expect(chosenFare(o)).toMatchObject({ airline: 'A', total: 300 });
});

test('choosing the chosen fare again lets it go; nothing chosen reads null', () => {
  const o = chooseFare(chooseFare(addFare([], { airline: 'A', total: 300 }), 0), 0);
  expect(chosenFare(o)).toBeNull();
});

test('removing the chosen fare leaves nothing chosen, and a bad index changes nothing', () => {
  const o = chooseFare(addFare([], { airline: 'A', total: 300 }), 0);
  expect(chooseFare(o, 5)).toEqual(o);
});

// ─── FOUND FARES (owner ruling 12/13/2026: a licensed lookup, host-started) ───
import { addFoundFares, retypeFare, overrideFare } from '../flightFares';

const OFFERS = [
  { id: 'o1', airline: 'Delta', total: 640, departAt: '2027-03-13T07:05:00', arriveAt: '2027-03-13T09:20:00', stops: 0, durationMin: 195, expiresAt: '2026-12-13T21:12:00Z' },
  { id: 'o2', airline: 'United', total: 590, stops: 1, durationMin: 515, expiresAt: '2026-12-13T21:12:00Z' },
];
const AT = '2026-12-13T20:42:00Z';

test('found fares join the shortlist with their source, search time, offer id and expiry', () => {
  const l = addFoundFares([{ airline: 'JetBlue', total: 655 }], OFFERS, AT);
  expect(l).toHaveLength(3);
  expect(l[1]).toMatchObject({ airline: 'Delta', total: 640, source: 'duffel', searchedAt: AT, offerId: 'o1', expiresAt: '2026-12-13T21:12:00Z' });
  expect(l[0]).toEqual({ airline: 'JetBlue', total: 655 });
});

test('the same found offer is never added twice', () => {
  const once = addFoundFares([], OFFERS, AT);
  expect(addFoundFares(once, OFFERS, AT)).toHaveLength(2);
});

test('choosing a found fare keeps what it came with, and still only one is chosen', () => {
  const l = chooseFare(addFoundFares([{ airline: 'JetBlue', total: 655, status: 'chosen' }], OFFERS, AT), 1);
  expect(l.filter((o) => o.status === 'chosen')).toHaveLength(1);
  expect(chosenFare(l)).toMatchObject({ airline: 'Delta', source: 'duffel', offerId: 'o1', searchedAt: AT });
});

test('typing a total in place of an expired fare makes it a typed fare: no source, no time, no expiry, still chosen', () => {
  const l = retypeFare(chooseFare(addFoundFares([], OFFERS, AT), 0), 0, 700);
  expect(l[0]).toEqual({ airline: 'Delta', total: 700, status: 'chosen' });
});

test('a total the host types over a found one is kept beside it, and the source stays', () => {
  const l = overrideFare(addFoundFares([], OFFERS, AT), 0, 610);
  expect(l[0]).toMatchObject({ total: 610, typedTotal: 610, source: 'duffel', offerId: 'o1' });
  expect(overrideFare(l, 0, 'nope')[0].total).toBe(610);
});

// ─── pasted fares: drafts become fare records only when kept (owner 12/13/2026) ───
describe('addPastedFare', () => {
  const { addPastedFare, chosenFare } = require('../flightFares');
  const { withTravelers } = require('../flightResultsText');
  const raw = { id: 'paste-kayak-1', airline: 'Frontier', total: 922, currency: 'USD', departAt: 'T21:25:00', arriveAt: 'T10:05:00', arriveDayOffset: 1, stops: 1, via: ['ATL'], durationMin: 760, fareClass: 'Basic', back: { departAt: 'T11:35:00', arriveAt: 'T00:39:00', arriveDayOffset: 1, stops: 2, via: ['ORD', 'MCO'], durationMin: 784 } };
  const draft = withTravelers(raw, 2);   // $922 listed for 2 travelers is $461 a person
  test('keeping a draft saves it per person, with the listed total, the count, its site and paste time (never duffel)', () => {
    const next = addPastedFare([], draft, 'Kayak', '2026-12-13T20:42:00Z');
    expect(next).toHaveLength(1);
    expect(next[0]).toMatchObject({ airline: 'Frontier', total: 461, listedTotal: 922, travelers: 2, source: 'paste', site: 'Kayak', searchedAt: '2026-12-13T20:42:00Z', offerId: 'paste-kayak-1', stops: 1, fareClass: 'Basic' });
    expect(next[0].back.via).toEqual(['ORD', 'MCO']);
    expect(next[0].expiresAt).toBeNull();
    expect(JSON.stringify(next)).not.toMatch(/duffel/i);
  });
  test('a draft with no traveler count cannot be kept: the app does not guess one', () => {
    expect(addPastedFare([], raw, 'Kayak', 'x')).toEqual([]);
    expect(addPastedFare([], { ...draft, travelers: 0 }, 'Kayak', 'x')).toEqual([]);
  });
  test('the same draft is never kept twice, and a draft with no price is not kept', () => {
    const once = addPastedFare([], draft, 'Kayak', '2026-12-13T20:42:00Z');
    expect(addPastedFare(once, draft, 'Kayak', '2026-12-13T20:50:00Z')).toBe(once);
    expect(addPastedFare([], { ...draft, total: 0 }, 'Kayak', 'x')).toEqual([]);
  });
  test('a kept pasted fare can be chosen like any other', () => {
    expect(chosenFare(require('../flightFares').chooseFare(addPastedFare([], draft, 'Kayak', 'x'), 0)).airline).toBe('Frontier');
  });
});

describe('ranking never reads a site label', () => {
  const fs = require('fs'); const path = require('path');
  const { parseFlightResults } = require('../flightResultsText'); const { rankDrafts } = require('../flightRanking');
  test('the order and every reason line are identical with and without Kayak\'s Best/Cheapest labels in the text', () => {
    const text = fs.readFileSync(path.join(__dirname, 'fixtures', 'kayak-real-owner-paste-1adult.txt'), 'utf8');
    const bare = text.split('\n').filter((l) => !/^(Best|Cheapest|Quickest)$/.test(l.trim())).join('\n');
    const a = parseFlightResults(text).options; const b = parseFlightResults(bare).options;
    expect(a.filter((o) => o.label)).not.toHaveLength(0);
    expect(b.filter((o) => o.label)).toHaveLength(0);
    for (const mode of ['suggested', 'cheapest', 'fastest', 'stops']) {
      const ra = rankDrafts(a, mode).ordered.map((x) => [x.draft.id, x.reason, x.flags]); const rb = rankDrafts(b, mode).ordered.map((x) => [x.draft.id, x.reason, x.flags]);
      expect(ra).toEqual(rb);
    }
  });
});
