// WHAT'S COUNTED SAYS LATE THE WAY THE REST OF THE PLAN DOES. The panel's Checklist row ("N late") came from the
// readiness engine's `past` count (steps past their window, reachable or not), while Next step, Calls, the Checklist,
// the Calendar and the rail all take the one verdict (taskIsOverdue). On a plan made today the panel said "N late"
// over screens that said "Due now"; here it must say what it counts.
import { getEventReadiness } from '../../CommandCenter';
import { calendarToday } from '../planCalendar';
import { playbookChecklist } from '../playbooks';
import { stepIsLate, openStepCounts } from '../openSteps';
import { buildDayBeforePlan } from '../dayBefore';
import { taskIsOpenPastWindow } from '../taskLead';
import { useFrozenClock, daysFromNow } from '../../testUtils/frozenClock';

useFrozenClock();

const make = (created, out = 10) => {
  const ev = {
    id: 'wc-late', name: 'Day Party', type: 'Day Party', date: daysFromNow(out),
    guestMode: 'count', guestEstimate: 20, guestCountSource: 'host', guests: [],
    venue: 'Home', venueKind: 'home', venueCity: 'Austin, TX', startTime: '14:00', startTimeSource: 'host',
    totalBudget: 800, budget: [], vendors: [], createdAt: daysFromNow(-created),
  };
  const rows = playbookChecklist(ev) || [];
  return { ...ev, timeline: rows.map((r) => ({ id: r.id, task: r.task, leadDays: r.leadDays, week: r.week, category: r.category, done: false })) };
};
const lateSteps = (ev) => calendarToday(ev).late.filter((i) => String(i.id).startsWith('task-')).length; // the Calendar also holds calls and replies; the panel row counts steps
const lateWord = (note) => { const m = /(\d+) late/.exec(note); return m ? Number(m[1]) : 0; };

describe("What's counted agrees with the other surfaces on late", () => {
  test('a plan made today: steps past their window are due now, so the panel says no one is late', () => {
    const ev = make(0);
    const pastNotLate = ev.timeline.filter((t) => taskIsOpenPastWindow(t, ev) && !stepIsLate(ev, t));
    expect(pastNotLate.length).toBeGreaterThanOrEqual(3); // PREMISE
    const note = getEventReadiness(ev).timeline.note;
    expect(lateWord(note)).toBe(lateSteps(ev)); // 0 everywhere
    expect(note).toBe(`${pastNotLate.length} due now`);
  });

  test('a plan made long ago with a truly late step: the panel counts the same late steps as the Calendar', () => {
    const ev = make(60);
    const late = ev.timeline.filter((t) => stepIsLate(ev, t));
    expect(late.length).toBeGreaterThan(0); // PREMISE
    const note = getEventReadiness(ev).timeline.note;
    expect(lateWord(note)).toBe(late.length);
    expect(lateWord(note)).toBe(lateSteps(ev));
  });

  test('a plan made a few days ago holds both: the panel keeps late and due now apart', () => {
    const ev = make(14);
    const open = ev.timeline.filter((t) => taskIsOpenPastWindow(t, ev));
    const late = open.filter((t) => stepIsLate(ev, t)).length;
    const dueNow = open.length - late;
    expect(late).toBeGreaterThan(0); // PREMISE
    expect(dueNow).toBeGreaterThan(0); // PREMISE
    expect(getEventReadiness(ev).timeline.note).toBe(`${late} late · ${dueNow} due now`);
  });

  test('the Day before says late and due now the way the panel does', () => {
    for (const created of [0, 3, 60]) { // the plan made today / a few days ago / long ago, the day before the event
      const ev = make(created, 1);
      const tasks = buildDayBeforePlan(ev).sections.find((x) => x.key === 'tasks');
      const { late, past } = openStepCounts(ev);
      const note = getEventReadiness(ev).timeline.note;
      expect(tasks.detail).toContain(note.replace(' · ', ', '));
      if (!late) expect(tasks.detail).not.toMatch(/\d+ late/); // made today: nothing is late
      expect(tasks.late).toBe(late);
      expect(tasks.past).toBe(past);
    }
  });
});
