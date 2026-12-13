// ─── THE RETURN LEG (owner 12/13/2026 live check: three Avianca cards looked identical; only the return differs) ───
import { normalizeFareResponse, fareFromOffer, backLine } from '../fareLookup';

const offer = (id, back) => ({ id, airline: 'Avianca', total: 770.94, currency: 'USD', expiresAt: '2099-01-01T00:00:00Z', departAt: '2027-03-13T14:30:00', arriveAt: '2027-03-14T17:00:00', stops: 1, durationMin: 1590, ...(back ? { back } : {}) });
const BACK = { departAt: '2027-03-18T18:00:00', arriveAt: '2027-03-19T14:10:00', stops: 1, durationMin: 1150 };
const norm = (offers) => normalizeFareResponse({ status: 'ok', searchedAt: '2026-12-13T09:30:00Z', offers });

test('the return leg survives the reader, so look-alike outbound flights can be told apart', () => {
  const r = norm([offer('a', BACK), offer('b', { ...BACK, departAt: '2027-03-18T12:30:00', arriveAt: '2027-03-19T05:30:00', durationMin: 960 })]);
  expect(r.offers[0].back).toEqual(BACK);
  expect(r.offers[0].back.departAt).not.toBe(r.offers[1].back.departAt);
});
test('a return leg with no readable times is dropped, not guessed; a one-way offer has none', () => {
  expect(norm([offer('a', { stops: 1 })]).offers[0].back).toBeUndefined();
  expect(norm([offer('a')]).offers[0].back).toBeUndefined();
});
test('a chosen fare keeps its return leg', () => {
  expect(fareFromOffer(norm([offer('a', BACK)]).offers[0], '2026-12-13T09:30:00Z').back).toEqual(BACK);
  expect(fareFromOffer(norm([offer('a')]).offers[0], '2026-12-13T09:30:00Z').back).toBeUndefined();
});
test('the return line reads in the airport clock, with stops and duration', () => {
  expect(backLine({ back: BACK })).toBe('Back 6:00p → 2:10p · 1 stop · 19h 10m');
  expect(backLine({})).toBe('');
});
