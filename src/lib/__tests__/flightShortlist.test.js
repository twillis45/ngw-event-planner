import {
  parseFlightUrl, realDay, normalizeFlightOption, addFlightFromUrl, flightIntel,
  flightTravelers, pickFlight, flightsCommitted, airportsNear, flightSearchUrl,
} from '../flightShortlist';
import { hostSpending } from '../hostSpending';

const SAMPLE = 'https://www.google.com/travel/flights?q=Flights+from+BWI+to+Cancun+on+2027-01-15+returning+2027-01-20&sei=uB4da6n9CZOv4O0P76nKqAs&sgst=1797070520_AeR99zlA6GzTzGM0gbeI1v_wtumwk2bg58TyA5brgR8cg6QZbg';

describe('parseFlightUrl', () => {
  test('the owner sample states origin, destination, depart and return', () => {
    const p = parseFlightUrl(SAMPLE);
    expect(p.ok).toBe(true);
    expect(p.platform).toBe('google-flights');
    expect(p.origin).toMatchObject({ text: 'BWI', code: 'BWI', city: 'Baltimore' });
    expect(p.destination).toEqual({ text: 'Cancun', code: null, city: null }); // a city is never turned into a code
    expect(p.departDate).toBe('2027-01-15');
    expect(p.returnDate).toBe('2027-01-20');
    expect(p.stated).toEqual(['origin', 'destination', 'departDate', 'returnDate']);
  });
  test('one way, and a scheme-less paste', () => {
    const p = parseFlightUrl('google.com/travel/flights?q=Flights+from+IAD+to+MCO+on+2027-03-02');
    expect(p).toMatchObject({ ok: true, departDate: '2027-03-02', returnDate: null });
    expect(p.destination.code).toBe('MCO');
  });
  test('a recognised link that states nothing readable keeps the link, all blank', () => {
    const p = parseFlightUrl('https://www.google.com/travel/flights/search?tfs=CBwQAhoeEgoyMDI3LTAxLTE1');
    expect(p.ok).toBe(true);
    expect(p.stated).toEqual([]);
    expect(p.origin).toBeNull();
    expect(p.departDate).toBeNull();
  });
  test('refusals', () => {
    expect(parseFlightUrl('')).toEqual({ ok: false, reason: 'empty' });
    expect(parseFlightUrl('not a link at all')).toEqual({ ok: false, reason: 'not-a-link' });
    expect(parseFlightUrl('https://www.airbnb.com/rooms/1')).toEqual({ ok: false, reason: 'not-flights' });
    expect(parseFlightUrl('https://evilgoogle.com/travel/flights?q=Flights+from+A+to+B').ok).toBe(false);
  });
  test('impossible dates and a return before the departure are not kept', () => {
    expect(realDay('2027-02-30')).toBeNull();
    const p = parseFlightUrl('https://www.google.com/travel/flights?q=Flights+from+BWI+to+Cancun+on+2027-01-20+returning+2027-01-15');
    expect(p.departDate).toBe('2027-01-20');
    expect(p.returnDate).toBeNull();
  });
  test('a pasted link never yields a price, airline or stops', () => {
    const o = addFlightFromUrl({}, SAMPLE).added;
    expect(o.pricePerPerson).toBeNull();
    expect(o.airline).toBe('');
    expect(o.stops).toBeNull();
  });
});

describe('the shortlist', () => {
  const ev = (extra) => ({ id: 'e', guestCount: 4, flightOptions: [], ...extra });
  test('adds a link once; the same link twice is a duplicate', () => {
    const a = addFlightFromUrl(ev(), SAMPLE);
    expect(a.ok).toBe(true);
    expect(addFlightFromUrl(ev({ flightOptions: a.options }), SAMPLE)).toEqual({ ok: false, reason: 'duplicate' });
  });
  test('cheapest is flagged only with two prices; totals are price x travelers', () => {
    const base = [{ id: 'a', url: 'u1', pricePerPerson: 500 }, { id: 'b', url: 'u2' }];
    let fi = flightIntel(ev({ flightOptions: base }));
    expect(fi.cheapestId).toBeNull();
    expect(fi.options[0].total).toBe(2000);
    expect(fi.options[1].total).toBeNull();
    fi = flightIntel(ev({ flightOptions: [base[0], { ...base[1], pricePerPerson: 420 }] }));
    expect(fi.cheapestId).toBe('b');
    fi = flightIntel(ev({ flightOptions: [{ id: 'a', pricePerPerson: 400 }, { id: 'b', pricePerPerson: 400 }] }));
    expect(fi.cheapestId).toBeNull(); // a tie is not "cheapest"
  });
  test('a plan for two flies two; a typed count wins; an invented headcount is not used', () => {
    expect(flightTravelers({ guestCount: 2 })).toEqual({ count: 2, source: 'plan' });
    expect(flightTravelers({ guestCount: 9, flightTravelers: 3 })).toEqual({ count: 3, source: 'typed' });
    expect(flightTravelers({ guestEstimate: 40, guestCountSource: 'playbook-typical' }).count).toBeNull();
    const fi = flightIntel({ guestEstimate: 40, guestCountSource: 'playbook-typical', flightOptions: [{ id: 'a', pricePerPerson: 100 }] });
    expect(fi.options[0].total).toBeNull();
  });
  test('pick, re-pick and clear; gone stays gone', () => {
    const opts = [{ id: 'a' }, { id: 'b' }, { id: 'c', status: 'gone' }];
    const one = pickFlight({ flightOptions: opts }, 'b');
    expect(one.map((o) => o.status)).toEqual(['option', 'chosen', 'gone']);
    expect(pickFlight({ flightOptions: one }, null).map((o) => o.status)).toEqual(['option', 'option', 'gone']);
  });
});

describe('the pick moves money into the plan', () => {
  const picked = (extra) => ({ id: 'e', guestCount: 2, flightOptions: [{ id: 'a', url: 'u', pricePerPerson: 480, status: 'chosen' }], ...extra });
  test('price x travelers', () => { expect(flightsCommitted(picked())).toBe(960); });
  test('nothing without a price, a pick, or a count', () => {
    expect(flightsCommitted(picked({ flightOptions: [{ id: 'a', status: 'chosen' }] }))).toBe(0);
    expect(flightsCommitted(picked({ flightOptions: [{ id: 'a', pricePerPerson: 480 }] }))).toBe(0);
    expect(flightsCommitted({ flightOptions: [{ id: 'a', pricePerPerson: 480, status: 'chosen' }] })).toBe(0);
  });
  test('a budget row for flights wins, never charged twice', () => {
    expect(flightsCommitted(picked({ budget: [{ id: 1, category: 'Flights', budgeted: 900 }] }))).toBe(0);
  });
  test('reaches the plan: hostSpending carries a committed Flights part', () => {
    const f = hostSpending(picked()).categories.find((c) => c.label === 'Flights');
    expect(f).toBeTruthy();
    expect(f.expected).toBe(960);
    expect(f.committed).toBe(960);
  });
});

describe('airportsNear', () => {
  test('the Washington area offers BWI, IAD and DCA', () => {
    const r = airportsNear({ text: 'BWI', code: 'BWI' });
    expect(r.known).toBe(true);
    expect(r.airports.map((a) => a.code)).toEqual(expect.arrayContaining(['BWI', 'IAD', 'DCA']));
  });
  test('a place not in the table says so instead of guessing', () => {
    const r = airportsNear({ text: 'Cancun', code: null });
    expect(r.known).toBe(false);
    expect(r.airports).toEqual([]);
    expect(r.note).toMatch(/Cancun is not in our airport list/);
  });
});

describe('flightSearchUrl', () => {
  test('a search from another airport reads back as the same trip', () => {
    const u = flightSearchUrl({ from: 'IAD', to: 'Cancun', departDate: '2027-01-15', returnDate: '2027-01-20' });
    const p = parseFlightUrl(u);
    expect(p).toMatchObject({ ok: true, departDate: '2027-01-15', returnDate: '2027-01-20' });
    expect(p.origin.code).toBe('IAD');
    expect(p.destination.text).toBe('Cancun');
  });
  test('no search without both ends', () => { expect(flightSearchUrl({ from: 'IAD' })).toBeNull(); });
});
