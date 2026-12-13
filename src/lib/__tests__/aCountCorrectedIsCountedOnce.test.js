// A wrong headcount is corrected by recording again (After, ?neu=1, owner 12/12/2026). Correcting must give the same store as having
// recorded the right number the first time: one observation for the event, one event observed, never two.
import { applyReconciliation, isReconciled } from '../hostIntel';

const entry = (actual) => ({ eventId: 'ev1', date: '2026-12-10', attendance: { planned: 6, actual } });

describe('correcting a recorded count', () => {
  const before = undefined; // the profile had nothing before the first record
  const first = applyReconciliation(before, entry(6));

  test('recording again replaces the observation in place and does not count the event twice', () => {
    const fixed = applyReconciliation(first, entry(5));
    const obs = fixed.domains.attendance.observations.filter((o) => o.eventId === 'ev1');
    expect(obs).toHaveLength(1);
    expect(obs[0].actual).toBe(5);
    expect(fixed.eventsObserved).toBe(1);
    expect(isReconciled({ hostIntelligence: fixed }, 'ev1')).toBe(true);
  });

  test('the corrected store equals the store from recording the right number against the original before-state', () => {
    expect(applyReconciliation(first, entry(5))).toEqual(applyReconciliation(before, entry(5)));
  });

  test('correcting twice still leaves one observation, and restoring the first count restores the first store', () => {
    const twice = applyReconciliation(applyReconciliation(first, entry(5)), entry(7));
    expect(twice.domains.attendance.observations.filter((o) => o.eventId === 'ev1')).toHaveLength(1);
    expect(applyReconciliation(twice, entry(6))).toEqual(first);
  });

  test('another event is not disturbed by the correction', () => {
    const other = applyReconciliation(first, { eventId: 'ev2', date: '2026-11-01', attendance: { planned: 10, actual: 8 } });
    const fixed = applyReconciliation(other, entry(5));
    expect(fixed.domains.attendance.observations.map((o) => o.eventId).sort()).toEqual(['ev1', 'ev2']);
    expect(fixed.eventsObserved).toBe(2);
  });
});
