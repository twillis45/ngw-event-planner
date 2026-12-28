// A ticked shop step with unbought lines reads open (withDerivedDone) and a write puts the host's stored tick back (restoreTicks).
// restoreTicks must restore ONLY `done`: it used to spread the stored row under the edited one, which put back a guestId that
// withOwner had dropped, so a step handed from Jordan to Priya still resolved to Jordan (link and email to the wrong person).
// (merged-tree review R3, 12/25/2026). Real functions throughout.
import { describe, it, expect } from 'vitest';
import { playbookChecklist } from '@app/lib/playbooks';
import { withDerivedDone } from '@app/lib/taskEngine';
import { restoreTicks, shopTickContradicted } from '@app/lib/shopTaskItems';
import { withOwner, handOffPart } from '@app/lib/partOwners';
import { deriveHelperResponsibilities } from '@app/lib/helperResponsibility';

const NOW = new Date('2026-12-25T12:00:00');
const guests = [{ id: 'g-jordan', name: 'Jordan Avery', rsvp: 'Yes' }, { id: 'g-priya', name: 'Priya Nair', rsvp: 'Yes' }];
const brunch = () => {
  const ev = { id: 'e1', type: 'Brunch', date: '2026-12-30', guestMode: 'count', guestCount: 10, guestEstimate: 10, vendors: [], guests, budget: [], foodGot: {} };
  const tl = playbookChecklist(ev, NOW).map((r) => ({ ...r, done: false }));
  const i = tl.findIndex((r) => /Shop the groceries/.test(r.task));
  return { ...ev, timeline: tl.map((r, k) => (k === i ? { ...r, done: true, owner: 'Jordan Avery', guestId: 'g-jordan' } : r)), i };
};
const helperOf = (ev, id) => deriveHelperResponsibilities(ev).helpers.find((h) => h.name && ev.timeline.some((t) => t.id === id && t.owner === h.name));

describe('reassigning a ticked shop step that reads open', () => {
  it('the premise: the step is ticked, its lines are unbought, the shell read marks it', () => {
    const { i, ...ev } = brunch();
    expect(shopTickContradicted(ev, ev.timeline[i])).toBe(true);
    expect(withDerivedDone(ev).timeline[i]._tickKept).toBeTruthy();
  });
  it('Jordan to Priya through withOwner: the saved row is Priya\'s, with no guestId and the stored tick', () => {
    const { i, ...ev } = brunch();
    const read = withDerivedDone(ev);
    const edited = read.timeline.map((t, k) => (k === i ? withOwner(t, 'Priya Nair') : t));
    const saved = restoreTicks(edited)[i];
    expect(saved.owner).toBe('Priya Nair');
    expect('guestId' in saved).toBe(false);
    expect(saved.done).toBe(true);
    expect('_tickKept' in saved).toBe(false);
    expect(helperOf({ ...ev, timeline: restoreTicks(edited) }, ev.timeline[i].id).guestId).toBe('g-priya');
  });
  it('Jordan to Priya through handOffPart: the same', () => {
    const { i, ...ev } = brunch();
    const read = withDerivedDone(ev);
    const h = handOffPart(read, 'food', 'Priya Nair');
    expect(h).toBeTruthy();
    const saved = restoreTicks(h.timeline)[i];
    expect(saved.owner).toBe('Priya Nair');
    expect('guestId' in saved).toBe(false);
    expect(saved.done).toBe(true);
  });
});

describe('restoreTicks restores nothing but done', () => {
  it('every other field of the stored row stays as the EDIT left it: changed, added and removed', () => {
    const stored = { id: 't', task: 'Shop the groceries', done: true, owner: 'A', guestId: 'g1', note: 'old', week: 'W', extra: 1 };
    const edited = { id: 't', task: 'Shop the groceries', done: false, owner: 'B', note: 'new', added: 'yes', _tickKept: stored };   // guestId and extra removed
    const [out] = restoreTicks([edited]);
    expect(out).toEqual({ id: 't', task: 'Shop the groceries', done: true, owner: 'B', note: 'new', added: 'yes' });
  });
  it('a row with no _tickKept is returned as it is, and the same array when none carry one', () => {
    const tl = [{ id: 'a', done: false, owner: 'x' }];
    expect(restoreTicks(tl)).toBe(tl);
  });
});
