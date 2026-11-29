// SET-ASIDE STEPS WAIT IN THEIR OWN LINE (owner, 11/29/2026: the calendar
// renders approved, gap 14). A step she extended (task.snoozedUntil, the
// decision board's Extend) is not late until then (taskIsOverdue), so it left
// Late — and vanished from Today altogether. calendarToday now keeps it in its
// own "set aside" list, with the day it comes back. A card set down on the home
// board is NOT a set-aside step (exhaleGate: the rows stay true). Made-up plan.
import { calendarToday } from '../planCalendar';

const NOW = new Date(2026, 10, 29, 12);   // Sunday, November 29
const EV = {
  id: 'cust-aside', name: 'Pie night', date: '2026-12-17', guests: [], vendors: [], budget: [],
  snoozed: { 'act-x': '2026-12-05' },                                     // a card set down: not a step
  timeline: [
    { id: 'a', task: 'Book the caterer', leadDays: -24, snoozedUntil: '2026-12-02' },   // was due Nov 23, extended
    { id: 'b', task: 'Decide on the menu', leadDays: -22 },                              // Nov 25: late
  ],
};

test('an extended step leaves Late and waits in its own list, with its day back', () => {
  const t = calendarToday(EV, NOW);
  const all = [...t.late, ...t.today, ...t.week].map((x) => x.label);
  expect(all).not.toContain('Book the caterer');
  expect(t.setAside.map((x) => [x.label, x.until])).toEqual([['Book the caterer', '2026-12-02']]);
  expect(t.late.filter((x) => x.kind === 'task').map((x) => x.label)).toEqual(['Decide on the menu']);
});

test('once its day comes, it is back where it belongs', () => {
  const t = calendarToday(EV, new Date(2026, 11, 3, 12));
  expect(t.setAside).toEqual([]);
  expect(t.late.map((x) => x.label)).toContain('Book the caterer');
});
