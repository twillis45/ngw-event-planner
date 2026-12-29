// REMIND (DEV-12..15, owner 12/28/2026 "do the recommended"): a time moved after the fact reaches the calendar
// subscription and the guests who only get texts. Synthetic data only.
import { withCalendarFeed, dayReminders, REMIND_LEAD_MIN } from '../planCalendar';
import {
  withToldFacts, lateChange, lateChangeRecipients, lateChangeText, changeTextedEdit, isChangeTexted, allToldEdit,
} from '../lateChange';
import { textMessageBody, TEXT_BACK_LINE, JUST_TEXT_BACK_LINE } from '../inviteMessageDraft';
import { smsHref } from '../inviteBatch';
import { draftInvite, inviteVoicesFor } from '../doItForMe';
import { duplicateEvent } from '../duplicateEvent';
import { sameEventContent } from '../api/events';
import { RECOMPUTED } from '../planCompare';

const BASE = {
  id: 'ev1', name: 'Ana’s 40th', type: 'Birthday', date: '2027-03-06', startTime: '16:00', startTimeSource: 'host',
  venue: 'Pine Hall', venueCity: 'Bowie', venueState: 'MD', host: 'Vida',
  ros: [{ id: 'r1', time: '15:00', segment: 'Set the tables' }],
  vendors: [{ id: 'v1', name: 'Harvest Table', arrivalTime: '14:30', status: 'Booked' }],
  guests: [
    { id: 'g1', name: 'Ana Ruiz', phone: '301-555-0101', invitedAt: '2027-01-02T10:00:00Z' },
    { id: 'g2', name: 'Ben Ode', email: 'ben@example.com', invitedAt: '2027-01-02T10:00:00Z' },
    { id: 'g3', name: 'Cal No', phone: '301-555-0103', rsvp: 'No', invitedAt: '2027-01-02T10:00:00Z' },
  ],
  invitesSentAt: '2027-01-02T10:00:00Z',
};
const after = (ev, patch) => ({ ...ev, ...withToldFacts(ev, patch) });

describe('the day-of times are in the calendar subscription', () => {
  test('every reminder row is in the feed, with its time and lead, only while the subscription is on', () => {
    const on = withCalendarFeed({ ...BASE, calendarCode: 'c'.repeat(30) });
    const rows = dayReminders(BASE);
    expect(rows.length).toBeGreaterThanOrEqual(3);
    expect(on.calendarDay).toEqual(rows.map((r) => ({ id: r.id, date: r.date, start: r.time, label: r.label, lead: REMIND_LEAD_MIN })));
    expect(withCalendarFeed(BASE).calendarDay).toBeUndefined();
    expect(withCalendarFeed({ ...on, calendarCode: null }).calendarDay).toBeUndefined();
  });
  test('a changed time is a changed row under the same id', () => {
    const code = 'c'.repeat(30);
    const a = withCalendarFeed({ ...BASE, calendarCode: code });
    const b = withCalendarFeed({ ...a, ros: [{ id: 'r1', time: '15:30', segment: 'Set the tables' }] });
    const row = (d) => d.calendarDay.find((x) => x.id === 'ros-r1');
    expect([row(a).start, row(b).start]).toEqual(['15:00', '15:30']);
  });
  test('the list is derived: it never counts as a different copy of the plan', () => {
    expect(RECOMPUTED).toContain('calendarDay');
    expect(sameEventContent({ a: 1, calendarDay: [1] }, { a: 1 })).toBe(true);
  });
});

describe('a late change', () => {
  test.each([
    ['day', { date: '2027-03-13' }],
    ['time', { startTime: '18:00' }],
    ['place', { venue: 'Oak Room' }],
  ])('of the %s after the invites went out is flagged, whatever wrote it', (word, patch) => {
    expect(lateChange(BASE)).toBeNull();
    const ev = after(BASE, patch);
    expect(lateChange(ev).words).toEqual([word]);
    expect(lateChange(ev).line).toContain(word);
  });
  test('nothing is flagged before the invites go out, for another field, or once it is put back', () => {
    const unsent = { ...BASE, invitesSentAt: null };
    expect(lateChange(after(unsent, { date: '2027-03-13' }))).toBeNull();
    expect(after(BASE, { notes: 'x' }).guestsToldFacts).toBeUndefined();
    const moved = after(BASE, { date: '2027-03-13' });
    expect(lateChange(after(moved, { date: BASE.date }))).toBeNull();
  });
  test('a second change still compares with what guests were told; a fresh first send starts over', () => {
    const twice = after(after(BASE, { date: '2027-03-13' }), { startTime: '18:00' });
    expect(lateChange(twice).words).toEqual(['day', 'time']);
    const unsent = { ...twice, invitesSentAt: null };
    expect(lateChange(after(unsent, { invitesSentAt: '2027-02-01T00:00:00Z' }))).toBeNull();
  });
  test('the text list is the invited guests with a phone who have not said no; the rest are named', () => {
    const r = lateChangeRecipients(after(BASE, { date: '2027-03-13' }));
    expect(r.text.map((g) => g.id)).toEqual(['g1']);
    expect(r.noPhone.map((g) => g.id)).toEqual(['g2']);
  });
  test('the text carries the new day, time, place and the text-back line', () => {
    const body = lateChangeText(after(BASE, { date: '2027-03-13', startTime: '18:00' }), { name: 'Vida' });
    ['there\'s a change to', 'Saturday, March 13', '6:00 PM', 'Pine Hall', 'Can you still make it? ' + JUST_TEXT_BACK_LINE, 'Vida'].forEach((s) => expect(body).toContain(s));
    expect(body).not.toContain(TEXT_BACK_LINE);
  });
  test('the change text reads as a sentence with a name to greet and without one', () => {
    const body = lateChangeText(after(BASE, { date: '2027-03-13' }), { name: 'Vida' });
    expect(decodeURIComponent(smsHref({ name: 'Rosa Lane', phone: '703-555-0101' }, body))).toContain('Hi Rosa, there\'s a change to');
    expect(decodeURIComponent(smsHref({ name: '', phone: '703-555-0101' }, body))).toContain('body=There\'s a change to');
  });
  test('an invite text with no reply link says "Just text me back." above her name', () => {
    const text = textMessageBody('Come by Saturday.\n\n- Vida', '', 'Vida');
    expect(text).toBe('Come by Saturday.\n\n' + JUST_TEXT_BACK_LINE + '\n- Vida');
    expect(textMessageBody(text, '', 'Vida')).toBe(text);
  });
  test('a dash list is not a signature: the line goes at the end, never inside the list', () => {
    const list = 'Come hungry.\n- bring wine\n- bring bread';
    expect(textMessageBody(list, '', 'Vida')).toBe(list + '\n\n' + JUST_TEXT_BACK_LINE);
    expect(textMessageBody(list, '')).toBe(list + '\n\n' + JUST_TEXT_BACK_LINE);
  });
  test('a time put back as the picker writes it is not a change', () => {
    const typed = { ...BASE, startTime: '3:00 PM' };
    const back = after(after(typed, { startTime: '16:00' }), { startTime: '15:00' });
    expect(lateChange(back)).toBeNull();
    expect(lateChange(after(typed, { startTime: '16:00' })).words).toEqual(['time']);
  });
  test('marking a guest told sticks for this change only, and can be undone; "all know" clears it', () => {
    let ev = after(BASE, { date: '2027-03-13' });
    const ed = changeTextedEdit(ev, ev.guests[0], '2027-02-01T00:00:00Z');
    const marked = { ...ev, ...ed.patch };
    expect(isChangeTexted(marked, ev.guests[0])).toBe(true);
    expect(isChangeTexted({ ...marked, ...ed.undo(marked) }, ev.guests[0])).toBe(false);
    expect(isChangeTexted(after(marked, { startTime: '18:00' }), ev.guests[0])).toBe(false);
    expect(lateChange({ ...marked, ...allToldEdit().patch })).toBeNull();
  });
  test('a copy of the plan carries no record', () => {
    expect(duplicateEvent(after(BASE, { date: '2027-03-13' }), { id: 'x' }).guestsToldFacts).toBeUndefined();
  });
});

describe('every text invite', () => {
  test('carries the day, time, place and the text-back line in every voice, once', () => {
    for (const voice of inviteVoicesFor(BASE)) {
      const d = draftInvite(BASE, { name: 'Vida' }, { voice, rsvpUrl: 'https://example.com/?rsvp=abc' });
      const text = textMessageBody([d.subject, d.body].join('\n\n'), d.subject);
      ['Saturday, March 6', '4:00 PM', 'Pine Hall', 'https://example.com/?rsvp=abc', TEXT_BACK_LINE].forEach((s) => expect(text).toContain(s));
      expect(textMessageBody(text, d.subject)).toBe(text);
    }
  });
});
