// The Space sheet's "Waiting on" list (Option 2, "People and things"): what the host is waiting on, counted from the data and
// nothing else. A helper who has not confirmed, a borrowed item not back, and ONE row for the supplies still needed.
import { spaceWaiting } from '../spaceWaiting';

const job = (helperId, helperName, itemId, label, status) => ({ helperId, helperName, itemId, label, status });

const JOBS = [
  job('h-jordan', 'Jordan Example', 't1', 'Runs the welcome table', 'assigned'),
  job('h-rae', 'Rae Example', 't2', 'Brings the drinks and ice', 'assigned'),
  job('h-kim', 'Kim Example', 't3', 'Sets up chairs', 'confirmed'),
];
const BORROWED = { rows: [
  { id: 'b1', what: '2 pop-up canopies', from: 'Aunt Dee Example', returned: false },
  { id: 'b2', what: 'Folding chairs', from: 'Marcus Example', returned: false },
  { id: 'b3', what: 'Coffee urn', from: 'Rose Example', returned: true },
], back: 1, total: 3 };
const SUPPLIES = [
  { name: 'plates', remaining: 38 }, { name: 'coffee mugs', remaining: 25 }, { name: 'champagne flutes', remaining: 25 },
  { name: 'chafing dishes', remaining: 2 }, { name: 'platters', remaining: 5 }, { name: 'napkins', remaining: 0 },
];

test('5 open is 2 helpers + 2 borrowed + 1 supplies row, counted from the data', () => {
  const w = spaceWaiting({ jobs: JOBS, borrowed: BORROWED, supplies: SUPPLIES });
  expect(w.helpers.map((h) => h.name)).toEqual(['Jordan Example', 'Rae Example']);
  expect(w.borrowed.map((b) => b.id)).toEqual(['b1', 'b2']);
  expect(w.supplies.count).toBe(5);
  expect(w.supplies.sub).toBe('Plates, coffee mugs and 3 more');
  expect(w.open).toBe(5);
});

test('a helper who has confirmed, and a borrowed item that is back, are not waiting; they are done', () => {
  const w = spaceWaiting({ jobs: JOBS, borrowed: BORROWED, supplies: SUPPLIES });
  expect(w.helpers.some((h) => h.name === 'Kim Example')).toBe(false);
  expect(w.done.helpers.map((h) => h.name)).toEqual(['Kim Example']);
  expect(w.done.helpers[0].ids).toEqual(['t3']);
  expect(w.done.borrowed.map((b) => b.id)).toEqual(['b3']);
});

test('one person with two open jobs is ONE row and the confirm carries both ids', () => {
  const w = spaceWaiting({ jobs: [job('h-a', 'Ana Example', 'x1', 'Cake', 'assigned'), job('h-a', 'Ana Example', 'x2', 'Ice', 'assigned')], borrowed: { rows: [], back: 0, total: 0 }, supplies: [] });
  expect(w.helpers).toHaveLength(1);
  expect(w.helpers[0].ids).toEqual(['x1', 'x2']);
  expect(w.helpers[0].sub).toBe('Cake, Ice');
  expect(w.open).toBe(1);
});

test('nothing is invented: no data is "nothing tracked", all done is "everything answered"', () => {
  const none = spaceWaiting({ jobs: [], borrowed: { rows: [], back: 0, total: 0 }, supplies: [] });
  expect(none).toMatchObject({ open: 0, tracked: 0 });
  const all = spaceWaiting({ jobs: [job('h', 'Kim Example', 't', 'Chairs', 'confirmed')], borrowed: { rows: [{ id: 'b', what: 'Urn', from: '', returned: true }], back: 1, total: 1 }, supplies: [{ name: 'plates', remaining: 0 }] });
  expect(all.open).toBe(0);
  expect(all.tracked).toBeGreaterThan(0);
});

test('one supply short reads as one, two read as "A and B"', () => {
  expect(spaceWaiting({ jobs: [], borrowed: { rows: [] }, supplies: [{ name: 'plates', remaining: 3 }] }).supplies).toMatchObject({ count: 1, sub: 'Plates' });
  expect(spaceWaiting({ jobs: [], borrowed: { rows: [] }, supplies: [{ name: 'plates', remaining: 3 }, { name: 'forks', remaining: 1 }] }).supplies.sub).toBe('Plates and forks');
});
