// The helping mark's words and its one source: guestHelperRolesMap is what guestHelperRoles reads, so "is this guest helping" has one answer.
import { describe, it, expect } from 'vitest';
import { guestHelperRoles, guestHelperRolesMap } from '@app/lib/helperResponsibility';
import { playbookCapacity } from '@app/lib/playbooks';
import { helpingLine, helpingAria, helpingGuests } from '@app/lib/guestHelping';

const ev = {
  type: 'Cookout', guests: [{ id: 'a', name: 'Dana Ortiz' }, { id: 'b', name: 'Jordan Hale' }],
  timeline: [{ id: 't1', task: 'Set up the tables', owner: 'Dana Ortiz' }, { id: 't2', task: 'Cleanup crew', owner: 'Sam Whitfield' }],
};
describe('helping words', () => {
  it('the map and guestHelperRoles agree for every guest, and an unmatched helper has no entry', () => {
    const map = guestHelperRolesMap(ev);
    for (const g of ev.guests) expect(guestHelperRoles(ev, g.id)).toEqual(map.get(g.id) || []);
    expect([...map.keys()]).toEqual(['a']);
  });
  it('words a job, a dish and a mix', () => {
    expect(helpingLine([{ itemType: 'task', label: 'Set up the tables' }])).toBe('Helping · Set up the tables');
    expect(helpingLine([{ itemType: 'food', label: 'Potato salad' }])).toBe('Bringing · Potato salad');
    expect(helpingLine([{ itemType: 'food', label: 'Potato salad' }, { itemType: 'task', label: 'Ice' }])).toBe('Helping · Potato salad, Ice');
    expect(helpingAria([{ itemType: 'food', label: 'Potato salad' }])).toBe('bringing Potato salad');
    expect(helpingAria([{ itemType: 'task', label: 'Ice' }])).toBe('helping with Ice');
    expect(helpingLine([])).toBe(''); expect(helpingAria(null)).toBe('');
  });
  it('keeps only the guests with a job', () => {
    expect(helpingGuests(ev.guests, guestHelperRolesMap(ev)).map((g) => g.id)).toEqual(['a']);
  });
  it('a supply someone brings (the What to bring "helper brings?" field) reads Bringing, a real folding-chairs guest', () => {
    const base = { type: 'Cookout', guests: [{ id: 'a', name: 'Dana Ortiz' }], guestEstimate: 30, guestMode: 'count' };
    const it = (playbookCapacity(base).items || []).find((x) => x && !x.skipped);
    expect(it, 'the Cookout playbook has a What to bring item').toBeTruthy();
    const e = { ...base, capacityHelpers: { [it.key]: 'Dana Ortiz' } };
    const roles = guestHelperRoles(e, 'a');
    expect(roles.map((r) => r.itemType)).toEqual(['supply']);
    expect(helpingLine(roles)).toBe('Bringing · ' + (it.short || it.item));
    expect(helpingAria(roles)).toMatch(/^bringing /);
  });
});
