// The list ticks a step off by itself only where the step declares the bought list finishes it (`then:food-bought`). It read
// the words "buy"/"shop", so "Ask before you shop" was a shopping step: answering the allergies said everything was bought
// and stored a tick she did not make (release review, 1/1/2027).
import * as pb from '../playbooks';
import { effectiveDone, stepShoppedOut } from '../taskEngine';
import { stepFactsFor } from '../stepTarget';

const ev = (type, more = {}) => ({ id: 'e', type, date: '2027-06-12', guestCount: 20, guestMode: 'count', foodChoices: {}, guests: [], vendors: [], ...more });
const steps = (e) => pb.playbookChecklist(e, new Date('2027-01-01T12:00:00'));
const answered = (e) => ({ ...e, ...pb.allergyKeyPatch(e).patch });
const allBought = (e) => ({ ...e, foodGot: Object.fromEntries(((pb.playbookFoodPlan(e) || {}).list || []).map((i) => [i.id, true])) });

test('with everything bought, only steps that declare it are ticked, whatever their words', () => {
  let ticked = 0;
  for (const { type } of pb.ALL_PLAYBOOKS) {
    const e = allBought(answered(ev(type)));
    const out = steps(e).filter((r) => stepShoppedOut(e, r));
    ticked += out.length;
    expect([type, out.filter((r) => !(stepFactsFor(e, r) || []).includes('then:food-bought')).map((r) => r.task)]).toEqual([type, []]);
  }
  expect(ticked).toBeGreaterThan(3);
});

test('a declared shop step is not ticked while the list has lines left', () => {
  for (const { type } of pb.ALL_PLAYBOOKS) {
    const e = ev(type);
    expect([type, steps(e).filter((r) => stepShoppedOut(e, r)).map((r) => r.task)]).toEqual([type, []]);
  }
});

test('the answered allergy step is not a shopping step, and reopens when a guest names an allergy', () => {
  const e = answered(ev('Dinner Party'));
  const ask = steps(e).find((r) => r.id === 'pbt-e-hs-allergy');
  expect(effectiveDone(e, ask)).toBe(true);
  expect(stepShoppedOut(e, ask)).toBe(false);
  const late = { ...e, guestMode: 'list', guests: [{ id: 'g', name: 'Ada Lee', rsvp: 'Yes', needs: 'peanut allergy' }] };
  expect(effectiveDone(late, ask)).toBe(false);
});
