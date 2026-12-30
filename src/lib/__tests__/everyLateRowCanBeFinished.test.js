// EVERY LATE ROW CAN BE FINISHED WHERE IT IS SHOWN (owner report 12/29/2026: "1 late" on the Calendar, with no tick, no link and a
// "Catch up" that opened a list without the item). One reader of late (planCalendar.lateItems); every row it returns is a step
// (ticked), the details send (ticked: "Marked sent by you"), or carries a route the app can open.
import { calendarItems, calendarToday, monthDayMarks, lateItems, DETAILS_SEND_ID, markDetailsSent, GUEST_BRIEF } from '../planCalendar';
import { recordHandoff, recordEmailSend } from '../sendLedger';
import { resolveRoute } from '../routeResolver';

const NOW = new Date(2026, 11, 29, 12);
const TODAY = '2026-12-29';
// Made-up plan, event tomorrow-plus: a late row of every kind calendarItems can mark late.
const EV = {
  id: 'cust-late', name: 'Sunday supper', type: 'Friendsgiving', date: '2026-12-30', startTime: '16:00', createdAt: '2026-10-01T12:00:00.000Z',
  guestMode: 'list', rsvpDeadline: '2026-12-20', invitesSentAt: '2026-12-01T12:00:00.000Z',
  guests: [{ id: 'g1', name: 'Ada', rsvp: 'Yes' }, { id: 'g2', name: 'Bo' }],
  vendors: [{ id: 'v1', name: 'Pie Co', category: 'Catering', status: 'Booked', bookingStatus: 'Booked', cost: 900, depositAmt: 300, depositDueDate: '2026-12-10', payDueDate: '2026-12-22' }],
  timeline: [{ id: 't1', task: 'Order the turkey', leadDays: -18, done: false }],
  lodging: { hotelName: 'Harbor Inn', deadline: '2026-12-15', booked: true, refundBy: '2026-12-18', nextPaymentDue: '2026-12-19' },
};
const lateOf = (ev, now = NOW) => lateItems(calendarItems(ev, now).items, TODAY);

test('the seed has a late row of each kind that can be late', () => {
  const kinds = new Set(lateOf(EV).map((i) => i.kind));
  for (const k of ['task', 'send', 'money', 'replies']) expect(kinds).toContain(k);
  expect(lateOf(EV).some((i) => i.id.startsWith('stay-'))).toBe(true);
});

test('every late row is a step, the details send, or has a route the app opens', () => {
  const late = lateOf(EV);
  expect(late.length).toBeGreaterThan(3);
  const stuck = late.filter((i) => i.kind !== 'task' && i.id !== DETAILS_SEND_ID && !(i.route && resolveRoute(i.route)));
  expect(stuck.map((i) => i.id)).toEqual([]);
});

test('every suggested send opens somewhere, late or not', () => {
  const sends = calendarItems(EV, new Date(2026, 11, 1, 12)).items.filter((i) => i.kind === 'send');
  expect(sends.length).toBeGreaterThan(1);
  for (const s of sends) expect(resolveRoute(s.route)).toBeTruthy();
});

test('one reader: Today, the month ring and the late list name the same rows', () => {
  const late = lateOf(EV).map((i) => i.id);
  expect(calendarToday(EV, NOW).late.map((i) => i.id)).toEqual(late);
  const { items } = calendarItems(EV, NOW);
  for (const date of new Set(items.map((i) => i.date))) {
    const day = items.filter((i) => i.date === date);
    expect(monthDayMarks(day).late).toBe(day.some((i) => late.includes(i.id)));
  }
});

test('marking the details sent drops the late count by one, and never says it was sent by the app', () => {
  const before = lateOf(EV);
  expect(before.map((i) => i.id)).toContain(DETAILS_SEND_ID);
  const patch = markDetailsSent(EV, '2026-12-29T17:00:00.000Z');
  const after = lateOf({ ...EV, ...patch });
  expect(after.length).toBe(before.length - 1);
  expect(after.map((i) => i.id)).not.toContain(DETAILS_SEND_ID);
  expect(Object.values(patch.statusBasis)[0]).toMatchObject({ basis: 'host_claim' });   // her word, never green on its own
  const entry = Object.values(patch.sendLedger)[0];
  expect(entry).toMatchObject({ status: 'handed_off', attested: true, channel: 'other' });
});

// A COPY IS NOT A SEND (review, 12/30/2026): the row stays until the details left her hands (sendLedger.wentOut).
test('a copied, failed or still-sending details note keeps the late row; a text, the tick and an accepted email clear it', () => {
  const rowWith = (sendLedger) => lateOf({ ...EV, sendLedger }).some((i) => i.id === DETAILS_SEND_ID);
  const at = '2026-12-29T12:00:00.000Z';
  expect(rowWith(recordHandoff({}, GUEST_BRIEF, 'copy', at))).toBe(true);
  expect(rowWith(recordEmailSend({}, GUEST_BRIEF, 'failed', { at }))).toBe(true);
  expect(rowWith(recordEmailSend({}, GUEST_BRIEF, 'sending', { at }))).toBe(true);
  expect(rowWith(recordHandoff({}, GUEST_BRIEF, 'sms', at))).toBe(false);
  expect(rowWith(markDetailsSent(EV, at).sendLedger)).toBe(false);
  expect(rowWith(recordEmailSend({}, GUEST_BRIEF, 'accepted', { at }))).toBe(false);
});
