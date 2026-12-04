// ─── THE INVITE IS OUT: ONE READER (single-source audit 11/18/2026; Guests
// path audit F-10, owner OK 12/3/2026) ───────────────────────────────────────
// Out when it is recorded as sent, when any guest has answered (an answer
// proves an invite reached them), or when any guest has a delivery record. The
// checklist, the guest sheet's "I already sent it", the Guests path and the
// invite page's "added after your invite went out" all ask this, so the path
// never says "Not sent yet" beside a page that says it went out.
import { rsvpHasResponded } from './rsvp';
import { wasInvited } from './replyNudge';
import { inviteRecipients } from './inviteBatch';
import { guestToldMap } from './guestTold';

export function invitesOut(event) {
  if (!event) return false;
  if (event.invitesSentAt) return true;
  const guests = Array.isArray(event.guests) ? event.guests : [];
  return guests.some((g) => g && (rsvpHasResponded(g) || wasInvited(event, g)));
}

/**
 * The guests added after the invite went out, as inviteRecipients lists them
 * ({ email, text, ... }), or null when there are none to find (R1, 12/3/2026):
 *   - a guest who has replied (Yes, Maybe or No) has had the invite;
 *   - after a link share with no per-guest record, the whole list had it, and
 *     no guest carries the time they were added, so nobody is late;
 *   - with per-guest records, late is a guest with no record and no reply.
 * The Guests path (lateCount) and the invite page (lateInvite) read this one list.
 */
export function lateRecipients(event) {
  if (!invitesOut(event)) return null;
  const guests = Array.isArray(event.guests) ? event.guests : [];
  if (!guests.some((g) => g && wasInvited(event, g))) return null;
  return inviteRecipients(guests.filter((g) => g && !rsvpHasResponded(g)), guestToldMap(event));
}
