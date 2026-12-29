// Batch 2 item 23. 20 typed guests bought food for 21; naming the first one dropped it to 20 (brunch: $502 to $489).
import { sizingGuests, sizingRange, eventSizing, playbookFoodPlan } from '../playbooks';

const one = [{ id: 'a', name: 'Ana', rsvp: '' }];
const at = (over) => ({ id: 'f1', type: 'Brunch', date: '2027-06-13', guestCount: 20, ...over });
const sized = (ev) => {
  const fp = playbookFoodPlan(ev);
  const s = eventSizing(ev);
  const r = sizingRange(ev);
  return { size: sizingGuests(ev), ceiling: s.ceiling, floor: s.floor, label: r.label, low: fp.totalLow, high: fp.totalHigh, guests: fp.guests };
};

test.each(['Brunch', 'Birthday', 'Dinner Party'])('%s: no names and one name give the same size and food total', (type) => {
  const none = sized(at({ type }));
  expect(none.low).toBeGreaterThan(0);
  expect(sized(at({ type, guests: one }))).toEqual(none);
});

test('the list at the typed count stops padding, as before', () => {
  const guests = Array.from({ length: 20 }, (_, i) => ({ id: 'g' + i, name: 'G' + i, rsvp: 'Yes' }));
  expect(sizingGuests(at({ guests }))).toBe(20);
});

test.each([{ guestCountLocked: true }, { isDestination: true }])('a committed count stays exact: %o', (over) => {
  expect(sizingGuests(at(over))).toBe(20);
  expect(sizingGuests(at({ ...over, guests: one }))).toBe(20);
});
