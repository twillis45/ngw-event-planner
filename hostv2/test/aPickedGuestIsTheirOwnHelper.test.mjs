// ─── A HELPER PICKED FROM THE GUEST LIST IS THAT GUEST, A NEW NAME IS A PLAIN HELPER (owner, 12/18/2026) ──────────────────────
// The add-a-helper form writes ONE shape, a timeline row with `owner` = the picked name, and helperResponsibility links it to the guest
// by name (guestId comes from the guest record, never from the row). A picked guest therefore carries their guestId and shows on their
// guest row; a typed new name has no guestId and is not a guest. A contract lock, not a red-proof: the picker's own red-proof is
// e2e/theHelperIsPickedFromTheList.spec.mjs.
import { describe, it, expect } from 'vitest';
import { deriveHelperResponsibilities, guestHelperRoles } from '../../src/lib/helperResponsibility.js';
import { bringerGroups, guestOptions } from '../src/BringerPicker.jsx';

const ev = (timeline) => ({ id: 'x', guests: [{ id: 'g1', name: 'Jordan Avery', rsvp: 'Yes' }, { id: 'g2', name: 'Declan Gone', rsvp: 'No' }], timeline });
const row = (owner) => ({ id: 'h1', task: 'Runs the welcome table', owner, done: false, week: 'Day of', leadDays: 0, category: 'event-day' });

describe('the helper the form writes', () => {
  it('a picked guest resolves to the guest record', () => {
    const e = ev([row('Jordan Avery')]);
    expect(deriveHelperResponsibilities(e).helpers[0].guestId).toBe('g1');
    expect(guestHelperRoles(e, 'g1')).toHaveLength(1);
  });
  it('a new name is a helper with no guest', () => {
    const e = ev([row('Aunt Rose')]);
    expect(deriveHelperResponsibilities(e).helpers[0].guestId).toBeNull();
    expect(e.guests).toHaveLength(2);
  });
});

describe('the drop down lists', () => {
  it('guests who have not declined, then people already helping, each once', () => {
    const g = bringerGroups(ev([]).guests, ['Jordan Avery', 'Neighbor Ned', 'neighbor ned']);
    expect(g.guests).toEqual(['Jordan Avery']);
    expect(g.extra).toEqual(['Neighbor Ned']);
  });
});

describe('a full name is matched exactly before the loose first-name rule', () => {
  const two = (owner) => ({ id: 'x', guests: [{ id: 'g1', name: 'Jordan Avery', rsvp: 'Yes' }, { id: 'g2', name: 'Jordan Blake', rsvp: 'Yes' }], timeline: [row(owner)] });
  it('Jordan Blake is g2, not the earlier Jordan', () => {
    const h = deriveHelperResponsibilities(two('Jordan Blake')).helpers[0];
    expect(h.guestId).toBe('g2'); expect(h.name).toBe('Jordan Blake');
  });
  it('is case and space tolerant', () => {
    expect(deriveHelperResponsibilities(two('  jordan   blake ')).helpers[0].guestId).toBe('g2');
  });
  it('a single Jordan still resolves, and a loose "Jordan" still behaves as before (first match)', () => {
    const one = { id: 'x', guests: [{ id: 'g1', name: 'Jordan Avery' }], timeline: [row('Jordan Avery')] };
    expect(deriveHelperResponsibilities(one).helpers[0].guestId).toBe('g1');
    expect(deriveHelperResponsibilities(two('Jordan')).helpers[0].guestId).toBe('g1');
  });
});

describe('two guests with the same name are two people (owner, 12/19/2026: "fix properly")', () => {
  const sams = (tl) => ({ id: 'x', guests: [{ id: 'g1', name: 'Sam Ortiz', rsvp: 'Yes' }, { id: 'g2', name: 'Sam Ortiz', rsvp: 'Yes' }, { id: 'g3', name: 'Priya Nair' }], timeline: tl });
  const grow = (guestId, owner = 'Sam Ortiz') => ({ ...row(owner), guestId });
  it('a row carrying the second Sam\u2019s id links the second Sam', () => {
    const e = sams([grow('g2')]);
    expect(deriveHelperResponsibilities(e).helpers[0].guestId).toBe('g2');
    expect(guestHelperRoles(e, 'g2')).toHaveLength(1);
    expect(guestHelperRoles(e, 'g1')).toHaveLength(0);
  });
  it('a guestId wins over a name that would match someone else', () => {
    expect(deriveHelperResponsibilities(sams([grow('g3', 'Sam Ortiz')])).helpers[0].guestId).toBe('g3');
  });
  it('a deleted guest falls back to the name path, without error (and, with two of that name, unlinks)', () => {
    const e = sams([grow('g-gone')]);
    expect(deriveHelperResponsibilities(e).helpers[0].guestId).toBeNull();
    const lone = { id: 'x', guests: [], timeline: [grow('g-gone', 'Aunt Rose')] };
    expect(deriveHelperResponsibilities(lone).helpers[0].guestId).toBeNull();
  });
  it('the picker lists both, told apart by the group if it differs, else by order', () => {
    expect(guestOptions(sams([]).guests).map((o) => o.label)).toEqual(['Sam Ortiz', 'Sam Ortiz (2)', 'Priya Nair']);
    const g = [{ id: 'a', name: 'Sam Ortiz', group: 'Family' }, { id: 'b', name: 'Sam Ortiz', group: 'Work' }];
    expect(guestOptions(g).map((o) => o.label)).toEqual(['Sam Ortiz · Family', 'Sam Ortiz · Work']);
    expect(guestOptions([{ id: 'a', name: 'Dee', rsvp: 'No' }, { id: 'b', name: 'Eve' }]).map((o) => o.id)).toEqual(['b']);
  });
});

describe('a missing guest id with same-named guests unlinks, it does not guess', () => {
  const sams = (tl) => ({ id: 'x', guests: [{ id: 'g1', name: 'Sam Ortiz' }, { id: 'g2', name: 'Sam Ortiz' }], timeline: tl });
  it('two same-named guests and a dangling id: a plain helper, no guest', () => {
    const h = deriveHelperResponsibilities(sams([{ ...row('Sam Ortiz'), guestId: 'gone' }])).helpers[0];
    expect(h.guestId).toBeNull(); expect(h.name).toBe('Sam Ortiz');
  });
  it('one such guest and a dangling id: the name still finds them', () => {
    const e = { id: 'x', guests: [{ id: 'g1', name: 'Sam Ortiz' }], timeline: [{ ...row('Sam Ortiz'), guestId: 'gone' }] };
    expect(deriveHelperResponsibilities(e).helpers[0].guestId).toBe('g1');
  });
});

describe('ids compare as text, as the server does', () => {
  it('a numeric guest id on the guest and a string id on the row still link', () => {
    const e = { id: 'x', guests: [{ id: 7, name: 'Sam Ortiz' }, { id: 8, name: 'Sam Ortiz' }], timeline: [{ ...row('Sam Ortiz'), guestId: '8' }] };
    expect(deriveHelperResponsibilities(e).helpers[0].guestId).toBe(8);
  });
});
