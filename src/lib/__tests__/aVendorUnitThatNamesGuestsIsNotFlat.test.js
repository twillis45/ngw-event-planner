// Batch 2 item 13 (audit 12/19 M6). Both estimators read only the exact unit 'per guest', so a caterer priced per 'guest'
// read as $18–45 in total. And an untouched watch party was told "Go with Super Bowl" on December 27.
import { ALL_PLAYBOOKS } from '../playbooks';
import { buildVendorPlan } from '../vendorPlan';
import { estimateTotalRange } from '../budgetEstimator/totalEstimate';
import { boardDecisionND } from '../decisionND';
import { vendorUnit } from '../vendorUnit';

// People being styled, never every guest.
const STYLED = ['Wedding · Hair + makeup artist'];
const rows = ALL_PLAYBOOKS.flatMap((pb) => (pb.vendors || []).map((v) => ({ type: pb.type, v })));
const planRow = (ev, category) => buildVendorPlan(ev).categories.find((c) => c.category === category);
const wrap = (nights) => ({ id: 'u1', date: '2026-06-12', ...(nights ? { endDate: '2026-06-' + (12 + nights) } : {}), guestCount: 20 });

describe('a unit that names guests is priced per guest', () => {
  test('no vendor row whose unit names a guest or a person is priced flat, except people being styled', () => {
    const named = rows.filter(({ v }) => /\b(guest|person)\b/i.test(String(v.costUnit || '')));
    expect(named.length).toBeGreaterThan(20);
    const flat = named.filter(({ v }) => !vendorUnit(v.costUnit).guest).map(({ type, v }) => type + ' · ' + v.category);
    expect(flat.sort()).toEqual(STYLED);
  });

  test('every such row reads per guest on the vendor plan', () => {
    const wrong = [];
    for (const { type, v } of rows) {
      if (!vendorUnit(v.costUnit).guest) continue;
      const row = planRow({ ...wrap(0), type }, v.category);
      if (row && !row.costUnit.startsWith('per guest')) wrong.push(type + ' · ' + v.category + ' · ' + row.costUnit);
    }
    expect(wrong).toEqual([]);
  });

  test('a Quinceañera caterer for 50 is 18–45 a head', () => {
    const row = planRow({ id: 'q', type: 'Quinceañera', date: '2026-06-12', guestCount: 50 }, 'Caterer');
    expect([row.estimateLow, row.estimateHigh]).toEqual([900, 2250]);
  });

  test('the required-vendor floor counts that caterer per guest too', () => {
    const at = (n) => estimateTotalRange({ type: 'Quinceañera', guestCount: n }).requiredVendorFloor;
    expect(at(51) - at(50)).toBe(18);
  });

  test('a per-night row is times guests times nights, a per-day row times days', () => {
    const one = planRow({ ...wrap(0), type: 'Team Retreat' }, 'Venue / retreat center');
    const two = planRow({ ...wrap(2), type: 'Team Retreat' }, 'Venue / retreat center');
    expect(two.estimateLow).toBe(one.estimateLow * 2);
    expect(one.estimateCopy).toMatch(/ a night,/);
    expect(two.estimateCopy).not.toMatch(/ a night,/);
    const meals = (n) => planRow({ ...wrap(n), type: 'Team Retreat' }, 'Caterer / meals').estimateLow;
    expect(meals(2)).toBe(meals(0) * 3);
    const facilitator = (n) => planRow({ ...wrap(n), type: 'Team Retreat' }, 'Facilitator (working sessions)');
    expect(facilitator(2).estimateLow).toBe(facilitator(0).estimateLow * 3);
    expect(facilitator(2).costUnit).toBe('flat');
  });

  test('hair and makeup stays one rate, not times the guests', () => {
    const row = planRow({ id: 'w', type: 'Wedding', date: '2026-06-12', guestCount: 100 }, 'Hair + makeup artist');
    expect([row.estimateLow, row.estimateHigh]).toEqual([150, 500]);
  });
});

describe('Super Bowl is our pick only on Super Bowl Sunday', () => {
  const pick = (date) => {
    const nd = boardDecisionND({ id: 'wp', type: 'Watch Party', date, guestCount: 12 }, { id: 'major_event' });
    return nd && nd.proposed ? nd.proposed.value : null;
  };
  test('a December 27 watch party gets no pick', () => expect(pick('2026-12-27')).toBeNull());
  test('no date, no pick', () => expect(pick(undefined)).toBeNull());
  test('February 14, 2027 and February 8, 2026 (both Super Bowl Sundays) may', () => {
    expect(pick('2027-02-14')).toBe('Super Bowl');
    expect(pick('2026-02-08')).toBe('Super Bowl');
  });
  test('the Sunday before does not', () => expect(pick('2027-02-07')).toBeNull());
});
