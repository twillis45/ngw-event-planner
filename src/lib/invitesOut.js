// ─── THE INVITE IS OUT: ONE READER (single-source audit 11/18/2026; Guests
// path audit F-10, owner OK 12/3/2026) ───────────────────────────────────────
// Out when it is recorded as sent, when any guest has answered (an answer
// proves an invite reached them), or when any guest has a delivery record. The
// checklist, the guest sheet's "I already sent it", the Guests path and the
// invite page's "added after your invite went out" all ask this, so the path
// never says "Not sent yet" beside a page that says it went out.
import { rsvpHasResponded } from './rsvp';
import { wasInvited } from './replyNudge';

export function invitesOut(event) {
  if (!event) return false;
  if (event.invitesSentAt) return true;
  const guests = Array.isArray(event.guests) ? event.guests : [];
  return guests.some((g) => g && (rsvpHasResponded(g) || wasInvited(event, g)));
}
