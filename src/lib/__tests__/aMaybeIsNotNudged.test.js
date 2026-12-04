// ─── A MAYBE IS NOT NUDGED (owner ruling, 12/3/2026, about 4:40 PM EST) ─────
// "Maybes are NOT nudged; keep the current rule": a Maybe is a reply
// (lib/rsvp rsvpHasResponded), so the nudge, by email or by text, and the
// shared-link nudge, reaches only guests who have not answered at all.
// Made-up names, @example.com, 555-01XX.
import { nudgeRecipients, nudgeCount } from '../replyNudge';
import { guestPath, guestPathState } from '../guestPath';

const now = new Date('2026-12-03T12:00:00');
const base = {
  id: 'm1', type: 'Dinner Party', date: '2099-12-31', guestEstimate: 12, guestMode: 'list',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', rsvpDeadline: '2099-12-20',
};
const sent = '2026-11-28T11:00:00.000Z';
const ids = (r) => [...r.email, ...r.text, ...r.unreachable, ...(r.linkEmailOnly || [])].map((g) => g.id);

test('emailed invites: a Maybe with an email or a phone is never in the nudge', () => {
  const ev = { ...base, invitesSentAt: sent, guests: [
    { id: 'm-email', name: 'Ada Pine', rsvp: 'Maybe', email: 'ada@example.com', invitedAt: sent },
    { id: 'm-phone', name: 'Bo Reed', rsvp: 'maybe', phone: '555-0101', invitedAt: sent },
    { id: 'none', name: 'Cy Lane', email: 'cy@example.com', invitedAt: sent },
  ] };
  const r = nudgeRecipients(ev, now);
  expect(ids(r)).toEqual(['none']);
  expect(r.answered).toBe(2);
});

test('shared by link: a Maybe with a phone is never texted', () => {
  const ev = { ...base, invitesSentAt: sent, invitesSentVia: 'link', guests: [
    { id: 'm-phone', name: 'Bo Reed', rsvp: 'Maybe', phone: '555-0101' },
    { id: 'none', name: 'Cy Lane', phone: '555-0102' },
  ] };
  expect(ids(nudgeRecipients(ev, now))).toEqual(['none']);
});

test('only Maybes still out: nothing to nudge, and the button never offers one', () => {
  const ev = { ...base, invitesSentAt: sent, guests: [
    { id: 'y', name: 'Ada Pine', rsvp: 'Yes', email: 'ada@example.com', invitedAt: sent },
    { id: 'm', name: 'Bo Reed', rsvp: 'Maybe', email: 'bo@example.com', invitedAt: sent },
  ] };
  expect(nudgeCount(nudgeRecipients(ev, now))).toBe(0);
  const a = guestPath(guestPathState(ev, { now }), '').action;
  expect(a && /nudge/i.test(a.label)).toBeFalsy();
});
