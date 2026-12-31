// Late on the day (GAPS6 row 1): marking a vendor running late quiets the "hasn't arrived" alert, which used to stay.
import { computeDayAlerts } from '../dayAlerts';

const todayIso = new Date().toLocaleDateString('en-CA');
const ev = (arrivalStatus) => ({ id: 'e', date: todayIso, vendors: [{ id: 'd', name: 'DJ Marlo', status: 'Contracted', arrivalTime: '00:00', arrivalStatus }] });
const mine = (s) => computeDayAlerts(ev(s)).filter((a) => /-d$/.test(a.id));

beforeAll(() => { jest.useFakeTimers(); jest.setSystemTime(new Date(todayIso + 'T12:00:00')); });
afterAll(() => jest.useRealTimers());

// Late is amber, not red (owner, 12/26/2026).
test('not arrived and past their time: one amber alert', () => {
  expect(mine(undefined)).toEqual([expect.objectContaining({ id: 'ov-d', tier: 'warning', headline: 'DJ Marlo isn’t here yet' })]);
});
test('marked running late: a calm line that still carries the way to say they are here', () => {
  expect(mine('delayed')).toEqual([expect.objectContaining({ id: 'ov-d', tier: 'warning', headline: 'DJ Marlo is running late' })]);
});
test('arrived: nothing', () => expect(mine('arrived')).toEqual([]));
