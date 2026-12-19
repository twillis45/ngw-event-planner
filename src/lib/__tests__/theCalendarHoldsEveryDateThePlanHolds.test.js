// THE CALENDAR HOLDS EVERY DATE THE PLAN HOLDS (owner, 12/18/2026). Its footer says "Every
// date here comes from your checklist and your vendors". Two kinds of date were missing:
// a call's deadline (a call no checklist step answers), and the reply-by date Next step
// chases (rsvpDeadlineFor: the host's own, else the day 7 before). A missed reply-by also
// never read as late. Now both are items, and the reply-by is late by the one day counter.
import { calendarItems, calendarToday } from '../planCalendar';
import { playbookChecklist, playbookDecisionBoard, stepCalls } from '../playbooks';
import { rsvpDeadlineFor, daysUntil } from '../dates';
import { useFrozenClock, daysFromNow } from '../../testUtils/frozenClock';

useFrozenClock();

const make = (extra = {}, created = 60) => {
  const ev = {
    id: 'cal-all', name: 'Day Party', type: 'Day Party', date: daysFromNow(10),
    guestMode: 'list', guestEstimate: 20, guestCountSource: 'host', venue: 'Home', venueKind: 'home', venueCity: 'Austin, TX',
    startTime: '14:00', startTimeSource: 'host', totalBudget: 800, budget: [], vendors: [], createdAt: daysFromNow(-created),
    guests: [{ id: 'g1', name: 'Ana', rsvp: 'Yes' }, { id: 'g2', name: 'Ben', rsvp: '' }], ...extra,
  };
  const rows = playbookChecklist(ev) || [];
  return { ...ev, timeline: rows.map((r) => ({ id: r.id, task: r.task, leadDays: r.leadDays, week: r.week, category: r.category, done: false })) };
};

describe('every open call with a date is on the Calendar', () => {
  test('a call no step answers is its own item, on its date', () => {
    const ev = make();
    const items = calendarItems(ev).items;
    const board = playbookDecisionBoard(ev);
    const dated = board.open.filter((d) => !/^f-/.test(d.id) && d.dueDate);
    expect(dated.length).toBeGreaterThan(0);
    const answered = new Set();
    for (const t of ev.timeline) for (const id of stepCalls(ev, t)) answered.add(id);
    const stepless = dated.filter((d) => !answered.has(d.id));
    expect(stepless.length).toBeGreaterThan(0);
    for (const d of stepless) {
      const it = items.find((i) => i.kind === 'call' && i.id === 'call-' + d.id);
      expect(it).toBeTruthy();
      expect(it.date).toBe(d.dueDate);
      expect(it.overdue).toBe(d.status === 'overdue');
    }
  });

  test('a call a step answers is shown by that step, on the same date (one date, not two rows)', () => {
    const ev = make();
    const items = calendarItems(ev).items;
    const food = items.find((i) => i.id === `task-pbt-${ev.id}-t_food`);
    const call = playbookDecisionBoard(ev).open.find((d) => d.id === 'food');
    expect(food && call).toBeTruthy();
    expect(food.date).toBe(call.dueDate);
    expect(items.find((i) => i.id === 'call-food')).toBeUndefined();
  });

  test('a call made on a plan too short to reach it is not late on the Calendar either', () => {
    const ev = make({}, 0);
    expect(calendarItems(ev).items.filter((i) => i.kind === 'call' && i.overdue)).toHaveLength(0);
  });
});

describe('the reply-by date', () => {
  test('with no date typed, the derived reply-by (the day 7 before) is on the Calendar', () => {
    const ev = make();
    const r = rsvpDeadlineFor(ev);
    expect(r.source).toBe('derived');
    const it = calendarItems(ev).items.find((i) => i.kind === 'replies');
    expect(it && it.date).toBe(r.iso);
  });

  test('a typed reply-by wins', () => {
    const typed = daysFromNow(4);
    const it = calendarItems(make({ rsvpDeadline: typed })).items.find((i) => i.kind === 'replies');
    expect(it.date).toBe(typed);
  });

  test('a missed reply-by with replies still out is late, by the one day counter, and shows in the late list', () => {
    const ev = make({ rsvpDeadline: daysFromNow(-2) });
    const it = calendarItems(ev).items.find((i) => i.kind === 'replies');
    expect(daysUntil(it.date)).toBe(-2);
    expect(it.overdue).toBe(true);
    expect(calendarToday(ev).late.map((x) => x.kind)).toContain('replies');
  });

  test('a reply-by still ahead, or with every reply in, is not late', () => {
    const ahead = calendarItems(make({ rsvpDeadline: daysFromNow(3) })).items.find((i) => i.kind === 'replies');
    expect(ahead.overdue).toBe(false);
    const all = make({ rsvpDeadline: daysFromNow(-2), guests: [{ id: 'g1', name: 'Ana', rsvp: 'Yes' }] });
    expect(calendarItems(all).items.find((i) => i.kind === 'replies').overdue).toBe(false);
  });

  test('a plan inside a week has no firm reply-by, so none is invented', () => {
    const ev = make({ date: daysFromNow(5) });
    expect(calendarItems(ev).items.find((i) => i.kind === 'replies')).toBeUndefined();
  });

  test('the reply-by counts from the day it is asked on, not the wall clock', () => {
    const ev = { date: '2027-01-10', rsvpDeadline: '2026-12-20' };
    const later = new Date('2026-12-25T10:00:00');
    expect(rsvpDeadlineFor(ev, later).days).toBe(-5);
    expect(rsvpDeadlineFor(ev, new Date('2026-12-18T10:00:00')).days).toBe(2);
  });

  test('a typed reply-by that has passed on that day reads late on that day', () => {
    const ev = make({ date: '2027-01-10', rsvpDeadline: '2026-12-20' });
    const asked = (iso) => calendarItems(ev, new Date(iso + 'T10:00:00')).items.find((i) => i.kind === 'replies').overdue;
    expect(asked('2026-12-18')).toBe(false);
    expect(asked('2026-12-25')).toBe(true);
  });
});
