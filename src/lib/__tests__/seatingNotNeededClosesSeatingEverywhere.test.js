// ─── SEATING NOT NEEDED CLOSES SEATING EVERYWHERE (owner live check D6,
// approved renders 12/5/2026) ─────────────────────────────────────────────────
// "Seating not needed" on Who sits where marks seating done. One reader of the
// flag (lib/seatingPlan seatingNotNeeded) is read by the page's path
// (seatingPathState), the board's seating raise (surfaceRegistry) and Space's
// "Tables" link (spacePathState), so seating can't stay open on the board, the
// sidebar or Space while the page says "Not needed".
// A sweep: every playbook, a roster of confirmed guests nobody has seated.
// Made-up plans and people only.
import { ALL_PLAYBOOKS } from '../playbooks';
import { SURFACES } from '../surfaceRegistry';
import { partPath } from '../partPath';
import { SEATING_PART, seatingPathState, SPACE_PART, spacePathState } from '../partPathsB';
import { buildSeatingPlan, seatingNotNeeded } from '../seatingPlan';
import { localISO } from '../dates';

const inDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return localISO(d); };
const seatingRaise = (ev) => SURFACES.find((s) => s.id === 'seating').raise(ev);
const guests = ['Ada Park', 'Ben Lane', 'Cal Ruiz', 'Dee Moss', 'Eli Shaw', 'Fay Hart'].map((name, i) => ({ id: 'g' + i, name, rsvp: 'Yes', email: 'g' + i + '@example.com' }));
const planFor = (type, extra = {}) => ({ id: 'E2E_TEST_d6_' + type, type, name: 'Made-up ' + type, date: inDays(30), guestMode: 'list', guestCount: 6, guests, budget: [], timeline: [], vendors: [], ...extra });
const pathOf = (ev) => partPath(SEATING_PART, seatingPathState(ev, buildSeatingPlan(ev)));
const allDone = (p) => p.steps.length > 0 && p.steps.every((st) => st.state === 'done');

describe('one reader of "Seating not needed"', () => {
  test('reads only the saved flag', () => {
    expect(seatingNotNeeded(null)).toBe(false);
    expect(seatingNotNeeded({})).toBe(false);
    expect(seatingNotNeeded({ seatingNotNeeded: null })).toBe(false);
    expect(seatingNotNeeded({ seatingNotNeeded: true })).toBe(true);
  });

  const types = ALL_PLAYBOOKS.map((pb) => pb.type);
  test('the sweep covers every playbook', () => { expect(types.length).toBeGreaterThanOrEqual(40); });

  test.each(types)('%s: the page path and the board agree, both ways', (type) => {
    const open = planFor(type);
    // Before: the board raises seating and the page has a step to do.
    expect(seatingRaise(open)).toHaveLength(1);
    expect(allDone(pathOf(open))).toBe(false);
    // After: nothing raised, every step done, no button left.
    const off = planFor(type, { seatingNotNeeded: true });
    expect(seatingRaise(off)).toEqual([]);
    const p = pathOf(off);
    expect(allDone(p)).toBe(true);
    expect(p.action).toBeNull();
    expect(Object.fromEntries(p.steps.map((st) => [st.k, st.val]))).toMatchObject({ tables: 'Not needed', seated: 'Sit where they like' });
    // Space's "Tables" step links to Who sits where; it goes with the tables.
    const space = (ev) => spacePathState(ev, { capacity: null, helpers: [], seating: buildSeatingPlan(ev), guests: 6 });
    expect(space(open).tables).not.toBeNull();
    expect(space(off).tables).toBeNull();
    expect(partPath(SPACE_PART, space(off)).steps.map((st) => st.k)).not.toContain('tables');
  });
});
