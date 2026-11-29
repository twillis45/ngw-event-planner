// SENT ANOTHER WAY STILL HAS A NEXT STEP (live-check session, 11/29/2026, on
// d6ed2ee8): after "I already sent it another way", guests with no email or
// phone who hadn't replied had no next step. Replies read "1 of 3" but showed
// no chevron and no button: the path counts a shared invite as reaching the
// whole list, while the nudge list only counted guests with a per-guest record,
// so "Add how to reach them" never appeared. Both now read "who had it" the
// same way. Made-up names.
import { guestPathState, guestPath } from '../guestPath';

const NOW = new Date(2026, 10, 29, 12);
const EV = {
  id: 'sw-1', date: '2026-12-17', guestMode: 'list', guestEstimate: 3, guestCountSource: 'host',
  plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: '2026-12-10',
  invitesSentAt: '2026-11-28T15:00:00.000Z',                       // sent another way: no per-guest record
  guests: [
    { id: 'g1', name: 'Rosa Lane', rsvp: 'Yes' },
    { id: 'g2', name: 'Theo Park' },
    { id: 'g3', name: 'Ida Moss' },
  ],
};

test('the two who have not replied, with no way to reach them, get "Add how to reach them"', () => {
  const s = guestPathState(EV, { now: NOW });
  expect([s.replied, s.invited]).toEqual([1, 3]);
  expect(s.noReach).toBe(2);
  expect(guestPath(s).action).toEqual({ step: 'replies', kind: 'reach', label: 'Add how to reach them' });
});

test('a per-guest invite record still decides who had it', () => {
  const ev = { ...EV, guests: [{ ...EV.guests[0], invitedAt: '2026-11-28T15:00:00.000Z' }, { ...EV.guests[1], invitedAt: '2026-11-28T15:00:00.000Z' }, EV.guests[2]] };
  expect(guestPathState(ev, { now: NOW }).noReach).toBe(1);        // Ida never had it
});

// THE BUTTON OPENS THE GUEST IT COUNTED (live-check session, 11/29/2026, on
// bbf8c94b): pressing "Add how to reach them" threw. The count came from the
// shared-invite rule, but the press opened the nudge list's first unreachable
// guest, and that list is empty when nobody had a per-guest record. One list,
// read by both.
test('the guests counted are the ones the button opens, in list order', () => {
  expect(guestPathState(EV, { now: NOW }).noReachIds).toEqual(['g2', 'g3']);
  const ev = { ...EV, guests: [{ ...EV.guests[1], invitedAt: '2026-11-28T15:00:00.000Z' }, EV.guests[2]] };
  expect(guestPathState(ev, { now: NOW }).noReachIds).toEqual(['g2']);
});
