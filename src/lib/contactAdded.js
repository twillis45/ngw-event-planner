// ─── A CONTACT ADDED AFTER THE INVITE WENT OUT (owner report 12/18/2026) ─────
// After a link share or "I sent it myself" there are no per-guest records, so
// nobody was ever late (R1, 12/3/2026). One case is knowable: a guest with no
// email or phone when the invite went out, who has one now. The writer stamps
// that moment on the guest, `contactAddedAt` (ISO), and lib/invitesOut
// lateRecipients reads it. Never backfilled: a guest without the stamp behaves
// exactly as before. lib/guestEdits (guestFieldEdit, guestsFieldEdit) is the
// one writer of a guest's contact; both call this.
import { isMalformedEmail } from './contactFormat';
import { invitesOut } from './invitesOut';

const digitsOf = (p) => String(p || '').replace(/\D/g, '');

/** A usable way to reach a guest: the same test lib/inviteBatch inviteRecipients uses. */
export function hasUsableContact(g) {
  if (!g) return false;
  const email = String(g.email || '').trim();
  return (!!email && !isMalformedEmail(email)) || digitsOf(g.phone).length >= 7;
}

/**
 * `after` (the roster a write produced), with `contactAddedAt` set on each guest
 * who had no usable contact in `before` and has one now, while the invite is
 * out and the guest has no stamp yet. Same guests, same order; `after` itself
 * when nothing needs stamping.
 */
export function stampContactAdded(event, before, after, nowIso) {
  const next = Array.isArray(after) ? after : [];
  if (!invitesOut(event)) return after;
  const was = new Map((Array.isArray(before) ? before : []).filter(Boolean).map((g) => [g.id, g]));
  let changed = false;
  const out = next.map((g) => {
    if (!g || g.contactAddedAt || !hasUsableContact(g)) return g;
    const prev = was.get(g.id);
    if (!prev || hasUsableContact(prev)) return g;
    changed = true;
    return { ...g, contactAddedAt: nowIso || new Date().toISOString() };
  });
  return changed ? out : after;
}
