// What The Day ticks, invite sends and noted diets and allergies rest on (38 S5): each write stores its basis beside the
// value (lib/statusBasis), Undo and untick take it back, and two devices' entries both survive the merge.
import { basisFor, STATUS_BASIS_FIELD } from '../statusBasis';
import { rosDoneEdit, cuesDoneEdit } from '../dayOfEdits';
import { invitesReachedEdit, inviteSentFields, linkSharedFields, markedSentFields } from '../inviteSend';
import { notedDietsPatch, notedAllergiesPatch, notedRepliesPatch } from '../dietRows';
import { mergePlan } from '../mergePlan';

const AT = '2026-12-28T12:00:00.000Z';
const keys = (ev) => Object.keys(ev[STATUS_BASIS_FIELD] || {}).sort();
const apply = (ev, patch) => ({ ...ev, ...patch });
const G = [{ id: 'g1', name: 'A' }, { id: 'g2', name: 'B' }];

describe('The Day ticks', () => {
  test('a tick is her word, and several ticks in one patch all keep theirs', () => {
    const ev = apply({ rosDone: { a: true } }, rosDoneEdit({ rosDone: { a: true } }, ['b', 'c']));
    expect(ev.rosDone).toEqual({ a: true, b: true, c: true });
    expect(keys(ev)).toEqual(['rosDone:b', 'rosDone:c']);
    expect(basisFor('rosDone:b', ev)).toBe('host_claim');
    expect(ev.statusBasis['rosDone:c'].basis).toBe('host_claim');
    expect(cuesDoneEdit({}, ['b']).patch.statusBasis['rosDone:b'].basis).toBe('host_claim');
  });
  test('an untick leaves no basis behind for that row, and keeps every other', () => {
    let ev = { statusBasis: { 'risk:r1': { basis: 'host_claim', at: AT } } };
    ev = apply(ev, rosDoneEdit(ev, ['a', 'b']));
    ev = apply(ev, rosDoneEdit(ev, ['a'], false));
    expect(ev.rosDone).toEqual({ a: false, b: true });
    expect(keys(ev)).toEqual(['risk:r1', 'rosDone:b']);
    expect(basisFor('rosDone:a', ev)).toBe(null);
  });
});

describe('invite sends', () => {
  test('delivered is inferred; a shared link or her mark is her word', () => {
    const sent = invitesReachedEdit({ guests: G }, [G[0]], 'email', AT, { at: AT }).patch;
    expect(sent.statusBasis).toEqual({ 'invite:event': { basis: 'inferred', at: AT } });
    for (const p of [linkSharedFields({}, AT), markedSentFields({}, AT), inviteSentFields({}, 'other', { at: AT }, AT), inviteSentFields({}, 'sms', { at: AT }, AT)]) {
      expect(p.statusBasis).toEqual({ 'invite:event': { basis: 'host_claim', at: AT } });
    }
  });
  test('only the first send records one', () => {
    const out = { guests: G, invitesSentAt: 'earlier', invitesSentVia: 'link' };
    expect(invitesReachedEdit(out, [G[0]], 'email', AT, {}).patch.statusBasis).toBeUndefined();
    expect(inviteSentFields(out, 'other', {}, AT).statusBasis).toBeUndefined();
    expect(linkSharedFields(out, AT).statusBasis).toBeUndefined();
    expect(markedSentFields(out, AT).statusBasis).toBeUndefined();
    expect(inviteSentFields({}, 'copy', {}, AT)).toEqual({});
  });
  test('Undo takes the basis back with the send, and keeps what was written since', () => {
    const before = { guests: G };
    const ed = invitesReachedEdit(before, [G[0]], 'text', AT, { at: AT });
    let ev = apply(before, ed.patch);
    ev = apply(ev, rosDoneEdit(ev, ['a']));
    ev = apply(ev, ed.undo(ev));
    expect(ev.invitesSentAt).toBe(null);
    expect(keys(ev)).toEqual(['rosDone:a']);
    expect(basisFor('invite', ev)).toBe(null);
  });
  test('Undo puts back an earlier entry', () => {
    const old = { basis: 'host_claim', at: 'then' };
    const before = { guests: G, statusBasis: { 'invite:event': old } };
    const ed = invitesReachedEdit(before, [G[0]], 'text', AT, {});
    const ev = apply(before, ed.patch);
    expect(apply(ev, ed.undo(ev)).statusBasis['invite:event']).toEqual(old);
  });
  test('Undo of a later send leaves the first send\'s basis', () => {
    let ev = apply({ guests: G }, markedSentFields({ guests: G }, 'first'));
    const ed = invitesReachedEdit(ev, [G[1]], 'text', AT, {});
    ev = apply(ev, ed.patch);
    ev = apply(ev, ed.undo(ev));
    expect(ev.statusBasis['invite:event']).toEqual({ basis: 'host_claim', at: 'first' });
  });
});

describe('noted diets and allergies', () => {
  test('each is her word, and noting one never notes the other', () => {
    const d = notedDietsPatch({});
    expect(keys(d)).toEqual(['dietaryNoted:event']);
    expect(d.statusBasis['dietaryNoted:event'].basis).toBe('host_claim');
    const a = notedAllergiesPatch({});
    expect(keys(a)).toEqual(['allergiesNoted:event']);
    expect(a.statusBasis['allergiesNoted:event'].basis).toBe('host_claim');
    expect(a.allergiesAskAgain).toBe(false);
    expect(notedRepliesPatch({}).statusBasis).toBeUndefined();
    const both = apply(d, notedAllergiesPatch(d));
    expect(keys(both)).toEqual(['allergiesNoted:event', 'dietaryNoted:event']);
  });
});

describe('two devices', () => {
  test('each device\'s entries both survive the merge', () => {
    const base = { id: 'p', guests: G };
    const mine = apply(base, rosDoneEdit(base, ['a']));
    const theirs = apply(base, notedAllergiesPatch(base));
    const { plan, collisions } = mergePlan(base, mine, theirs);
    expect(keys(plan)).toEqual(['allergiesNoted:event', 'rosDone:a']);
    expect(collisions).toEqual([]);
  });
  test('both ticking the same cue is no collision: only when each said it differs', () => {
    const base = { id: 'p' };
    const at = (ev, t) => ({ ...ev, statusBasis: { 'rosDone:a': { basis: 'host_claim', at: t } } });
    const mine = at(apply(base, rosDoneEdit(base, ['a'])), 'one');
    const theirs = at(apply(base, rosDoneEdit(base, ['a'])), 'two');
    const merged = mergePlan(base, mine, theirs);
    expect(merged.collisions).toEqual([]);
    expect(merged.plan.rosDone).toEqual({ a: true });
    expect(merged.plan.statusBasis['rosDone:a']).toEqual({ basis: 'host_claim', at: 'one' });
  });
  test('a value both devices really changed is still said, beside the quiet basis', () => {
    const base = { id: 'p' };
    const mine = apply(base, markedSentFields(base, AT));
    const theirs = apply(base, linkSharedFields(base, AT));
    theirs.statusBasis = { 'invite:event': { basis: 'host_claim', at: 'later' } };
    expect(mergePlan(base, mine, theirs).collisions).toEqual(['invitesSentVia']);
  });
});
