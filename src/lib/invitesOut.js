// ─── THE INVITE IS OUT: ONE READER (single-source audit 11/18/2026; Guests
// path audit F-10, owner OK 12/3/2026) ───────────────────────────────────────
// Out when it is recorded as sent, when any guest has answered (an answer
// proves an invite reached them), or when any guest has a delivery record. The
// checklist, the guest sheet's "I already sent it", the Guests path and the
// invite page's "added after your invite went out" all ask this, so the path
// never says "Not sent yet" beside a page that says it went out.
import { rsvpHasResponded, rsvpState } from './rsvp';
import { wasInvited } from './replyNudge';
import { inviteRecipients } from './inviteBatch';
import { guestToldMap, isTold } from './guestTold';

export function invitesOut(event) {
  if (!event) return false;
  if (event.invitesSentAt) return true;
  const guests = Array.isArray(event.guests) ? event.guests : [];
  return guests.some((g) => g && (rsvpHasResponded(g) || wasInvited(event, g)));
}

/**
 * Has anyone who may still be coming got the details (lib/lateChange)? The app's send, a guest she says she told, or a
 * reply that is not a No. A per-guest stamp is not read: it is only ever written together with invitesSentAt
 * (inviteSend.invitesReachedEdit), and taken back with it.
 */
export function inviteHeard(event) {
  if (!event) return false;
  if (event.invitesSentAt) return true;
  const told = guestToldMap(event);
  return (Array.isArray(event.guests) ? event.guests : []).some((g) => g && rsvpState(g) !== 'no' && (rsvpHasResponded(g) || (g.id != null && isTold(told, g.id))));
}

/**
 * The guests added after the invite went out, as inviteRecipients lists them
 * ({ email, text, ... }), or null when there are none to find (R1, 12/3/2026):
 *   - a guest who has replied (Yes, Maybe or No) has had the invite;
 *   - with per-guest records for the base list, late is a guest with no record
 *     and no reply;
 *   - after a link share or a marked send there is no such record, the whole
 *     list had it, and nobody is late EXCEPT a guest who had no email or phone
 *     then and has one now: the guest carries `contactAddedAt` (lib/contactAdded,
 *     stamped when the contact was added, never backfilled), no reply, no record.
 * The Guests path (lateCount) and the invite page (lateInvite) read this one list.
 */
export function lateRecipients(event) {
  if (!invitesOut(event)) return null;
  const guests = Array.isArray(event.guests) ? event.guests : [];
  const told = guestToldMap(event);
  // A record on a guest who was not stamped is the base list's delivery record.
  // A record only on stamped guests is the late send itself; it must not make
  // the rest of a shared-link list late.
  const baseRecords = guests.some((g) => g && !g.contactAddedAt && wasInvited(event, g));
  const pool = baseRecords ? guests : guests.filter((g) => g && g.contactAddedAt);
  const open = pool.filter((g) => g && !rsvpHasResponded(g));
  if (!baseRecords && !open.some((g) => !wasInvited(event, g))) return null;
  return inviteRecipients(open, told);
}

/** WHO WAS ASKED (H6, audit batch 9): the guests who may still come and have had the invite; nobody before it goes
 *  out. "Haven't said" is only ever counted over these. */
export function guestsAsked(event) {
  if (!invitesOut(event)) return [];
  const late = lateRecipients(event);
  const not = new Set(late ? [...late.email, ...late.text, ...late.unreachable, ...late.noContact].map((w) => w.id) : []);
  return (Array.isArray(event.guests) ? event.guests : []).filter((g) => g && g.rsvp !== 'No' && !not.has(g.id));
}

/**
 * WHO THE INVITE GOES TO, ONE CHOICE (12/18/2026). When the page says "Invite N new
 * guests" (lateInvite, which reads lateRecipients) it is those guests only; the first
 * send is the whole list, inviteRecipients as ever. The guests kit's send sheet and the
 * old invite sheet (?guests=old, ?parts=old) both call this, so neither re-invites a
 * guest who already had the link.
 */
export function sendRecipients(event) {
  const late = lateRecipients(event);
  if (late && late.email.length + late.text.length > 0) return late;
  return inviteRecipients(event && event.guests, guestToldMap(event));
}
