// THE ALLERGY STEP IS TWO STEPS (owner, 1/2/2027: "yes, split the allergy step"). "Ask about food allergies ... tell whoever is
// cooking" stayed as Next step after she answered "Nobody has an allergy — noted", because it also asked her to tell the cook.
// Now: the ask is finished by the allergy answer; telling the cook is her tick, and is not there when nobody has one.
import * as pb from '../playbooks';
import { effectiveDone, recordToOpen } from '../taskEngine';
import { stepTargetKey, stepFactsFor } from '../stepTarget';
import { reconcileChecklist } from '../checklistReconcile';

const ev = (type, more = {}) => ({ id: 'e', type, date: '2027-06-12', guestCount: 20, guestMode: 'count', foodChoices: {}, guests: [], vendors: [], ...more });
const steps = (e) => pb.playbookChecklist(e, new Date('2027-01-01T12:00:00'));
const askOf = (e) => steps(e).find((r) => r.id === 'pbt-e-hs-allergy');
const tellOf = (e) => steps(e).find((r) => r.id === 'pbt-e-hs-tell-cook');

const ASK = 'Ask about food allergies: Ask before you shop. The most common are milk, eggs, fish, shellfish, tree nuts, peanuts, wheat, soy and sesame.';
const TELL = 'Tell whoever is cooking';
const OLD = 'Ask about food allergies: Ask before you shop, and tell whoever is cooking. The most common are milk, eggs, fish, shellfish, tree nuts, peanuts, wheat, soy and sesame.';

const answered = (e) => ({ ...e, ...pb.allergyKeyPatch(e).patch });
const withStep = pb.ALL_PLAYBOOKS.map((p) => p.type).filter((t) => askOf(ev(t)));

test('every plan with the step has the two, in order, with the split words', () => {
  expect(withStep.length).toBeGreaterThan(5);
  for (const type of withStep) {
    const list = steps(ev(type));
    const i = list.findIndex((r) => r.id === 'pbt-e-hs-allergy');
    const j = list.findIndex((r) => r.id === 'pbt-e-hs-tell-cook');
    expect([type, list[i].task, (list[j] || {}).task]).toEqual([type, ASK, TELL]);
    expect(j).toBeGreaterThan(i);
    expect(list[j].leadDays).toBe(list[i].leadDays);
  }
  expect(pb.ALL_PLAYBOOKS.flatMap((p) => steps(ev(p.type))).filter((r) => /and tell whoever is cooking/i.test(r.task))).toEqual([]);
});

test('“Nobody has an allergy” finishes the ask, and there is nobody to tell', () => {
  for (const type of withStep) {
    const before = ev(type);
    expect([type, effectiveDone(before, askOf(before))]).toEqual([type, false]);
    const after = answered(before);
    expect([type, effectiveDone(after, askOf(after)), tellOf(after)]).toEqual([type, true, undefined]);
  }
});

test('her tick on the ask with no answer still opens the allergies', () => {
  const e = ev('Dinner Party');
  expect(recordToOpen(e, askOf(e))).toBeTruthy();
});

test('with an allergy known, telling the cook is hers to tick and nothing else finishes it', () => {
  const e = ev('Dinner Party', { foodChoices: { allergies: ['Peanut'] }, allergiesNoted: true });
  expect(effectiveDone(e, askOf(e))).toBe(true);
  const tell = tellOf(e);
  expect(tell.task).toBe(TELL);
  expect(stepFactsFor(e, tell)).toEqual([]);
  expect(stepTargetKey(e, tell)).toBe('allergy-list');
  expect(effectiveDone(e, tell)).toBe(false);
  expect(recordToOpen(e, tell)).toBeNull();
  expect(effectiveDone(e, { ...tell, done: true })).toBe(true);
});

test('a saved plan: the open tell step retires on “nobody” and comes back when a guest names one', () => {
  const e = ev('Dinner Party');
  const stored = steps(e);
  const after = answered(e);
  const row = reconcileChecklist(stored, steps(after)).rows.find((r) => r.id === 'pbt-e-hs-tell-cook');
  expect(row.retired).toBe(true);
  const late = { ...after, guestMode: 'list', guests: [{ id: 'g', name: 'Ada Lee', rsvp: 'Yes', needs: 'peanut allergy' }] };
  expect(tellOf(late)).toBeTruthy();
});

test('a saved plan: a ticked old step keeps its words and is not asked again as a second step', () => {
  const e = ev('Dinner Party');
  const old = { id: 'pbt-e-hs-allergy', task: OLD, leadDays: -14, done: true, category: 'planning', phase: 'food' };
  const saved = { ...e, timeline: [old] };
  expect(tellOf(saved)).toBeUndefined();
  const row = reconcileChecklist(saved.timeline, steps(saved)).rows.find((r) => r.id === old.id);
  expect(row.task).toBe(OLD);
  expect(row.done).toBe(true);
});

test('a saved plan: an unticked old step reads the new words and gains the second step', () => {
  const e = ev('Dinner Party');
  const old = { id: 'pbt-e-hs-allergy', task: OLD, leadDays: -14, done: false, category: 'planning', phase: 'food' };
  const rows = reconcileChecklist([old], steps({ ...e, timeline: [old] })).rows;
  expect(rows.find((r) => r.id === old.id).task).toBe(ASK);
  expect(rows.find((r) => r.id === 'pbt-e-hs-tell-cook').task).toBe(TELL);
});
