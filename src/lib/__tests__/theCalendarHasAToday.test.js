// THE CALENDAR HAS A TODAY (owner, 11/29/2026, gap 1: "Today" only moved Week
// or Month back to today's date, so she read a whole week to find today's few
// things). calendarToday groups the plan's own items:
//   late   open items whose day has passed (a suggestion passed unsent is late too);
//   today  what's due today;
//   week   the rest of this week (the next six days);
//   run    on an event day, the day's timed moments (dayReminders), all of them.
// "Sent" rows are history: never late, never due. Made-up plan, local dates.
import { calendarToday } from '../planCalendar';

const NOW = new Date(2026, 10, 29, 12);   // Sunday, November 29
const EV = {
  id: 'cust-today', name: 'Thanksgiving at ours', date: '2026-12-17', startTime: '15:00', startTimeSource: 'host',
  guestMode: 'list', rsvpDeadline: '2026-12-02', invitesSentAt: '2026-11-20T15:00:00.000Z',
  guests: [{ id: 'g1', name: 'Ada', rsvp: 'Yes' }, { id: 'g2', name: 'Bo' }],
  vendors: [{ id: 'v1', name: 'Sweet Crumb Catering', cost: 1050, depositAmt: 400, depositDueDate: '2026-12-04' }],
  timeline: [
    { id: 't0', task: 'Decide: cooking or potluck', leadDays: -21 },    // Nov 26: late
    { id: 't1', task: 'Order the turkey', leadDays: -18 },             // Nov 29: today
    { id: 't2', task: 'Plan the oven schedule', leadDays: -16 },       // Dec 1: this week
    { id: 't3', task: 'Already done', leadDays: -20, done: true },     // done: nowhere
    { id: 't4', task: 'Shop the dry goods', leadDays: -5 },            // Dec 12: later
  ],
};
const labels = (xs) => xs.map((x) => x.label);

test('late, today and the rest of this week, from the plan’s own items', () => {
  const t = calendarToday(EV, NOW);
  expect(t.date).toBe('2026-11-29');
  expect(labels(t.late.filter((x) => x.kind === 'task'))).toEqual(['Decide: cooking or potluck']);
  // The caterer's own open promises past their dates are late too (vendorAccountability).
  expect(t.late.filter((x) => x.kind === 'vendor').every((x) => x.label.startsWith('Sweet Crumb Catering: '))).toBe(true);
  expect(t.late.every((x) => x.kind === 'task' || x.kind === 'vendor')).toBe(true);
  expect(labels(t.today.filter((x) => x.kind !== 'vendor'))).toEqual(['Send: nudge the 1 who haven’t replied', 'Order the turkey']);
  expect(t.today.filter((x) => x.kind === 'vendor').every((x) => x.label.startsWith('Sweet Crumb Catering: '))).toBe(true);
  expect(labels(t.week.filter((x) => x.kind !== 'vendor'))).toEqual(['Plan the oven schedule', 'Replies due', 'Deposit due · Sweet Crumb Catering']);
  expect(t.run).toEqual([]);
});

test('done steps and sent rows are never late or due', () => {
  const t = calendarToday(EV, NOW);
  const all = labels([...t.late, ...t.today, ...t.week]);
  expect(all).not.toContain('Already done');
  expect(all).not.toContain('Invite sent');
});

test('a suggestion whose day passed unsent is late', () => {
  const after = new Date(2026, 11, 16, 12);   // Dec 16: the day's details were due Dec 15
  expect(labels(calendarToday(EV, after).late)).toContain('Send: the day’s details');
});

test('on the event day, Today is the run by time', () => {
  const day = new Date(2026, 11, 17, 8);
  const t = calendarToday({ ...EV, vendors: [{ id: 'v2', name: 'Pie Co', category: 'Bakery', status: 'Booked', bookingStatus: 'Booked', arrivalTime: '12:30' }] }, day);
  expect(t.run.length).toBeGreaterThan(0);
  expect(t.run.map((r) => r.label)).toContain('Pie Co due');
  expect(t.run.map((r) => r.time)).toEqual([...t.run.map((r) => r.time)].sort());
});
