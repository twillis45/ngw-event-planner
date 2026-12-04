// ─── THE GUESTS PATH KEEPS ITS ONE BUTTON (12/3/2026) ───────────────────────
// Since F-10 a reply proves the invite went out (lib/invitesOut). A plan with
// replies, no send stamp and no per-guest record went out another way (the
// link, shared), so every guest had it, the same rule the stamp already gets.
// Before this, that plan lit Replies with nothing to nudge and no one counted
// as unreachable, and the Guests page had no bottom button (UX_12: one action
// per screen; hostv4 guestsShowThePath, theGuestsPageFoldsAway).
import { guestPath, guestPathState } from '../guestPath';

const now = new Date('2026-12-03T12:00:00');
const plan = (guests) => ({
  id: 'e1', type: 'Dinner Party', date: '2099-12-31', guestEstimate: 12, guestMode: 'list',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', rsvpDeadline: '2099-12-20', guests,
});
const action = (ev) => { const p = guestPath(guestPathState(ev, { now }), 'Plan for 12'); return { step: p.current, label: p.action && p.action.label }; };

test('replies came in by the link, and those still out have no phone or email: add how to reach them', () => {
  const ev = plan([
    { id: 'g1', name: 'Ada Pine', rsvp: 'Yes' }, { id: 'g2', name: 'Bo Reed', rsvp: 'Yes' },
    { id: 'g3', name: 'Cy Lane', rsvp: '' }, { id: 'g4', name: 'Di Moss', rsvp: '' },
  ]);
  const s = guestPathState(ev, { now });
  expect(s.sent).toBe(true);
  expect(s.noReach).toBe(2);
  expect(action(ev)).toEqual({ step: 'replies', label: 'Add how to reach them' });
});

// R1 (12/3/2026): after a link share with no per-guest record the whole list
// had it, so nobody is late and Replies is current. The owner's call (12/3,
// "Texts now, email later"): a shared-link guest with a phone is nudged by
// text; Bo, with only an email, is not emailed (lib/replyNudge linkEmailOnly).
test('replies came in by the link, and those still out can be reached: Replies is current, nobody is late, the phone is nudged', () => {
  const ev = plan([
    { id: 'g1', name: 'Ada Pine', rsvp: 'Yes' },
    { id: 'g2', name: 'Bo Reed', rsvp: '', email: 'bo@example.com' },
    { id: 'g3', name: 'Cy Lane', rsvp: '', phone: '555-0101' },
  ]);
  expect(guestPathState(ev, { now }).lateCount).toBe(0);
  expect(action(ev)).toEqual({ step: 'replies', label: 'Nudge the one you can reach' });
});

test('NEGATIVE CONTROL: nothing sent and no replies: the invite step, as before', () => {
  const ev = plan([{ id: 'g1', name: 'Ada Pine', rsvp: '' }, { id: 'g2', name: 'Bo Reed', rsvp: '' }]);
  expect(action(ev)).toEqual({ step: 'invite', label: 'Open your invite' });
});
