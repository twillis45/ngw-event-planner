// Whose part is it (concepts C10 and C11, owner 12/8/2026): a part belongs to
// whoever owns its open steps; handing it off names them on every open step.
import { playbookChecklist } from '../playbooks';
import { partOwners, handOffPart, peopleOnPlan, initialsOf, handOffText } from '../partOwners';

const base = { id: 'c1', name: 'Todd’s Winter Cookout', type: 'Cookout', playbook: 'theCookout', date: '2026-12-12', guestEstimate: 12, guestCount: 12, guests: [] };
const ev = { ...base, timeline: (playbookChecklist(base) || []).map((r, i) => ({ id: r.id, task: r.task, owner: '', done: i < 2 })) };

test('the cookout’s steps land on their parts, all the host’s at first', () => {
  const o = partOwners(ev);
  expect(o.food.open).toBeGreaterThan(0);
  expect(o.food.owner).toBe('');
  expect(peopleOnPlan(ev)).toEqual([]);
});

test('handing Food to Jordan names Jordan on every open Food step, and only those', () => {
  const h = handOffPart(ev, 'food', 'Jordan');
  expect(h.count).toBe(partOwners(ev).food.open);
  const after = { ...ev, timeline: h.timeline };
  expect(partOwners(after).food.owner).toBe('Jordan');
  expect(partOwners(after).guests.owner).toBe('');
  expect(after.timeline.filter((r) => r.done).every((r) => r.owner === '')).toBe(true);
  expect(peopleOnPlan(after)).toEqual(['Jordan']);
});

test('giving it back clears the names; a part with no open steps has nothing to hand', () => {
  const j = { ...ev, timeline: handOffPart(ev, 'food', 'Jordan').timeline };
  const back = handOffPart(j, 'food', '');
  expect(partOwners({ ...j, timeline: back.timeline }).food.owner).toBe('');
  expect(handOffPart(ev, 'nothing-here', 'Rae')).toBeNull();
});

test('two people on one part is shared, with no single name', () => {
  const j = handOffPart(ev, 'food', 'Jordan').timeline;
  const firstJordan = j.findIndex((r) => r.owner === 'Jordan');
  const mixed = j.map((r, i) => (i === firstJordan ? { ...r, owner: 'Rae' } : r));
  const o = partOwners({ ...ev, timeline: mixed }).food;
  expect(o.open > 1).toBe(true);
  expect(o.shared).toBe(true);
  expect(o.owner).toBeNull();
});

test('initials and the text she sends herself', () => {
  expect(initialsOf('Jordan Ellis')).toBe('JE');
  expect(initialsOf('Rae')).toBe('RA');
  expect(handOffText({ name: 'Cookout' }, 'Food', 'Jordan', 3)).toBe('Jordan — Food for Cookout is yours now: 3 steps, each with what to do. Open the plan to see them.');
});
