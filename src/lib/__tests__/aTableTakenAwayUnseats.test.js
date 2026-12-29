// A table taken away leaves its people without a seat, for every reader (audit G8, 12/29/2026).
import { buildSeatingPlan, autoAssignByGroup, spreadKeepingHouseholds, hasSeat } from '../seatingPlan';

const g = (id, over = {}) => ({ id, name: id, rsvp: 'Yes', ...over });
const ev = (over) => ({ tables: 2, guests: [g('a', { table: 1, group: 'x' }), g('b', { table: 3, group: 'x' })], ...over });

test('a guest at a table the plan no longer has is waiting for a seat', () => {
  const sp = buildSeatingPlan(ev());
  expect(sp.unassigned.map((x) => x.id)).toEqual(['b']);
  expect(sp.unassigned[0].table).toBeNull();
  expect(sp.totals.seated).toBe(1);
});

test('both ways of placing everyone seat them again', () => {
  expect(autoAssignByGroup(ev().guests, 2)[1].table).toBeLessThanOrEqual(2);
  expect(spreadKeepingHouseholds(ev().guests, 2).guests[1].table).toBeLessThanOrEqual(2);
});

test('a seat is a table the plan has; a table named in words stays hers', () => {
  expect(hasSeat(g('a', { table: 2 }), 2)).toBe(true);
  expect(hasSeat(g('a', { table: 3 }), 2)).toBe(false);
  expect(hasSeat(g('a'), 2)).toBe(false);
  expect(hasSeat(g('a', { table: 'Head table' }), 2)).toBe(true);
});
