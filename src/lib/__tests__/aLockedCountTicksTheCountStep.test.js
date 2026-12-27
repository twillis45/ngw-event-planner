// THE LOCK TICKS THE STEPS THAT ONLY ASK FOR THE COUNT (owner ruling, 12/26/2026): a step with other work stays open, a chase step
// stays under the 11/20/2026 chasing rule, and reopening the count unticks. Derived from event facts; nothing is written to the step.
import { ALL_PLAYBOOKS } from '../playbooks';
import { everyDeclaredStep, stepTargetKey } from '../stepTarget';
import { taskSatisfied, effectiveDone } from '../taskEngine';
import { playbookChecklist } from '../playbooks';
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

// A STEP THAT ASKS TO LOCK OR CONFIRM THE COUNT IS NEVER TICKED BY AN ESTIMATE (the 11/28 ruling: a count is locked only when she
// locked it), and the lock ticks it only when the count is all it asks (COUNT_ONLY).
test('no lock-or-confirm-the-count step is ticked by a number alone', () => {
  const asks = STEPS.filter(({ s }) => /\b(lock|confirm|loose)\b[^;,.]*count/i.test(s.label || s.name || ''));
  expect(asks.map((x) => x.key)).toEqual(expect.arrayContaining(['Crawfish Boil:t_count', 'Conference:t_guarantee', ...DO_MORE]));
  expect(asks.filter(({ type, s }) => taskSatisfied(plan(type), row(s))).map((x) => x.key)).toEqual([]);
  expect(asks.filter(({ type, s }) => taskSatisfied(locked(type), row(s))).map((x) => x.key).sort()).toEqual(COUNT_ONLY);
});

// "CONFIRM THE HEADCOUNT AND DO X" STAYS OPEN UNTIL SHE TICKS IT (owner, 12/27/2026): not a number, not the lock, not the diet note.
const DO_MORE = ['Get-Together:t_weather', 'Watch Party:t_stream', 'Juneteenth Cookout:t_weather', 'Kwanzaa Gathering:t_confirm', 'Friendsgiving:t_confirm',
  'Halloween Party:t_headcount', "New Year's Eve Party:t_headcount", 'Sunday Dinner:t-headcount'];
test.each(DO_MORE)('%s: stays open on a number, a lock or a diet note, and her tick closes it', (key) => {
  const { type, s } = STEPS.find((x) => x.key === key);
  const base = { ...locked(type), dietaryNoted: true };
  const stored = (playbookChecklist(base) || []).find((r) => String(r.id).endsWith(`-${s.id}`));
  expect(stored).toBeTruthy();
  expect([plan(type), base].map((e) => effectiveDone(e, stored))).toEqual([false, false]);
  expect(effectiveDone(base, { ...stored, done: true })).toBe(true);
});

// A STEP THE LOCK TICKS MUST OPEN ON THE LOCK: Crab Feast's opened the crab order, under a key saying "Lock headcount" that locked nothing.
test('every step the lock ticks has the guest count editor', () => {
  const ticked = STEPS.filter(({ s }) => (s.facts || []).includes('or:count-locked'));
  expect(ticked.map((x) => x.key).sort()).toEqual(COUNT_ONLY);
  expect(ticked.filter(({ type, s }) => stepTargetKey(plan(type), s) !== 'guests').map((x) => x.key)).toEqual([]);
});
