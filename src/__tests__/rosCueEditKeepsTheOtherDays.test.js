// A trip's day screen shows day K's rows only; changing one row must not drop the other days' rows.
import { rosCueEdit, todaysRos } from '../lib/dayOfEdits';

const trip = {
  id: 't', type: "Couples’ trip", date: '2026-12-11', endDate: '2026-12-13', rosEdited: true,
  ros: [{ id: 'a', day: 1, time: '10:00', segment: 'Arrive' }, { id: 'b', day: 2, time: '11:00', segment: 'Brunch' }, { id: 'c', day: 3, time: '12:00', segment: 'Head home' }],
};

test('changing one of today’s rows keeps every other day’s rows', () => {
  const now = new Date(2026, 11, 12, 9, 0);
  expect(todaysRos(trip, now).map((r) => r.id)).toEqual(['b']);
  const { patch } = rosCueEdit(trip, 'b', { time: '11:30' });
  expect(patch.rosEdited).toBe(true);
  expect(patch.ros.map((r) => [r.id, r.time])).toEqual([['a', '10:00'], ['b', '11:30'], ['c', '12:00']]);
});
