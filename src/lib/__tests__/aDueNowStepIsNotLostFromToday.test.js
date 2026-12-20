// A STEP DUE NOW IS NOT LOST (review of 71c9e5bbb, B1). A Day Party made today, 10 days out:
// its early steps closed before the plan existed, so they are "due now", not late. The late
// verdict stays 0, but those steps are work for today and Today must list them.
import { calendarItems, calendarToday } from '../planCalendar';
import { playbookChecklist } from '../playbooks';
import { taskIsOpenPastWindow, taskIsOverdue } from '../taskLead';
import { useFrozenClock, daysFromNow } from '../../testUtils/frozenClock';

useFrozenClock();

const make = (created) => {
  const ev = {
    id: 'due-now', name: 'Day Party', type: 'Day Party', date: daysFromNow(10),
    guestMode: 'count', guestEstimate: 20, guestCountSource: 'host', guests: [],
    venue: 'Home', venueKind: 'home', venueCity: 'Austin, TX', startTime: '14:00', startTimeSource: 'host',
    totalBudget: 800, budget: [], vendors: [], createdAt: daysFromNow(-created),
  };
  const rows = playbookChecklist(ev) || [];
  return { ...ev, timeline: rows.map((r) => ({ id: r.id, task: r.task, leadDays: r.leadDays, week: r.week, category: r.category, done: false })) };
};

describe('a plan made today, 10 days out', () => {
  let ev;
  beforeEach(() => { ev = make(0); });

  test('PREMISE: there are open steps past their window that are not late', () => {
    const owed = ev.timeline.filter((t) => taskIsOpenPastWindow(t, ev) && !taskIsOverdue(t, ev));
    expect(owed.length).toBeGreaterThanOrEqual(3);
  });

  test('every one of them is on Today, marked due now, and none is late', () => {
    const owed = ev.timeline.filter((t) => taskIsOpenPastWindow(t, ev) && !taskIsOverdue(t, ev));
    const t = calendarToday(ev);
    expect(t.late).toHaveLength(0);
    for (const s of owed) {
      const row = t.today.find((i) => i.id === 'task-' + s.id);
      expect(Boolean(row)).toBe(true);
      expect(row.dueNow).toBe(true);
    }
  });

  test('a step due on a coming day is not marked due now', () => {
    const items = calendarItems(ev).items.filter((i) => i.kind === 'task' && i.date > daysFromNow(0));
    expect(items.length).toBeGreaterThan(0);
    expect(items.some((i) => i.dueNow)).toBe(false);
  });

  test('a call no step answers, past its date on a plan made too late, is on Today too', () => {
    const calls = calendarItems(ev).items.filter((i) => i.kind === 'call' && i.date < daysFromNow(0));
    for (const c of calls) {
      expect(c.overdue).toBe(false);
      expect(c.dueNow).toBe(true);
      expect(calendarToday(ev).today.some((i) => i.id === c.id)).toBe(true);
    }
  });
});

describe('a plan made long ago', () => {
  test('a blamed late step is late, not due now', () => {
    const ev = make(60);
    const late = calendarToday(ev).late;
    expect(late.length).toBeGreaterThan(0);
    expect(late.every((i) => !i.dueNow)).toBe(true);
    expect(calendarToday(ev).today.every((i) => !i.dueNow || i.date < daysFromNow(0))).toBe(true);
  });
});
