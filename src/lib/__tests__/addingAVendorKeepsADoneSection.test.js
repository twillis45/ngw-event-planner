// ─── ADDING A VENDOR KEEPS A FINISHED SECTION FINISHED (NYE-25 #360, P1-3) ───
//
// The walkthrough: a New Year's Eve at home, all three jobs set to "I'll do it"
// (3 of 3, green). One tap on Add for the first job and People you're hiring
// went grey ("0 hired, 1 not booked yet") and Your plan dropped 8 to 7 of 12.
// The row that tap made is `{ id, category, name: '' }`: a slot, with no name
// and no status. The host has not said WHO yet, so nobody is hired and nothing
// is unbooked. The plan ledger (phaseProgress) already skips a row with no
// name; the part's path (vendorsPathState) counted it as a hire needing a
// booking, so the same fact read "nothing open" on the board and "not done"
// on the page.
//
// This pins BOTH halves, because the rule must not become "adding a vendor can
// never reopen the section": a vendor the host has NAMED and not booked is
// real work and the section says so.
import { vendorsPathState, VENDORS_PART } from '../partPaths';
import { partPath } from '../partPath';
import { buildVendorPlan } from '../vendorPlan';
import { isVendorNamed } from '../workstreams';
import { deriveEventPhaseProgress } from '../phaseProgress';

const iso = (() => { const d = new Date(); d.setDate(d.getDate() + 14); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
const nye = (over = {}) => ({ id: 'nye', type: "New Year's Eve party", date: iso, guestMode: 'count', guestCount: 25, venue: 'My home', vendors: [], ...over });
const roles = buildVendorPlan(nye()).categories.map((c) => c.category);
const allDiy = Object.fromEntries(roles.map((r) => [r, true]));

// What partPathFor and pathStatus read: a section is Done when every step it shows is done.
const section = (ev) => {
  const s = vendorsPathState(ev);
  const path = partPath(VENDORS_PART, s, null);
  return { s, path, done: path.steps.length > 0 && path.steps.every((st) => st.state === 'done') };
};

describe('the premise: the fixture is the walkthrough', () => {
  test('a New Year\'s Eve at home has three jobs and all three set to do-it-yourself is finished', () => {
    expect(roles.length).toBe(3);
    const r = section(nye({ vendorDiy: allDiy }));
    expect(r.s.roleCover).toMatchObject({ roles: 3, diy: 3, covered: 3 });
    expect(r.done).toBe(true);
  });
});

describe('adding a vendor that has no name yet does not reopen a finished section', () => {
  const slot = { id: 'v-new', category: roles[0], name: '' };

  test('the empty slot leaves the section done', () => {
    expect(section(nye({ vendorDiy: allDiy, vendors: [slot] })).done).toBe(true);
  });

  test('the slot is not a hire: no count moves, no step asks to book it', () => {
    const r = section(nye({ vendorDiy: allDiy, vendors: [slot] }));
    expect(r.s.total).toBe(0);
    expect(r.s.unbooked).toEqual([]);
    expect(r.path.steps.map((st) => st.k)).toEqual(['who']);
  });

  test('a slot made of spaces is still a slot', () => {
    expect(section(nye({ vendorDiy: allDiy, vendors: [{ ...slot, name: '   ' }] })).done).toBe(true);
  });

  test('the board and the page agree: the plan ledger skips the slot too', () => {
    const withSlot = deriveEventPhaseProgress(nye({ vendorDiy: allDiy, vendors: [slot] }));
    const without = deriveEventPhaseProgress(nye({ vendorDiy: allDiy }));
    const pick = (p) => (p.items || []).find((i) => i.id === 'vendors');
    expect(pick(withSlot)).toEqual(pick(without));
  });
});

describe('a vendor that is genuinely unbooked still shows', () => {
  test('naming the slot makes the work real: the section opens on Book', () => {
    const r = section(nye({ vendorDiy: allDiy, vendors: [{ id: 'v-new', category: roles[0], name: 'Lyft staging crew' }] }));
    expect(r.done).toBe(false);
    expect(r.s.total).toBe(1);
    expect(r.s.unbooked.map((v) => v.name)).toEqual(['Lyft staging crew']);
    expect(r.path.steps.find((st) => st.k === 'booked').state).toBe('now');
    expect(r.path.action && r.path.action.label).toMatch(/Book Lyft staging crew/);
  });

  test('a named vendor the host is still weighing (Considering) is open, not done', () => {
    const r = section(nye({ vendorDiy: allDiy, vendors: [{ id: 'v2', category: roles[1], name: 'Late Night Bites', status: 'Considering' }] }));
    expect(r.done).toBe(false);
  });

  test('an empty slot beside a named unbooked vendor: only the named one is counted', () => {
    const r = section(nye({ vendorDiy: allDiy, vendors: [
      { id: 'v-slot', category: roles[0], name: '' },
      { id: 'v2', category: roles[1], name: 'Late Night Bites', status: 'Quoted' },
    ] }));
    expect(r.s.total).toBe(1);
    expect(r.done).toBe(false);
  });
});

describe('one predicate for "has a name"', () => {
  test('isVendorNamed', () => {
    expect(isVendorNamed({ name: 'Acme' })).toBe(true);
    expect(isVendorNamed({ name: '  ' })).toBe(false);
    expect(isVendorNamed({ name: '' })).toBe(false);
    expect(isVendorNamed({})).toBe(false);
    expect(isVendorNamed(null)).toBe(false);
  });
});
