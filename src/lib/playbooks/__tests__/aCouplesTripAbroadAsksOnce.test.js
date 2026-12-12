// ─── A COUPLES TRIP ABROAD, SAID ONCE (trips e2e audit, owner 12/12/2026) ─────
// Register: demo/docs/audits/2026-12-12_TRIPS_E2E_AUDIT.json, T-007 and T-008.
// "Anniversary trip for two to Cancun, Mexico": the event names a country, so the
// shared abroad steps appear (intl_t_*). The plan's own call "Are you leaving the
// United States?" still read its default, "No, inside the United States", so the
// same plan told the two of them to book DOMESTIC fares (t_flights_home) beside
// the passport and Mexico entry steps (T-007). Answered yes, the plan then asked
// for passports three times and STEP enrollment twice, its own step beside the
// shared one (T-008).
import { playbookChecklist, choicePickFor } from '../index';

const NOW = new Date('2026-12-12T12:00:00');
const mx = (picks = {}) => ({ id: 'e1', type: 'Couples Trip', name: 'Cancun', date: '2027-06-10', endDate: '2027-06-14', guestMode: 'count', guestCount: 2, guestEstimate: 2, isDestination: true, venueCity: 'Cancun', venueCountry: 'Mexico', travelMode: 'fly', foodChoices: picks });
const ids = (e) => (playbookChecklist(e, NOW) || []).map((r) => String(r.id).replace(/^pbt-e1-/, ''));

test('a named country abroad answers "Are you leaving the United States?"', () => {
  expect(choicePickFor(mx(), 'abroad')).toBe('Yes, outside the United States');
});
test('with a country abroad named, no domestic-fare step beside the abroad steps', () => {
  const list = ids(mx());
  expect(list).toContain('intl_t_entry');
  expect(list).not.toContain('t_flights_home');
  expect(list).toContain('t_flights_abroad');
});
test('the host can still answer the call herself', () => {
  expect(choicePickFor(mx({ abroad: 'No, inside the United States' }), 'abroad')).toBe('No, inside the United States');
});
test('no country named: the call keeps its default', () => {
  const e = { ...mx(), venueCountry: undefined };
  expect(choicePickFor(e, 'abroad')).toBe('No, inside the United States');
});
test('one STEP enrollment step and one passport check, not two', () => {
  const list = ids(mx());
  expect(list.filter((i) => /step$/.test(i))).toHaveLength(1);
  expect(list).not.toContain('intl_t_passport');
  expect(list).toContain('t_passport_time');
});
test('a group trip abroad keeps the shared steps (it authors none of its own)', () => {
  const g = { ...mx(), id: 'e1', type: 'Group Trip', guestCount: 8, guestEstimate: 8, foodChoices: {} };
  const list = ids(g);
  expect(list).toEqual(expect.arrayContaining(['intl_t_step', 'intl_t_passport']));
});
