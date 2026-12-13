import { emptyFilters, applyFilters, bandOf, stopsMax, emptyMessage, filterOptions, filterWords, LONG_LAYOVER_MIN } from '../flightFilters';
import { parseFlightResults } from '../flightResultsText';
import fs from 'fs'; import path from 'path';

const mk = (id, total, extra = {}) => ({ id, airline: 'American Airlines', total, currency: 'USD', departAt: 'T09:00:00', arriveAt: 'T15:00:00', arriveDayOffset: 0, stops: 1, layovers: [90],
  from: 'BWI', to: 'CUN', fareClass: 'Main', back: { departAt: 'T17:00:00', arriveAt: 'T23:00:00', arriveDayOffset: 0, stops: 1, layovers: [90] }, ...extra });
const f = (o) => ({ ...emptyFilters(), ...o });
const ids = (d, o) => applyFilters(d, f(o)).map((x) => x.id);

test('no filter lets everything through', () => { const d = [mk('a', 1), mk('b', 2)]; expect(applyFilters(d, emptyFilters())).toEqual(d); });

describe('stops (the worse of the two legs)', () => {
  const d = [mk('n', 1, { stops: 0, layovers: [], back: { stops: 0, layovers: [], departAt: 'T17:00:00', arriveAt: 'T23:00:00', arriveDayOffset: 0 } }), mk('o', 2), mk('t', 3, { back: { stops: 2, layovers: [60, 60], departAt: 'T17:00:00', arriveAt: 'T23:00:00', arriveDayOffset: 0 } }), mk('u', 4, { stops: null })];
  test('nonstop needs both legs nonstop; 1 or fewer; 2 or more; unread stops never pass', () => {
    expect(ids(d, { stops: '0' })).toEqual(['n']);
    expect(ids(d, { stops: '1' })).toEqual(['n', 'o']);
    expect(ids(d, { stops: '2+' })).toEqual(['t']);
    expect(stopsMax(d[3])).toBeNull();
  });
});
test('price: up to is inclusive', () => { const d = [mk('a', 399.99), mk('b', 400), mk('c', 400.01)]; expect(ids(d, { maxTotal: 400 })).toEqual(['a', 'b']); });
test('airlines: a draft passes when any of its airlines is chosen', () => {
  const d = [mk('a', 1, { airline: 'Frontier and JetBlue' }), mk('b', 2, { airline: 'United Airlines' })];
  expect(ids(d, { airlines: ['JetBlue'] })).toEqual(['a']);
  expect(ids(d, { airlines: ['United Airlines', 'Frontier'] })).toEqual(['a', 'b']);
});
describe('time windows', () => {
  test('boundaries: 7:59 is early, 8:00 morning, 11:59 morning, 12:00 afternoon, 4:59 pm afternoon, 5:00 pm evening, 8:59 pm evening, 9:00 pm late', () => {
    expect(['T07:59:00', 'T08:00:00', 'T11:59:00', 'T12:00:00', 'T16:59:00', 'T17:00:00', 'T20:59:00', 'T21:00:00', 'T00:30:00'].map(bandOf)).toEqual(['early', 'morning', 'morning', 'afternoon', 'afternoon', 'evening', 'evening', 'late', 'early']);
    expect(bandOf('')).toBeNull();
  });
  test('leaves and returns are separate and multi-select', () => {
    const d = [mk('a', 1, { departAt: 'T07:59:00' }), mk('b', 2, { departAt: 'T08:00:00' }), mk('c', 3, { departAt: 'T21:30:00', back: { departAt: 'T06:00:00', arriveAt: 'T09:00:00', arriveDayOffset: 0, stops: 1, layovers: [] } })];
    expect(ids(d, { leaves: ['early'] })).toEqual(['a']);
    expect(ids(d, { leaves: ['early', 'morning'] })).toEqual(['a', 'b']);
    expect(ids(d, { returns: ['early'] })).toEqual(['c']);
  });
});
describe('arrival', () => {
  test('same day hides a +1 on either leg, and an unread offset', () => {
    const d = [mk('a', 1), mk('b', 2, { arriveDayOffset: 1 }), mk('c', 3, { back: { departAt: 'T20:00:00', arriveAt: 'T01:00:00', arriveDayOffset: 1, stops: 1, layovers: [] } }), mk('d', 4, { arriveDayOffset: undefined })];
    expect(ids(d, { sameDay: true })).toEqual(['a']);
  });
  test('arrive by: strictly before the hour, and never on a +1 day', () => {
    const d = [mk('a', 1, { arriveAt: 'T09:59:00' }), mk('b', 2, { arriveAt: 'T10:00:00' }), mk('c', 3, { arriveAt: 'T08:00:00', arriveDayOffset: 1 })];
    expect(ids(d, { arriveBy: 10 })).toEqual(['a']);
  });
});
describe('layovers', () => {
  test('no long layovers: 4h00m passes, 4h01m does not (ASSUMPTION), either leg counts', () => {
    expect(LONG_LAYOVER_MIN).toBe(240);
    const d = [mk('a', 1, { layovers: [239] }), mk('b', 2, { layovers: [240] }), mk('c', 3, { layovers: [241] }), mk('d', 4, { back: { departAt: 'T17:00:00', arriveAt: 'T23:00:00', arriveDayOffset: 0, stops: 1, layovers: [300] } })];
    expect(ids(d, { noLong: true })).toEqual(['a', 'b']);
  });
  test('layovers the page did not time are not assumed short, but a nonstop has none', () => {
    const d = [mk('a', 1, { layovers: undefined }), mk('n', 2, { stops: 0, layovers: undefined, back: { departAt: 'T17:00:00', arriveAt: 'T23:00:00', arriveDayOffset: 0, stops: 0 } })];
    expect(ids(d, { noLong: true })).toEqual(['n']);
    expect(filterOptions([d[0]]).layovers.enabled).toBe(false);
  });
  test('overnight layovers cannot be told from the paste, so the filter is off with a reason and passes nothing if forced', () => {
    const o = filterOptions([mk('a', 1)]).overnight;
    expect(o.enabled).toBe(false); expect(o.reason).toMatch(/not when it starts/);
    expect(ids([mk('a', 1)], { noOvernight: true })).toEqual([]);
  });
});
test('bags: hides fares the page calls Basic; a draft with no fare class stays', () => {
  const d = [mk('a', 1, { fareClass: 'Basic Economy' }), mk('b', 2, { fareClass: 'Basic + Main Base' }), mk('c', 3, { fareClass: 'Main Base' }), mk('d', 4, { fareClass: undefined })];
  expect(ids(d, { bags: true })).toEqual(['c', 'd']);
});
test('airports: chips only when the paste carries more than one; each group filters on its own', () => {
  const d = [mk('a', 1, { from: 'BWI', to: 'CUN' }), mk('b', 2, { from: 'IAD', to: 'CUN' }), mk('c', 3, { from: 'BWI', to: 'CZM' })];
  expect(filterOptions(d).airports).toEqual({ from: ['BWI', 'IAD'], to: ['CUN', 'CZM'] });
  expect(filterOptions([d[0]]).airports).toEqual({ from: [], to: [] });
  expect(ids(d, { from: ['IAD'] })).toEqual(['b']);
  expect(ids(d, { from: ['BWI'], to: ['CZM'] })).toEqual(['c']);
});
test('filters combine with AND', () => { const d = [mk('a', 300, { stops: 0, back: { stops: 0, layovers: [], departAt: 'T17:00:00', arriveAt: 'T23:00:00', arriveDayOffset: 0 } }), mk('b', 500, { stops: 0, back: { stops: 0, layovers: [], departAt: 'T17:00:00', arriveAt: 'T23:00:00', arriveDayOffset: 0 } }), mk('c', 300)]; expect(ids(d, { stops: '0', maxTotal: 400 })).toEqual(['a']); });

describe('the zero-result message uses real counts', () => {
  const d = [mk('a', 300), mk('b', 350, { stops: 0, back: { stops: 0, layovers: [], departAt: 'T17:00:00', arriveAt: 'T23:00:00', arriveDayOffset: 0 } }), mk('c', 500, { stops: 0, back: { stops: 0, layovers: [], departAt: 'T17:00:00', arriveAt: 'T23:00:00', arriveDayOffset: 0 } })];
  test('names each filter and what dropping it alone would show', () => {
    const o = f({ stops: '0', maxTotal: 340 });
    expect(applyFilters(d, o)).toEqual([]);
    expect(emptyMessage(d, o)).toBe('No options with nonstop and up to $340. Without “nonstop”, 1 shows; Without “up to $340”, 2 show.');
  });
  test('when nothing brings any back, it says so', () => { expect(emptyMessage(d, f({ maxTotal: 100, stops: '2+' }))).toBe('No options with 2 or more stops and up to $100. Loosening any one of them does not bring any back.'); });
  test('no active filter, no message', () => { expect(emptyMessage(d, emptyFilters())).toBe(''); expect(filterWords(emptyFilters())).toEqual([]); });
});
test('the layover rule and its words agree: 4h00m passes, 4h01m does not, and the label says "4h or less"', () => {
  expect(filterWords(f({ noLong: true }))).toEqual([{ key: 'noLong', label: 'layovers of 4h or less' }]);
  const d = [mk('a', 1, { layovers: [240] }), mk('b', 2, { layovers: [241] })];
  expect(ids(d, { noLong: true })).toEqual(['a']);
  expect(emptyMessage([d[1]], f({ noLong: true }))).toMatch(/^No options with layovers of 4h or less\./);
});
describe('options come from the data', () => {
  test('counts, price steps and airlines with their cheapest price', () => {
    const d = [mk('a', 305), mk('b', 640, { airline: 'United Airlines', stops: 0, back: { stops: 0, layovers: [], departAt: 'T17:00:00', arriveAt: 'T23:00:00', arriveDayOffset: 0 } }), mk('c', 420)];
    const o = filterOptions(d);
    expect(o.stops.counts).toEqual({ any: 3, '0': 1, '1': 3, '2+': 0 });
    expect(o.price.min).toBe(305); expect(o.price.max).toBe(640); expect(o.price.steps[o.price.steps.length - 1]).toBeGreaterThanOrEqual(640);
    expect(o.airlines).toEqual([{ name: 'American Airlines', cheapest: 305, count: 2 }, { name: 'United Airlines', cheapest: 640, count: 1 }]);
    expect(o.leaves.morning).toBe(3);
  });
  test('on the real copy: ten drafts, one origin and one destination, so no airport chips', () => {
    const d = parseFlightResults(fs.readFileSync(path.join(__dirname, 'fixtures', 'kayak-real-owner-paste-1adult.txt'), 'utf8')).options;
    const o = filterOptions(d);
    expect(o.stops.counts.any).toBe(10); expect(o.airports).toEqual({ from: [], to: [] }); expect(o.layovers.enabled).toBe(true); expect(o.bags.enabled).toBe(true);
    expect(o.airlines.map((a) => a.name)).toEqual(expect.arrayContaining(['American Airlines', 'United Airlines', 'Southwest', 'JetBlue']));
  });
});
