// SEATS BEFORE ANYONE SAYS YES (tracker #85; owner ruling 12/28/2026): the host
// may seat and finish while replies are open. A guest who said no is never
// seated and their seat shows open. `confirmed` still means yes replies.
const { buildSeatingPlan, seatingClaim, spreadKeepingHouseholds } = require('../seatingPlan');
const { SEATING_PART, seatingPathState } = require('../partPathsB');
const { partPath } = require('../partPath');

const g = (id, rsvp, extra = {}) => ({ id, name: 'Guest ' + id, rsvp, table: null, ...extra });
const ev = (guests, extra = {}) => ({ id: 's', type: 'Reunion', tables: 2, guests, ...extra });
const state = (e) => seatingPathState(e, buildSeatingPlan(e));
const step = (e, k) => partPath(SEATING_PART, state(e)).steps.find((x) => x.k === k);

test('a guest who has not answered can be seated, and takes a chair at the table', () => {
  const p = buildSeatingPlan(ev([g('a', '', { table: 1 }), g('b', 'Maybe'), g('c', 'Pending', { table: 1 })]));
  expect(p.tables[0].guests.map((x) => x.id)).toEqual(['a', 'c']);
  expect(p.tables[0].count).toBe(2);
  expect(p.toSeat.map((x) => x.id)).toEqual(['b']);
  expect(p.seatable.map((x) => x.id)).toEqual(['a', 'b', 'c']);
});

test('confirmed counts still mean yes replies only; the others are counted apart', () => {
  const p = buildSeatingPlan(ev([g('a', 'Yes', { table: 1 }), g('b', 'Yes'), g('c', '', { table: 2, plusOne: 'Kai' }), g('d', '')]));
  expect(p.confirmed.map((x) => x.id)).toEqual(['a', 'b']);
  expect(p.unassigned.map((x) => x.id)).toEqual(['b']);
  expect([p.totals.confirmed, p.totals.seated, p.totals.unassigned]).toEqual([2, 1, 1]);
  expect(p.awaitingChairs).toEqual({ total: 3, seated: 2 });
});

test('a guest who said no is never seated and their seat shows open', () => {
  const p = buildSeatingPlan(ev([g('a', 'No', { table: 1 }), g('b', 'Declined'), g('c', 'Yes', { table: 1 })], { seatsPerTable: 8 }));
  expect(p.tables[0].guests.map((x) => x.id)).toEqual(['c']);
  expect([p.tables[0].count, p.tables[0].open]).toEqual([1, 7]);
  expect(p.toSeat).toEqual([]);
  expect(p.seatable.map((x) => x.id)).toEqual(['c']);
});

test('the part finishes when every guest who has not said no has a table, with no yes at all', () => {
  const open = ev([g('a', '', { table: 1 }), g('b', ''), g('c', 'No')]);
  expect([step(open, 'seated').val, step(open, 'seated').state]).toEqual(['1 of 2', 'now']);
  const done = ev([g('a', '', { table: 1 }), g('b', '', { table: 2 }), g('c', 'No')]);
  expect(partPath(SEATING_PART, state(done)).steps.map((x) => x.k)).toContain('seated');
  expect(SEATING_PART.steps.find((x) => x.k === 'seated').done(state(done))).toBe(true);
  expect(SEATING_PART.steps.find((x) => x.k === 'tables').done(state(ev([g('a', '', { table: 1 })], { tables: undefined })))).toBe(true);
  expect(state(done).awaiting).toBe(2);
});

test('a later yes keeps its table; a later no opens the seat; a new guest reopens the part', () => {
  const before = [g('a', '', { table: 1 }), g('b', 'Yes', { table: 2 })];
  const seated = (guests) => SEATING_PART.steps.find((x) => x.k === 'seated').done(state(ev(guests)));
  expect(seated(before)).toBe(true);
  expect(buildSeatingPlan(ev([{ ...before[0], rsvp: 'Yes' }, before[1]])).tables[0].guests.map((x) => x.id)).toEqual(['a']);
  const declined = [{ ...before[0], rsvp: 'No' }, before[1]];
  expect(buildSeatingPlan(ev(declined)).tables[0].count).toBe(0);
  expect(seated(declined)).toBe(true);
  expect(seated([...before, g('n', '')])).toBe(false);
});

test('"everyone is seated" is never claimed while a reply is open', () => {
  const all = [g('a', 'Yes', { table: 1 }), g('b', '', { table: 2 })];
  const e = ev(all, { guestEstimate: 1, guestCountSource: 'host' });
  expect(seatingClaim(e).everyoneSeated).toBe(false);
  expect(seatingClaim(ev([all[0], g('b', '')], { guestEstimate: 1 })).everyoneSeated).toBe(false);
});

test('the spread still places yes replies only, and counts the chairs already taken', () => {
  const r = spreadKeepingHouseholds([g('a', '', { table: 1 }), g('b', 'Maybe'), g('d', 'Yes')], 2);
  expect(r.placed).toBe(1);
  expect(r.guests.find((x) => x.id === 'b').table).toBeNull();
  expect(r.guests.find((x) => x.id === 'd').table).toBe(2);
});

test('no guest list: unchanged', () => {
  const e = { id: 's', type: 'Reunion', guestEstimate: 20, guests: [] };
  const s = state(e);
  expect([s.toSeat, s.placed]).toEqual([0, 0]);
  expect(partPath(SEATING_PART, s).steps.map((x) => x.k)).not.toContain('seated');
});
