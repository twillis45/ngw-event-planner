// A TICK DOES NOT STAND IN FOR A MISSING RECORD (owner, 12/28/2026, on the 12/27 rule "steps finish only when their record is complete"):
// B3 ticking "Chase replies; lock the count" only finishes the step and locks nothing. B4 ticking a count step never switches a guest list to a
// headcount: it opens the lock. B5 a count-only step already ticked with nothing recorded reads open again; other ticks stay. B6 ticking
// "Collect food allergies" with no answer opens the answer and records nothing.
import { ALL_PLAYBOOKS, playbookChecklist } from '../playbooks';
import { everyDeclaredStep } from '../stepTarget';
import { stepToggleEdit } from '../stepToggle';
import { stepIsDone, effectiveDone, checklistProgress, withDerivedDone, factsATickRecords } from '../taskEngine';
import { restoreTicks } from '../shopTaskItems';
import { lockHeadcountEdit, reopenCountEdit } from '../guestEdits';
import { calendarItems } from '../planCalendar';

const STEPS = Object.values(ALL_PLAYBOOKS).flatMap((pb) => everyDeclaredStep(pb).map((s) => ({ type: pb.type, s })));
const COUNT_ONLY = STEPS.filter(({ s }) => (s.facts || []).includes('or:count-locked')).map(({ type, s }) => [type, s.id]);
const CHASE_AND_LOCK = STEPS.filter(({ s }) => /chase\b.*\block\b.*count/i.test(s.label || s.name || '')).map(({ type, s }) => [type, s.id]);

const plan = (type) => ({ id: 'e', type, date: '2027-06-01', guestMode: 'count', guestEstimate: 20, guestCountSource: 'host' });
const listPlan = (type) => ({ ...plan(type), guestMode: 'list', guests: [{ id: 'a', name: 'Ada', rsvp: 'Yes' }, { id: 'b', name: 'Bo' }] });
const locked = (e) => ({ ...e, ...lockHeadcountEdit(20).patch });
const withStep = (e, id, done = false) => {
  const row = (playbookChecklist(e) || []).find((r) => String(r.id).endsWith(`-${id}`));
  if (!row) throw new Error(e.type + ' draws no step ' + id);
  return { ...e, timeline: [{ ...row, done }] };
};

it('the classes are not empty', () => {
  expect(COUNT_ONLY.length).toBe(3);
  expect(CHASE_AND_LOCK.length).toBeGreaterThan(5);
});

describe.each(COUNT_ONLY)('%s %s, the count is all it asks', (type, id) => {
  it.each([['headcount', plan], ['guest list', listPlan]])('%s plan with nothing recorded: the tick opens the lock and writes nothing', (_n, of) => {
    expect(stepToggleEdit(withStep(of(type), id), 0, [])).toEqual({ open: 'lock' });
  });
  it('with the count locked the tick is a plain tick', () => {
    expect(stepToggleEdit(withStep(locked(plan(type)), id), 0, []).patch.timeline[0].done).toBe(true);
  });
  it('an old tick with nothing recorded reads open everywhere, and is kept, not rewritten', () => {
    const e = withStep(plan(type), id, true);
    const row = e.timeline[0];
    expect(stepIsDone(e, row)).toBe(false);
    expect(effectiveDone(e, row)).toBe(false);
    expect(checklistProgress(e).done).toBe(0);
    const read = withDerivedDone(e);
    expect(read.timeline[0].done).toBe(false);
    expect(restoreTicks(read.timeline)[0].done).toBe(true);
    const cal = calendarItems(e, new Date('2027-05-01T12:00:00'));
    const items = [...(cal.items || []), ...(cal.undatedItems || [])].filter((i) => i.kind === 'task');
    expect(items.map((i) => i.done)).toEqual([false]);
  });
  it('a lock keeps the tick, and reopening the count takes it away', () => {
    const e = withStep(locked(plan(type)), id, true);
    expect(stepIsDone(e, e.timeline[0])).toBe(true);
    expect(withDerivedDone(e)).toBe(e);
    const re = { ...e, ...reopenCountEdit().patch };
    expect(stepIsDone(re, re.timeline[0])).toBe(false);
  });
});

it.each(CHASE_AND_LOCK)('%s %s: the tick finishes the step and locks nothing', (type, id) => {
  for (const of of [plan, listPlan]) {
    const e = withStep(of(type), id);
    const ed = stepToggleEdit(e, 0, []);
    expect(Object.keys(ed.patch)).toEqual(['timeline']);
    expect(stepIsDone({ ...e, ...ed.patch }, ed.patch.timeline[0])).toBe(true);
  }
});

describe('Thanksgiving, "Collect food allergies"', () => {
  const base = { id: 'e', type: 'Thanksgiving Hosting', date: '2027-11-25', guestMode: 'count', guestEstimate: 12 };
  it('with no answer, the tick opens the answer and records nothing', () => {
    const e = withStep(base, 't_dietary');
    const ed = stepToggleEdit(e, 0, []);
    expect(ed).toEqual({ open: { tab: 'Planning', focusField: 'fp-allergy' } });
    expect(factsATickRecords(e, e.timeline[0])).toEqual({});
  });
  it('once answered, the tick is a plain tick', () => {
    const e = withStep({ ...base, allergiesNoted: true }, 't_dietary');
    expect(Object.keys(stepToggleEdit(e, 0, []).patch)).toEqual(['timeline']);
  });
  it('a tick already there stays (B5 reopens count-only steps alone)', () => {
    const e = withStep(base, 't_dietary', true);
    expect(stepIsDone(e, e.timeline[0])).toBe(true);
    expect(stepToggleEdit(e, 0, []).patch.timeline[0].done).toBe(false);
  });
});
