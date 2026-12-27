// THE LOCK TICKS THE STEPS THAT ONLY ASK FOR THE COUNT (owner ruling, 12/26/2026): a step with other work stays open, a chase step
// stays under the 11/20/2026 chasing rule, and reopening the count unticks. Derived from event facts; nothing is written to the step.
import { ALL_PLAYBOOKS } from '../playbooks';
import { everyDeclaredStep, stepTargetKey } from '../stepTarget';
import { taskSatisfied } from '../taskEngine';
import { lockHeadcountEdit, reopenCountEdit } from '../guestEdits';

// Every step the lock ticks. A new "lock the count" step joins here only when the count is all it asks.
const COUNT_ONLY = ['Crab Feast:t_count', 'Fish Fry:t_count', 'Low Country Boil:t_count'];

const STEPS = Object.values(ALL_PLAYBOOKS).flatMap((pb) => everyDeclaredStep(pb).map((s) => ({ type: pb.type, s, key: `${pb.type}:${s.id}` })));
const row = (s) => ({ id: `pbt-e-${s.id}`, task: s.label || s.name });
const plan = (type) => ({ id: 'e', type, date: '2027-06-01', guestMode: 'count', guestEstimate: 20, guestCountSource: 'host' });
const locked = (type) => ({ ...plan(type), ...lockHeadcountEdit(20).patch });
const reopened = (type) => ({ ...locked(type), ...reopenCountEdit().patch });

test('the lock changes exactly the count-only steps', () => {
  expect(STEPS.length).toBeGreaterThan(300);
  const changed = STEPS.filter(({ type, s }) => taskSatisfied(locked(type), row(s)) !== taskSatisfied(plan(type), row(s))).map((x) => x.key);
  expect(changed.sort()).toEqual(COUNT_ONLY);
});

test.each(COUNT_ONLY)('%s: open on an estimate, ticked by the lock, open again when the count is reopened', (key) => {
  const { type, s } = STEPS.find((x) => x.key === key);
  expect([plan(type), locked(type), reopened(type)].map((e) => taskSatisfied(e, row(s)))).toEqual([false, true, false]);
});

test.each(COUNT_ONLY)('%s: a guest list where everyone answered still ticks it', (key) => {
  const { type, s } = STEPS.find((x) => x.key === key);
  const e = { ...plan(type), guestMode: 'list', guests: [{ id: 'a', name: 'A', rsvp: 'Yes' }] };
  expect(taskSatisfied(e, row(s))).toBe(true);
});

// A STEP THAT SAYS TO LOCK THE COUNT IS NEVER TICKED BY AN ESTIMATE (the 11/28 ruling: a count is locked only when she locked it).
test('no lock-the-count step is ticked by an estimate', () => {
  const lockSteps = STEPS.filter(({ s }) => /\block\b[^;,.]*count/i.test(s.label || s.name || ''));
  expect(lockSteps.map((x) => x.key)).toEqual(expect.arrayContaining(['Crawfish Boil:t_count', 'Conference:t_guarantee']));
  expect(lockSteps.filter(({ type, s }) => taskSatisfied(plan(type), row(s))).map((x) => x.key)).toEqual([]);
});

// A STEP THE LOCK TICKS MUST OPEN ON THE LOCK: Crab Feast's opened the crab order, under a key saying "Lock headcount" that locked nothing.
test('every step the lock ticks has the guest count editor', () => {
  const ticked = STEPS.filter(({ s }) => (s.facts || []).includes('or:count-locked'));
  expect(ticked.map((x) => x.key).sort()).toEqual(COUNT_ONLY);
  expect(ticked.filter(({ type, s }) => stepTargetKey(plan(type), s) !== 'guests').map((x) => x.key)).toEqual([]);
});
