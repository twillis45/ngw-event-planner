// ─── A SHARED-LINK GUEST IS NUDGED BY TEXT, NOT EMAIL (owner, 12/3/2026) ────
// After R1 a plan shared by link (a send stamp or a reply, no per-guest
// record) lit Replies with no button: the nudge reached only guests with a
// per-guest record. The owner chose "Texts now, email later":
//   - a guest who only got the host's shared link, hasn't replied and has a
//     phone is in the nudge by text (the host's own Messages app);
//   - the app's email never goes to a shared-link guest until the attorney
//     answers who the sender is (ATTORNEY_PACKET_2026-12 Q10): one with only
//     an email is listed apart (`linkEmailOnly`) and needs a phone;
//   - a guest emailed the invite through the app is nudged as before.
// Made-up names, @example.com, 555-01XX.
import { nudgeRecipients, nudgeCount } from '../replyNudge';
import { guestPath, guestPathState } from '../guestPath';

const now = new Date('2026-12-03T12:00:00');
const base = {
  id: 'r1', type: 'Dinner Party', date: '2099-12-31', guestEstimate: 12, guestMode: 'list',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', rsvpDeadline: '2099-12-20',
};
const R1 = {
  ...base, invitesSentAt: '2026-11-28T11:00:00.000Z', invitesSentVia: 'link',
  guests: [
    { id: 'g1', name: 'Ada Pine', rsvp: 'Yes', email: 'ada@example.com' },
    { id: 'g2', name: 'Bo Reed', email: 'bo@example.com' },
    { id: 'g3', name: 'Cy Lane', phone: '555-0100' },
  ],
};
const ids = (list) => (list || []).map((g) => g.id);
const action = (ev) => { const p = guestPath(guestPathState(ev, { now }), 'Plan for 12'); return { step: p.current, label: p.action && p.action.label }; };

test('R1: the guest with a phone is texted; the one with only an email is not emailed', () => {
  const r = nudgeRecipients(R1, now);
  expect(ids(r.text)).toEqual(['g3']);
  expect(ids(r.email)).toEqual([]);
  expect(ids(r.linkEmailOnly)).toEqual(['g2']);
  expect({ invited: r.invited, answered: r.answered }).toEqual({ invited: 3, answered: 1 });
  expect(nudgeCount(r)).toBe(1);
  expect(action(R1)).toEqual({ step: 'replies', label: 'Nudge the one you can reach' });
});

test('a shared-link guest with an email and a phone is texted, never emailed', () => {
  const ev = { ...R1, guests: [R1.guests[0], { id: 'g2', name: 'Bo Reed', email: 'bo@example.com', phone: '555-0101' }] };
  const r = nudgeRecipients(ev, now);
  expect(ids(r.text)).toEqual(['g2']);
  expect(ids(r.email)).toEqual([]);
});

test('shared by link with no stamp, out by a reply: the same rule', () => {
  const ev = { ...base, guests: R1.guests };
  const r = nudgeRecipients(ev, now);
  expect(ids(r.text)).toEqual(['g3']);
  expect(ids(r.email)).toEqual([]);
});

test('only email-only guests still out: add a phone to reach them, and the button opens one of them', () => {
  const ev = { ...R1, guests: [R1.guests[0], R1.guests[1]] };
  const s = guestPathState(ev, { now });
  expect(s.toNudge).toBe(0);
  expect(s.noReachIds).toEqual(['g2']);
  expect(action(ev)).toEqual({ step: 'replies', label: 'Add how to reach them' });
});

test('NEGATIVE CONTROL: a guest emailed the invite through the app is nudged by email, as before', () => {
  const ev = { ...base, invitesSentAt: '2026-11-28T11:00:00.000Z', invitesSentVia: 'email', guests: [
    { id: 'g1', name: 'Ada Pine', rsvp: 'Yes', email: 'ada@example.com', invitedAt: '2026-11-28T11:00:00.000Z' },
    { id: 'g2', name: 'Bo Reed', email: 'bo@example.com', invitedAt: '2026-11-28T11:00:00.000Z' },
  ] };
  const r = nudgeRecipients(ev, now);
  expect(ids(r.email)).toEqual(['g2']);
  expect(ids(r.linkEmailOnly)).toEqual([]);
});

test('NEGATIVE CONTROL: nothing out yet, nobody is nudged', () => {
  const ev = { ...base, guests: [{ id: 'g2', name: 'Bo Reed', email: 'bo@example.com' }, { id: 'g3', name: 'Cy Lane', phone: '555-0100' }] };
  expect(nudgeCount(nudgeRecipients(ev, now))).toBe(0);
});
