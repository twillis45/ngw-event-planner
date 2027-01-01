// A SKIPPED SUPPLY OR RENTAL LEAVES EVERY READER (owner approved 12/31/2026: Skip with Undo, e.g. folding chairs).
// Swept over every playbook that rents or buys supplies, one line at a time (SOP 11, "Cutting rework"), and a host-added one.
import { ALL_PLAYBOOKS, playbookCapacity } from '../playbooks';
import { bringRows } from '../bringRows';
import { namedRows } from '../whoBrings';
import { borrowedList } from '../borrowedList';
import { rentalsSpent } from '../shoppingSpent';
import { deriveHelperResponsibilities } from '../helperResponsibility';
import { allInTotal } from '../planCosts';
import { gearGroups } from '../gear';
import { deriveEventPhaseProgress } from '../phaseProgress';

const base = (type) => ({ id: 'e1', type, date: '2027-06-12', guestMode: 'count', guestEstimate: 24, guestCountSource: 'host', guests: [], vendors: [], timeline: [], budget: [],
  capacityAdd: [{ id: 'mine', name: 'Tiki torches', qty: 4, cost: 30 }] });
const types = ALL_PLAYBOOKS.filter((p) => (p.rentalsGap || []).length).map((p) => p.eventType || p.type);

test('there are playbooks to sweep', () => { expect(types.length).toBeGreaterThan(10); });

test.each(types)('%s: every line, skipped, leaves every total and list and keeps its way back', (type) => {
  const ev = base(type);
  const all = playbookCapacity(ev);
  expect(all).not.toBeNull();
  for (const it of all.items) {
    const k = it.key;
    const on = { ...ev, capacityHelpers: { [k]: 'Aunt Rose' }, capacityChecked: { [k]: true }, capacityLocked: { [k]: 50 } };
    const off = { ...on, capacitySkip: { [k]: true } };
    const cap = playbookCapacity(off);
    // the line stays in the list, marked (the way back)
    expect(cap.items.find((i) => i.key === k).skipped).toBe(true);
    // its committed $50 leaves the total; a line with no price was never in it
    expect(cap.costHigh).toBe(playbookCapacity(on).costHigh - (it.costLow != null ? 50 : 0));
    expect(allInTotal(null, cap).gearHigh).toBe(0); // no food plan, no gear counted
    expect(bringRows(off, cap).map((r) => r.key)).not.toContain(k);
    expect(namedRows(off, null, cap).map((r) => r.id)).not.toContain(k);
    expect(borrowedList(off).rows.map((r) => r.helperKey)).not.toContain(k);
    expect(deriveHelperResponsibilities(off).responsibilities.map((r) => r.itemId)).not.toContain(k);
    expect(rentalsSpent(off, cap).total).toBe(0);
    const g = gearGroups(off, cap);
    expect([...g.toGet, ...g.brought, ...g.covered].map((r) => r.key)).not.toContain(k);
    expect(g.skipped).toEqual([{ key: k, label: it.short || it.item, added: !!it.added }]);
  }
});

test.each(types)('%s: a skipped rental already ticked asks for no return after the day', (type) => {
  const ev = { ...base(type), date: '2026-01-10' };
  const rented = playbookCapacity(ev).items.filter((i) => i.kind === 'rent');
  const ticked = Object.fromEntries(rented.map((i) => [i.key, true]));
  const after = (e) => deriveEventPhaseProgress(e, new Date('2026-01-12T12:00:00'));
  const asks = (e) => after(e).items.some((i) => i.id === 'rentals');
  if (!rented.length) return;
  expect(asks({ ...ev, capacityChecked: ticked })).toBe(true);
  expect(asks({ ...ev, capacityChecked: ticked, capacitySkip: ticked })).toBe(false);
});
