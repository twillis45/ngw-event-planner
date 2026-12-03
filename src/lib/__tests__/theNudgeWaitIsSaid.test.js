// ─── THE NUDGE'S WAIT IS SAID (owner OK 12/3/2026, recommendation 2a) ────────
// Everyone still out was nudged in the last 3 days (lib/replyNudge
// NUDGE_GAP_DAYS), so Replies had nothing to offer and the Guests page had no
// bottom action. It now says the wait: "Nudged 4 on Tue. You can nudge again
// Fri." A line, not a button. Made-up names, @example.com.
import { nudgeRecipients, nudgeWaitLine } from '../replyNudge';
import { guestPath, guestPathState } from '../guestPath';

const now = new Date(2026, 11, 3, 12);                       // Thu Dec 3, local noon
const sent = new Date(2026, 10, 25, 10).toISOString();
const tue = new Date(2026, 11, 1, 10).toISOString();         // Tue Dec 1
const g = (id, name, extra) => ({ id, name, email: id + '@example.com', invitedAt: sent, ...extra });
const plan = (guests) => ({ id: 'w1', type: 'Dinner Party', date: '2099-12-31', guestEstimate: 12, guestMode: 'list',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', rsvpDeadline: '2099-12-20', invitesSentAt: sent, guests });
const ALL_NUDGED = plan([g('a', 'Ada Pine', { rsvp: 'Yes' }), ...['Bo Reed', 'Cy Lane', 'Di Moss', 'Ed Park'].map((n, i) => g('n' + i, n, { nudgedAt: tue }))]);

test('everyone still out was nudged on Tuesday: the line names how many, when, and when again', () => {
  expect(nudgeWaitLine(nudgeRecipients(ALL_NUDGED, now), now)).toBe('Nudged 4 on Tue. You can nudge again Fri.');
});

test('the Guests path says it in place of a button', () => {
  const p = guestPath(guestPathState(ALL_NUDGED, { now }), '');
  expect(p.current).toBe('replies');
  expect(p.action).toEqual({ step: 'replies', kind: 'wait', label: 'Nudged 4 on Tue. You can nudge again Fri.' });
});

test('NEGATIVE CONTROL: someone can be nudged today: the nudge, not the wait', () => {
  const ev = plan([...ALL_NUDGED.guests, g('f', 'Flo Hart')]);
  expect(nudgeWaitLine(nudgeRecipients(ev, now), now)).toBe(null);
  expect(guestPath(guestPathState(ev, { now }), '').action.label).toBe('Nudge the one you can reach');
});
