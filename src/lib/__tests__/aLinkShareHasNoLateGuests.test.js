// ─── A SHARED LINK HAS NO LATE GUESTS (live regression R1, 12/3/2026) ───────
// livecheck/25a93656: an invite that went out by "Share the link" (a send
// stamp, no per-guest delivery record), three guests with email or phone, one
// of them a Yes. The path lit "Your invite · Link shared" with "Open your
// invite", while 1 of 3 was already coming. Before #454 it read "✓ Your
// invite", Replies current. Cause: "late" (added after the invite went out)
// was every reachable guest with no delivery record, the Yes included.
// The rule:
//   - a guest who has replied (Yes, Maybe or No) has had the invite;
//   - after a link share with no per-guest record, the whole list had it, and
//     no guest carries the time they were added, so nobody is late;
//   - with per-guest records, late is a reachable guest with no record and no reply.
// guestPath (lateCount) and lateInvite (the invite page's "Invite N new
// guests") read the same list. Made-up names, @example.com, 555-01XX.
import { guestPath, guestPathState } from '../guestPath';
import { lateInvite } from '../guestRows';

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
const path = (ev) => guestPath(guestPathState(ev, { now }), 'Plan for 12');

test('R1: shared by link, one Yes of three: the invite is done and Replies is current', () => {
  const p = path(R1);
  expect(guestPathState(R1, { now }).lateCount).toBe(0);
  expect(p.current).toBe('replies');
  expect(p.steps.find((x) => x.k === 'invite')).toMatchObject({ state: 'done', val: 'Link shared' });
  expect(p.action && p.action.label).not.toBe('Open your invite');
  expect(lateInvite(R1)).toBe(null);
});

test('a Yes or a Maybe is never late, even with per-guest records', () => {
  const ev = { ...base, invitesSentAt: '2026-11-28T11:00:00.000Z', guests: [
    { id: 'g1', name: 'Ada Pine', invitedAt: '2026-11-28T11:00:00.000Z', email: 'ada@example.com' },
    { id: 'g2', name: 'Bo Reed', rsvp: 'Yes', email: 'bo@example.com' },
    { id: 'g3', name: 'Cy Lane', rsvp: 'Maybe', phone: '555-0100' },
  ] };
  expect(guestPathState(ev, { now }).lateCount).toBe(0);
  expect(lateInvite(ev)).toBe(null);
});

test('with per-guest records, a reachable guest with no record and no reply is still late', () => {
  const ev = { ...base, invitesSentAt: '2026-11-28T11:00:00.000Z', guests: [
    { id: 'g1', name: 'Ada Pine', invitedAt: '2026-11-28T11:00:00.000Z', email: 'ada@example.com' },
    { id: 'g2', name: 'Bo Reed', email: 'bo@example.com' },
  ] };
  expect(guestPathState(ev, { now }).lateCount).toBe(1);
  expect(path(ev)).toMatchObject({ current: 'invite' });
  expect(lateInvite(ev)).toMatchObject({ count: 1, label: 'Invite 1 new guest' });
});
