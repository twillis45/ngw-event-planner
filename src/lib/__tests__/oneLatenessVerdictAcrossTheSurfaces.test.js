// ONE LATENESS VERDICT (owner, 12/18/2026: "everything date related must be connected").
// A Day Party made TODAY, 10 days out. Its food step is T-28 and was never reachable, so
// it is not the host's to miss. The Next step hero said "18 days late", Calls said
// nothing, the Checklist showed no "late", and the Calendar said "5 late": three verdicts.
// Now every surface reads taskIsOverdue, worded by taskDueLabel.
import { eventPlan } from '../../CommandCenter';
import { buildExperienceContext } from '../experienceContext';
import { playbookChecklist, playbookDecisionBoard, stepCalls } from '../playbooks';
import { taskIsOverdue, taskDueLabel } from '../taskLead';
import { stepIsLate, openSteps } from '../openSteps';
import { calendarItems, calendarToday } from '../planCalendar';
import { getActionReason, actionIsLate, stepOfAction } from '../actionReason';
import { useFrozenClock, daysFromNow } from '../../testUtils/frozenClock';

useFrozenClock();

const make = (createdDaysAgo) => {
  const ev = {
    id: 'late-one', name: 'Day Party', type: 'Day Party', date: daysFromNow(10),
    guestMode: 'count', guestEstimate: 20, guestCountSource: 'host', guests: [],
    venue: 'Home', venueKind: 'home', venueCity: 'Austin, TX', startTime: '14:00', startTimeSource: 'host',
    totalBudget: 800, budget: [], vendors: [], createdAt: daysFromNow(-createdDaysAgo),
  };
  const rows = playbookChecklist(ev) || [];
  return { ...ev, timeline: rows.map((r) => ({ id: r.id, task: r.task, leadDays: r.leadDays, week: r.week, category: r.category, done: false })) };
};

describe('a plan made today, 10 days out', () => {
  let ev;
  beforeEach(() => { ev = make(0); });

  test('PREMISE: the T-28 food step is past its window and was never reachable', () => {
    const t = ev.timeline.find((x) => x.id === `pbt-${ev.id}-t_food`);
    expect(t).toBeTruthy();
    expect(taskIsOverdue(t, ev)).toBe(false);
    expect(taskDueLabel(t, ev)).toBe('due now');
  });

  test('the Calendar marks a step late only when taskIsOverdue says so, for every step', () => {
    const items = calendarItems(ev).items.filter((i) => i.kind === 'task');
    expect(items.length).toBeGreaterThan(5);
    for (const t of ev.timeline) {
      expect(stepIsLate(ev, t)).toBe(taskIsOverdue(t, ev));
      const it = items.find((i) => i.id === 'task-' + t.id);
      if (it) expect(it.overdue).toBe(taskIsOverdue(t, ev));
    }
    expect(calendarToday(ev).late.length).toBe(openSteps(ev).late.length);
    expect(calendarToday(ev).late.length).toBe(0);
  });

  test('the Next step hero never says "late" over a step that was never reachable', () => {
    const plan = eventPlan(ev, buildExperienceContext(ev, null, 1)) || {};
    const actions = (plan.nextActions || []).filter((a) => stepOfAction(a, ev));
    expect(actions.length).toBeGreaterThan(0);
    // PREMISE: the hero IS a step whose own date is past (the "18 days late" owner case)
    expect(Number(actions[0].dueInDays)).toBeLessThan(0);
    for (const a of actions) {
      const t = stepOfAction(a, ev);
      const r = getActionReason(a, { event: ev });
      const words = r && r.text ? r.text : '';
      expect(actionIsLate(a, ev)).toBe(taskIsOverdue(t, ev) && Number(a.dueInDays) < 0);
      if (!taskIsOverdue(t, ev)) expect(words).not.toMatch(/\blate\b/i);
    }
    expect(getActionReason(actions[0], { event: ev }).text).toBe('due now');
  });

  test('Calls and the Checklist agree: no call is overdue and no step is late', () => {
    const board = playbookDecisionBoard(ev);
    expect(board.open.filter((d) => d.status === 'overdue')).toHaveLength(0);
    expect(openSteps(ev).late).toHaveLength(0);
  });
});

describe('a plan made 60 days ago, same date: the verdict flips on every surface together', () => {
  let ev;
  beforeEach(() => { ev = make(60); });
  test('the late steps are the same set on the Calendar and the one policy', () => {
    const late = openSteps(ev).late.map((t) => t.id).sort();
    const cal = calendarItems(ev).items.filter((i) => i.kind === 'task' && i.overdue).map((i) => i.id.replace(/^task-/, '')).sort();
    expect(late.length).toBeGreaterThan(0);
    expect(cal).toEqual(late);
  });
  test('the hero words a late step with taskDueLabel', () => {
    const plan = eventPlan(ev, buildExperienceContext(ev, null, 1)) || {};
    const a = (plan.nextActions || []).find((x) => stepOfAction(x, ev) && Number(x.dueInDays) < 0);
    expect(a).toBeTruthy();
    const t = stepOfAction(a, ev);
    const r = getActionReason(a, { event: ev });
    expect(r.text).toBe(taskDueLabel(t, ev));
    expect(r.text).toMatch(/late/);
  });
  // NON-CIRCULAR (review of 71c9e5bbb): the made-today case above is all zeros, where any two wrong readers agree. Here the count is
  // not zero, and each surface is held to a hand-built fact, not to another reader.
  test('the hero calls a past step late exactly when the step is overdue, and some are', () => {
    const plan = eventPlan(ev, buildExperienceContext(ev, null, 1)) || {};
    const past = (plan.nextActions || []).filter((a) => stepOfAction(a, ev) && Number(a.dueInDays) < 0);
    expect(past.length).toBeGreaterThan(0);
    expect(past.some((a) => actionIsLate(a, ev) === true)).toBe(true);
    for (const a of past) expect(actionIsLate(a, ev)).toBe(true);
  });
  test('Calls: a call is overdue when the step that answers it is late, and not otherwise', () => {
    const open = playbookDecisionBoard(ev).open.filter((d) => !/^f-/.test(d.id));
    let lateCalls = 0;
    for (const d of open) {
      const step = ev.timeline.find((t) => stepCalls(ev, t).includes(d.id));
      if (!step) continue;
      expect(d.status === 'overdue').toBe(stepIsLate(ev, step));
      if (d.status === 'overdue') lateCalls += 1;
    }
    expect(lateCalls).toBeGreaterThan(0);
  });
});
