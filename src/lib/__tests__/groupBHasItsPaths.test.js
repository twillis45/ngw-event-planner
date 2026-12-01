// ─── WAVE 2 GROUP B: DATE & TIME, SPACE, SEATS & HELPERS, WHO SITS WHERE ────
// (Wave 2 spec, frozen 11/30/2026, §4; owner approved the renders 12/1/2026.)
// The same page shape as the shipped parts: each step's state and value, the
// one button for the lit step, and the engine's step by route only. A step is
// done only from a saved host fact: our proposed start time is not hers.
// Made-up plans and people only; dates from lib/dates localISO.
import { partPath } from '../partPath';
import { engineStepFor } from '../partPaths';
import { DATE_PART, datePathState, SPACE_PART, spacePathState, SEATING_PART, seatingPathState } from '../partPathsB';
import { bringRowFor } from '../bringRows';
import { buildSeatingPlan } from '../seatingPlan';
import { localISO } from '../dates';

const states = (p) => Object.fromEntries(p.steps.map((s) => [s.k, s.state]));
const vals = (p) => Object.fromEntries(p.steps.map((s) => [s.k, s.val]));
const inDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return localISO(d); };
const BASE = { id: 'E2E_TEST_groupB', type: 'Birthday Party', name: 'Rosa turns 40', guestCount: 8, guestMode: 'count' };

describe('date & time', () => {
  test('asks the day, then the time, one at a time', () => {
    expect(datePathState(BASE).qs).toEqual(['day']);
    expect(datePathState({ ...BASE, date: inDays(20) }).qs).toEqual(['time']);
    expect(datePathState({ ...BASE, date: inDays(20), startTime: '18:00' }).qs).toEqual([]);
  });
  test('our proposed time is not done until she says so', () => {
    const ours = { ...BASE, date: inDays(20), startTime: '18:00', startTimeSource: 'derived' };
    const p = partPath(DATE_PART, datePathState(ours));
    expect(states(p)).toEqual({ day: 'done', time: 'now' });
    expect(vals(p).time).toBe('6:00 PM · our pick');
    expect(p.action.label).toBe('Yes, 6:00 PM is right');
    const hers = partPath(DATE_PART, datePathState({ ...ours, startTimeSource: 'host' }));
    expect(states(hers).time).toBe('done');
    expect(vals(hers).time).toBe('6:00 PM');
  });
  test('a proposal is the button: "Use {time}"', () => {
    const p = partPath(DATE_PART, datePathState({ ...BASE, date: inDays(20) }, { proposal: { hhmm: '19:00', label: '7:00 PM', why: 'x' } }));
    expect(p.action).toMatchObject({ step: 'time', kind: 'use-time', label: 'Use 7:00 PM' });
  });
  test('the poll leads with the range most guests ticked, never one nobody did', () => {
    const ev = { ...BASE, type: 'Group Trip', dateOptions: [{ id: 'a', start: inDays(40), end: inDays(42) }, { id: 'b', start: inDays(50), end: inDays(52) }],
      guests: [{ id: 'g1', name: 'Ada Park', datePicks: ['b'] }, { id: 'g2', name: 'Ben Lane', datePicks: ['a', 'b'] }] };
    const p = partPath(DATE_PART, datePathState(ev));
    expect(p.current).toBe('poll');
    expect(vals(p).poll).toBe('2 of 2 answered');
    expect(p.action).toMatchObject({ label: 'Use these dates', id: 'b' });
    const none = partPath(DATE_PART, datePathState({ ...ev, guests: [] }));
    expect(none.action).toBeNull();
  });
});

describe('space, seats & helpers', () => {
  const CAP = { items: [{ key: 'chairs', short: 'chairs', verb: 'Rent', qty: 8, costLow: 16, costHigh: 32 }, { key: 'urn', short: 'coffee urn', qty: 1 }] };
  test('what to bring has one formula with the sheet (the true need after an override)', () => {
    expect(bringRowFor({ capacityHave: { chairs: 3 }, capacityQty: { chairs: 5 } }, CAP.items[0])).toMatchObject({ need: 8, have: 3, remaining: 5 });
    expect(bringRowFor({}, CAP.items[1])).toMatchObject({ need: 1, have: 0, remaining: 1 });
  });
  test('leads with what to bring; the place and tables are links to their owners', () => {
    const s = spacePathState(BASE, { capacity: CAP, helpers: [], seating: { tableCount: 2 }, guests: 8 });
    const p = partPath(SPACE_PART, s);
    expect(p.current).toBe('bring');
    expect(vals(p).bring).toBe('2 still needed');
    expect(p.action.label).toBe('Get the chairs');
    expect(vals(p).tables).toBe('2 tables · our estimate');
    expect(states(p).tables).not.toBe('done');
    expect(states(partPath(SPACE_PART, spacePathState({ ...BASE, tables: 2 }, { capacity: CAP, seating: { tableCount: 2 }, guests: 8 }))).tables).toBe('done');
  });
  test('a buffet has no tables step', () => {
    const p = partPath(SPACE_PART, spacePathState(BASE, { capacity: CAP, seating: { tableCount: 2 }, guests: 8, style: 'buffet' }));
    expect(p.steps.map((x) => x.k)).not.toContain('tables');
  });
  test('borrowed and helpers count only what was recorded', () => {
    const ev = { ...BASE, borrowed: [{ id: 'b1', what: 'Coffee urn', from: 'Aunt Rose' }, { id: 'b2', what: 'Card table', from: 'Cal', returned: true }] };
    const helpers = [{ helperName: 'Aunt Rose', label: 'Chairs', status: 'assigned', itemId: 't1' }, { helperName: 'Ben', label: 'Welcome', status: 'confirmed', itemId: 't2' }];
    const p = partPath(SPACE_PART, spacePathState(ev, { capacity: { items: [] }, helpers }));
    expect(vals(p).borrowed).toBe('1 of 2 back');
    expect(vals(p).helpers).toBe('1 of 2');
    expect(p.current).toBe('borrowed');
  });
});

describe('who sits where', () => {
  const yes = (id, name, extra) => ({ id, name, rsvp: 'Yes', ...extra });
  const EV = { ...BASE, guests: [yes('g1', 'Ada Park', { group: 'Work', needs: 'wheelchair' }), yes('g2', 'Ben Lane', { group: 'Work', meal: 'Vegetarian' }), yes('g3', 'Cal Ruiz')] };
  test('nobody seated: the spread is the button while someone waiting has a group', () => {
    const p = partPath(SEATING_PART, seatingPathState(EV, buildSeatingPlan(EV)));
    expect(p.current).toBe('seated');
    expect(vals(p).seated).toBe('0 of 3');
    expect(vals(p).needs).toBe('0 of 2 placed');
    expect(p.action.label).toBe('Spread everyone across tables');
  });
  test('once someone sits, "Seat N more"', () => {
    const ev = { ...EV, guests: EV.guests.map((g, i) => (i === 0 ? { ...g, table: 1 } : g)) };
    const p = partPath(SEATING_PART, seatingPathState(ev, buildSeatingPlan(ev)));
    expect(p.action.label).toBe('Seat 2 more');
    expect(states(p).tables).toBe('done');
  });
  test('no one has said yes: the tables are the one thing to do', () => {
    const p = partPath(SEATING_PART, seatingPathState(BASE, buildSeatingPlan(BASE)));
    expect(p.current).toBe('tables');
    expect(p.action.label).toBe('Set the tables');
  });
});

describe('the engine lights a group B step by route only', () => {
  const act = (route, title) => ({ id: 'x', title: title || 'Anything at all', route });
  test.each([
    ['date', { focusField: 'event-date' }, 'day'],
    ['date', { focusField: 'event-start' }, 'time'],
    ['date', { focusField: 'date-options' }, 'poll'],
    ['space', { focusField: 'space-borrowed' }, 'borrowed'],
    ['space', { focusField: 'parking-notes' }, 'place'],
    ['space', { focusField: 'caprow-chairs' }, 'bring'],
    ['space', { focusField: 'rain-plan' }, 'place'],
    ['seating', { tab: 'Seating' }, 'seated'],
  ])('%s %j → %s', (part, route, step) => {
    expect(engineStepFor(part, act(route), BASE)).toBe(step);
  });
  test('a route for another part lights nothing here', () => {
    expect(engineStepFor('seating', act({ focusField: 'event-date' }), BASE)).toBeNull();
    expect(engineStepFor('date', act({ tab: 'Seating' }), BASE)).toBeNull();
  });
});
