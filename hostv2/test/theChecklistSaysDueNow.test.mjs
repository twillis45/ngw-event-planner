// B1 (review of 71c9e5bbb): on a plan made today the Checklist's step up next says "Due now", the word the Next step hero
// uses, not a bare date with no word. A step the one verdict calls late still says late.
import { describe, it, expect } from 'vitest';
import { checklistModel } from '../src/ChecklistPartPage.jsx';
import { playbookChecklist } from '@app/lib/playbooks';
import { localISO } from '@app/lib/dates';

const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return localISO(d); };
const make = (createdAgo) => {
  const ev = { id: 'ck-dn', name: 'Day Party', type: 'Day Party', date: day(10), guestMode: 'count', guestEstimate: 20, guestCountSource: 'host', guests: [],
    venue: 'Home', venueKind: 'home', venueCity: 'Austin, TX', startTime: '14:00', startTimeSource: 'host', totalBudget: 800, budget: [], vendors: [], createdAt: day(-createdAgo) + 'T09:00:00' };
  const rows = playbookChecklist(ev) || [];
  return { ...ev, timeline: rows.map((r) => ({ id: r.id, task: r.task, leadDays: r.leadDays, week: r.week, category: r.category, done: false })) };
};

describe('the checklist and a step due now', () => {
  it('on a plan made today the steps past their window are due now, and none is late', () => {
    const m = checklistModel(make(0));
    const rows = m.phases.flatMap((p) => p.rows);
    expect(rows.filter((r) => r.dueNow).length).toBeGreaterThanOrEqual(3);
    expect(rows.filter((r) => r.late)).toHaveLength(0);
    expect(m.next.dueNow).toBe(true);
  });
  it('on a plan made long ago a past step is late, not due now', () => {
    const rows = checklistModel(make(60)).phases.flatMap((p) => p.rows);
    expect(rows.filter((r) => r.late).length).toBeGreaterThan(0);
    expect(rows.every((r) => !(r.late && r.dueNow))).toBe(true);
  });
});
