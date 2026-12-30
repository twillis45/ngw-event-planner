// THE CALENDAR HOLDS WHAT THE HOST ACTUALLY DOES (owner, 11/29/2026: "Approve
// the renders, go with your recommendations"; UX_12 "The calendar"). The
// calendar is still a VIEW of the plan, never a store of its own dates. It
// gains what the plan already knew and never showed:
//   · the reply-by date, with how many replies are still out;
//   · each vendor's deposit and balance due dates, until paid;
//   · the invite going out, on the day it went (a "sent" row);
//   · suggested sends, on their dates: nudge the guests who haven't replied
//     (3 days before reply-by), the day's details (2 days before), thank-yous
//     (the day after). A suggestion is never a send; each leaves once done;
//   · the steps with no date, by name, not just a count.
// Made-up plan; dates are local, like the rest of planCalendar.
import { recordHandoff } from '../sendLedger';
import { calendarItems, calendarIcs } from '../planCalendar';
import { rsvpDeadlineFor } from '../dates';
import { resolveRoute } from '../routeResolver';

const NOW = new Date(2026, 10, 29, 12);   // Sunday, November 29, local noon
const EV = {
  id: 'cust-cal', name: 'Thanksgiving at ours', date: '2026-12-17', startTime: '15:00', startTimeSource: 'host',
  guestMode: 'list', rsvpDeadline: '2026-12-07', invitesSentAt: '2026-11-20T15:00:00.000Z',
  guests: [{ id: 'g1', name: 'Ada', rsvp: 'Yes' }, { id: 'g2', name: 'Bo' }, { id: 'g3', name: 'Cy' }, { id: 'g4', name: 'Di', rsvp: 'No' }],
  vendors: [{ id: 'v1', name: 'Sweet Crumb Catering', cost: 1050, depositAmt: 400, depositDueDate: '2026-12-04', payDueDate: '2026-12-18' }],
  timeline: [{ id: 't1', task: 'Order the turkey', leadDays: -18 }, { id: 't2', task: 'Borrow folding chairs' }],
};
const of = (ev, kind) => calendarItems(ev, NOW).items.filter((i) => i.kind === kind);

test('the reply-by date is on the calendar, with how many are still out', () => {
  const [r] = of(EV, 'replies');
  expect(r).toMatchObject({ date: '2026-12-07', label: 'Replies due', detail: '2 of 4 still out' });
  // no date typed: the day Next step chases (the day 7 before), one date for both (12/18/2026), and still none for a headcount host
  const none = { ...EV, rsvpDeadline: '' };
  expect(of(none, 'replies').map((x) => x.date)).toEqual([rsvpDeadlineFor(none, NOW).iso]);
  expect(of({ ...EV, guestMode: 'count' }, 'replies')).toHaveLength(0);   // a headcount host isn't chased
});

test('a vendor’s deposit and balance are on their due dates, until paid', () => {
  expect(of(EV, 'money').map((m) => [m.date, m.label, m.detail])).toEqual([
    ['2026-12-04', 'Deposit due · Sweet Crumb Catering', '$400'],
    ['2026-12-18', 'Balance due after the deposit · Sweet Crumb Catering', '$650'],
  ]);
  const paid = { ...EV, vendors: [{ ...EV.vendors[0], depositPaid: true, balancePaid: true }] };
  expect(of(paid, 'money')).toHaveLength(0);
});

test('the invite shows on the day it went, as a sent row', () => {
  const [s] = of(EV, 'sent');
  // It says how it went out, from lib/guestPath (12/1/2026): this plan has only
  // the date and no one recorded, so the link.
  expect(s).toMatchObject({ date: '2026-11-20', label: 'Invite · Link shared' });
});

test('suggested sends sit on their dates, and none of them sends anything', () => {
  const sends = of(EV, 'send');
  expect(sends.map((s) => [s.date, s.label])).toEqual([
    ['2026-12-04', 'Send: nudge the 2 who haven’t replied'],
    ['2026-12-15', 'Send: the day’s details'],
    ['2026-12-18', 'Send: thank-yous'],
  ]);
  // each names a door the app really opens (12/29/2026: `opens` was read by nothing); it is never a send
  expect(sends.map((s) => resolveRoute(s.route))).toEqual([{ kind: 'guests', focus: 'nudge' }, { kind: 'draft', focus: 'guest-brief' }, { kind: 'stage:after', focus: 'gifts' }]);
});

test('each suggestion leaves once it is done', () => {
  const allIn = { ...EV, guests: EV.guests.map((g) => ({ ...g, rsvp: g.rsvp || 'Yes' })) };
  expect(of(allIn, 'send').map((s) => s.label)).not.toContain('Send: nudge the 2 who haven’t replied');
  const briefed = { ...EV, sendLedger: recordHandoff({}, 'The guest brief', 'sms', '2026-12-15T12:00:00Z') };
  expect(of(briefed, 'send').map((s) => s.label)).not.toContain('Send: the day’s details');
  const thanked = { ...EV, guests: EV.guests.map((g) => (g.rsvp === 'Yes' ? { ...g, thankYouSent: true } : g)) };
  expect(of(thanked, 'send').map((s) => s.label)).not.toContain('Send: thank-yous');
});

test('a nudge whose day has passed, before the reply-by, comes to today', () => {
  const late = { ...EV, rsvpDeadline: '2026-12-01' };   // three days before is Nov 28; today is Nov 29
  expect(of(late, 'send').find((s) => /nudge/.test(s.label)).date).toBe('2026-11-29');
});

test('the steps with no date are named, not only counted', () => {
  const r = calendarItems(EV, NOW);
  expect(r.undated).toBe(1);
  expect(r.undatedItems.map((i) => i.label)).toEqual(['Borrow folding chairs']);
});

test('a sent row is history: it never goes into her calendar app', () => {
  expect(calendarIcs(EV, NOW)).not.toMatch(/Invite sent/);
  expect(calendarIcs(EV, NOW)).toMatch(/Replies due/);
});
