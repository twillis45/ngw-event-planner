// The Space sheet's "Waiting on" list (Option 2, "People and things"): what the host is waiting on, counted from the data and
// nothing else. A borrowed item not back and ONE row for the supplies still needed.
import { spaceWaiting } from '../spaceWaiting';

const JOBS = [];   // ignored: helpers are not on this list any more
const BORROWED = { rows: [
  { id: 'b1', what: '2 pop-up canopies', from: 'Aunt Dee Example', returned: false },
  { id: 'b2', what: 'Folding chairs', from: 'Marcus Example', returned: false },
  { id: 'b3', what: 'Coffee urn', from: 'Rose Example', returned: true },
], back: 1, total: 3 };
const SUPPLIES = [
  { name: 'plates', remaining: 38 }, { name: 'coffee mugs', remaining: 25 }, { name: 'champagne flutes', remaining: 25 },
  { name: 'chafing dishes', remaining: 2 }, { name: 'platters', remaining: 5 }, { name: 'napkins', remaining: 0 },
];

test('3 open is 2 borrowed + 1 supplies row, counted from the data; helpers are the Helpers screen’s, not this list’s', () => {
  const w = spaceWaiting({ jobs: JOBS, borrowed: BORROWED, supplies: SUPPLIES });
  expect(w.helpers).toBeUndefined();
  expect(w.borrowed.map((b) => b.id)).toEqual(['b1', 'b2']);
  expect(w.supplies.count).toBe(5);
  expect(w.supplies.sub).toBe('Plates, coffee mugs and 3 more');
  expect(w.open).toBe(3);
});

test('a borrowed item that is back is not waiting; it is done', () => {
  const w = spaceWaiting({ borrowed: BORROWED, supplies: SUPPLIES });
  expect(w.done.helpers).toBeUndefined();
  expect(w.done.borrowed.map((b) => b.id)).toEqual(['b3']);
});

test('nothing is invented: no data is "nothing tracked", all done is "everything answered"', () => {
  const none = spaceWaiting({ borrowed: { rows: [], back: 0, total: 0 }, supplies: [] });
  expect(none).toMatchObject({ open: 0, tracked: 0 });
  const all = spaceWaiting({ borrowed: { rows: [{ id: 'b', what: 'Urn', from: '', returned: true }], back: 1, total: 1 }, supplies: [{ name: 'plates', remaining: 0 }] });
  expect(all.open).toBe(0);
  expect(all.tracked).toBeGreaterThan(0);
});

test('one supply short reads as one, two read as "A and B"', () => {
  expect(spaceWaiting({ borrowed: { rows: [] }, supplies: [{ name: 'plates', remaining: 3 }] }).supplies).toMatchObject({ count: 1, sub: 'Plates' });
  expect(spaceWaiting({ borrowed: { rows: [] }, supplies: [{ name: 'plates', remaining: 3 }, { name: 'forks', remaining: 1 }] }).supplies.sub).toBe('Plates and forks');
});
