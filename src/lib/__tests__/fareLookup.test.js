// ─── THE FARE LOOKUP CONTRACT (owner ruling 12/13/2026: a licensed live lookup, host-started only) ───
// One injectable async findFares(search) -> { status, searchedAt, offers }. These pin the normalizer, the totals basis,
// the expiry rule and the search the app will ask for. Nothing here calls a service.
import {
  FARE_BASIS, isFareServiceConfigured, travelerCount, fareTotals, fareSearchFrom,
  normalizeFareResponse, fareFromOffer, isExpired, clockTime, localClock, legsLine,
} from '../fareLookup';

const NOW = '2026-12-13T20:42:00Z';
const offer = (o = {}) => ({ id: 'off_1', airline: 'Delta', departAt: '2027-03-13T07:05:00', arriveAt: '2027-03-13T09:20:00', stops: 0, durationMin: 195, total: 640, currency: 'USD', expiresAt: '2026-12-13T21:12:00Z', ...o });

test('the service is configured only by a real http(s) address; unset or blank is off', () => {
  expect(isFareServiceConfigured(undefined)).toBe(false);
  expect(isFareServiceConfigured('')).toBe(false);
  expect(isFareServiceConfigured('  ')).toBe(false);
  expect(isFareServiceConfigured('fares')).toBe(false);
  expect(isFareServiceConfigured('https://fares.example.com/search')).toBe(true);
});

test('the fare basis is one named constant, per person by default', () => {
  expect(FARE_BASIS).toBe('per_person');
});

test('a fare is per person and the trip multiplies by travelers (two on a couples trip)', () => {
  expect(fareTotals(640, 2)).toEqual({ perPerson: 640, forTrip: 1280 });
  expect(fareTotals(590, 2).forTrip).toBe(1180);
  expect(fareTotals(100.1, 3).forTrip).toBe(300.3);
  expect(fareTotals(640, 2, 'for_trip')).toEqual({ perPerson: 320, forTrip: 640 });
});

test('traveler count is two on a couples trip and one otherwise', () => {
  expect(travelerCount({ type: 'Couples Trip' })).toBe(2);
  expect(travelerCount({ type: 'Group Trip' })).toBe(1);
  expect(travelerCount({})).toBe(1);
});

test('the search needs both airport codes and a start date; nothing is guessed', () => {
  const ev = { type: 'Couples Trip', date: '2027-03-13', endDate: '2027-03-18', flights: { from: 'iad', airports: [{ code: 'cun' }] } };
  expect(fareSearchFrom(ev)).toEqual({ from: 'IAD', to: 'CUN', depart: '2027-03-13', back: '2027-03-18', travelers: 2 });
  expect(fareSearchFrom({ ...ev, flights: { airports: [{ code: 'CUN' }] } })).toBeNull();
  expect(fareSearchFrom({ ...ev, flights: { from: 'Washington', airports: [{ code: 'CUN' }] } })).toBeNull();
  expect(fareSearchFrom({ ...ev, date: '' })).toBeNull();
  expect(fareSearchFrom({ ...ev, flights: { from: 'IAD' } })).toBeNull();
});

test('a good answer is listed lowest total first, and that is the only order', () => {
  const r = normalizeFareResponse({ status: 'ok', searchedAt: NOW, offers: [offer({ id: 'a', total: 655 }), offer({ id: 'b', total: 590 }), offer({ id: 'c', total: 640 })] });
  expect(r.status).toBe('ok');
  expect(r.offers.map((o) => o.id)).toEqual(['b', 'c', 'a']);
  expect(r.searchedAt).toBe(NOW);
});

test('a total sent as text is read; an offer with no airline, no id or no positive total is dropped, never repaired', () => {
  const r = normalizeFareResponse({ status: 'ok', searchedAt: NOW, offers: [offer({ total: '640.00' }), offer({ id: 'x', airline: '' }), offer({ id: '', airline: 'A' }), offer({ id: 'z', total: 0 }), offer({ id: 'w', total: 'free' }), null] });
  expect(r.offers).toHaveLength(1);
  expect(r.offers[0].total).toBe(640);
});

test('an offer in another currency is dropped, so a figure is never shown in the wrong money', () => {
  const r = normalizeFareResponse({ status: 'ok', searchedAt: NOW, offers: [offer({ currency: 'EUR' }), offer({ id: 'u', currency: 'usd' })] });
  expect(r.offers.map((o) => o.id)).toEqual(['u']);
});

test('ok with nothing usable is none; none stays none', () => {
  expect(normalizeFareResponse({ status: 'ok', searchedAt: NOW, offers: [] }).status).toBe('none');
  expect(normalizeFareResponse({ status: 'ok', searchedAt: NOW, offers: [offer({ airline: '' })] }).status).toBe('none');
  const n = normalizeFareResponse({ status: 'none', searchedAt: NOW });
  expect(n).toEqual({ status: 'none', searchedAt: NOW, offers: [] });
});

test('anything else is the service not reached, and carries no offers', () => {
  for (const bad of [null, undefined, 'x', 42, {}, { status: 'boom' }, { status: 'unreachable' }]) {
    const r = normalizeFareResponse(bad);
    expect(r.status).toBe('unreachable');
    expect(r.offers).toEqual([]);
  }
});

test('a missing search time is filled with now, never left off a found fare', () => {
  const r = normalizeFareResponse({ status: 'ok', offers: [offer()] }, new Date(NOW));
  expect(r.searchedAt).toBe(new Date(NOW).toISOString());
});

test('a looked-up fare keeps its source, search time, offer id and expiry', () => {
  const f = fareFromOffer(offer(), NOW);
  expect(f).toMatchObject({ airline: 'Delta', total: 640, source: 'duffel', searchedAt: NOW, offerId: 'off_1', expiresAt: '2026-12-13T21:12:00Z', departAt: '2027-03-13T07:05:00', stops: 0, durationMin: 195 });
  expect(f.status).toBeUndefined();
});

test('a found fare is expired once its time has passed; a typed fare never is', () => {
  const f = fareFromOffer(offer(), NOW);
  expect(isExpired(f, Date.parse('2026-12-13T21:11:00Z'))).toBe(false);
  expect(isExpired(f, Date.parse('2026-12-13T21:12:00Z'))).toBe(true);
  expect(isExpired({ airline: 'JetBlue', total: 655 }, Date.parse('2030-01-01'))).toBe(false);
  expect(isExpired({ ...f, expiresAt: undefined }, Date.parse('2030-01-01'))).toBe(false);
});

test('times read as the airport reads them, and the search time as the host reads it', () => {
  expect(localClock('2027-03-13T07:05:00')).toBe('7:05a');
  expect(localClock('2027-03-13T13:45:00')).toBe('1:45p');
  expect(localClock('2027-03-13T00:10:00')).toBe('12:10a');
  expect(localClock('2027-03-13T12:00:00')).toBe('12:00p');
  expect(localClock('nonsense')).toBe('');
  expect(clockTime('2026-12-13T15:42:00-05:00', 'America/New_York')).toBe('3:42 PM');
});

test('the legs line says stops and duration in words', () => {
  expect(legsLine({ stops: 0, durationMin: 195 })).toBe('Nonstop · 3h 15m');
  expect(legsLine({ stops: 1, durationMin: 515 })).toBe('1 stop · 8h 35m');
  expect(legsLine({ stops: 2, durationMin: 600 })).toBe('2 stops · 10h');
  expect(legsLine({})).toBe('');
});
