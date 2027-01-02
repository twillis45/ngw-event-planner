// ─── THE INVITATION'S DECK LINE (moved out of hostv2 InviteV2, 11/19/2026) ───
// The italic line under the event's name on the guest invite. Moved here so
// the invitation PICTURE in the invite email (lib/inviteCard) prints the SAME
// line as the page: one owner, no copy to drift. Unchanged otherwise.
import { resolveEventIdentity } from './eventIdentityEngine';
import { hostNameFor } from './hostNameFor';
import { occasionHit } from './inviteOccasions';

// Deck line — the celebration copy under the event name. The ordered
// [signal, line] rows now live in lib/inviteOccasions (the one table "Match my
// event" reads too); copy strings unchanged except the new bridal-shower line.
const DECK_DEFAULT = 'It wouldn’t be the same without you';

// HQ-3 re-audit NEW-1: this page used to classify the celebration with its own
// regex over `type + name`, testing /retire/ before /birthday/ — so a compound
// Birthday + Retirement invite silently read retirement-only, bypassing the
// canonical identity every host surface consults. Now the CLASSIFICATION comes
// from the same reader (PC-1's buildExperienceContext → eventIdentity, pure —
// no profile/session, so it's safe on this public page): the event's PRIMARY
// milestone is tried first, then its secondaries, so the identity's own order
// decides the line — not the order of the pairs above. The host's authored
// deckLine still always wins, and the copy strings are untouched.
//
// Degrade, never crash: backend-resolved invites carry only the whitelisted
// PUBLIC_EVENT_FIELDS (name/type among them — enough for the reader), but if
// the canonical reader returns nothing or throws for ANY event, the original
// type+name regex still answers. That fallback also keeps covering free-text
// signals the identity engine has no vocabulary for (a "Crab Feast" living
// only in the event NAME).
export function deckLineFor(event, somber, isPast) {
  if (!event) return '';
  return inviteMessage(event, { somber, past: isPast }).text;
}

// ─── THE HOST'S MESSAGE (owner, 11/24/2026) ──────────────────────────────────
// The line under the name is now the host's message: ONE field (deckLine),
// at most 200 characters, signed "— <first name>" only when she wrote or
// changed it. Empty, it is the suggested line for the event, unsigned. Every
// reader takes it from here: the invite page, the email picture
// (lib/inviteCard) and the written invite (lib/doItForMe).
export const INVITE_MESSAGE_MAX = 200;

/** The line we suggest for this event, whatever the host wrote. */
export function suggestedInviteLine(event) {
  return suggested(event || {});
}

/** { text, signedBy }: what the invite says under the name, and the first
 *  name that signs it ('' when unsigned). */
export function inviteMessage(event, { somber = false, past = false } = {}) {
  if (!event) return { text: '', signedBy: '' };
  // Past events become a recap. HER WORDS WIN (owner, 11/24/2026): when she
  // wrote a message (deckLine differs from our suggestion), a past invite shows
  // it; "A day worth remembering" fills in only when she wrote nothing.
  // Memorials keep their own handling below.
  const explicit = String(event.deckLine || '').trim().slice(0, INVITE_MESSAGE_MAX);
  const hers = !!explicit && !isSuggestion(event, explicit);
  if (past && !somber && !hers) return { text: 'A day worth remembering', signedBy: '' };
  if (explicit) {
    const first = String(hostNameFor(event) || '').trim().split(/\s+/)[0] || '';
    return { text: explicit, signedBy: isSuggestion(event, explicit) ? '' : first };
  }
  if (somber) return { text: 'In loving memory', signedBy: '' };
  return { text: suggested(event), signedBy: '' };
}

// The line we suggest now, or one we used to suggest for this occasion: a host
// who was shown and saved it still has the suggestion, not "her words", so a
// changed suggestion never turns her saved line into a signed message.
function isSuggestion(event, text) {
  if (text === suggested(event)) return true;
  const hit = occasionHit(String(event.type || '') + ' ' + String(event.name || ''), 'line');
  return !!(hit && hit.retired && hit.retired.includes(text));
}

function suggested(event) {
  try {
    // Same derivation experienceContext.js:40-48 performs before handing the result
    // to eventIdentity — reproduced here so the invite reads the identity WITHOUT
    // importing the planning engine. One owner (resolveEventIdentity), same inputs.
    const typeWords = String(event.type || '').toLowerCase().split(/\s+/).filter(Boolean);
    const nameSansType = String(event.name || '').split(/\s+/)
      .filter(w => !typeWords.includes(w.toLowerCase())).join(' ');
    const freeText = [nameSansType, event.secondaryType, event.honoree, event.theme]
      .filter(Boolean).join('. ');
    const id = resolveEventIdentity(event, event.type, 'self', freeText);
    if (id) {
      const labels = [id.primaryEventType, ...(id.secondaryEventTypes || [])].filter(Boolean);
      for (const label of labels) {
        const hit = occasionHit(label, 'line');
        if (hit) return hit.line;
      }
    }
  } catch { /* guest page: fall through to the regex below */ }
  const t = String(event.type || '') + ' ' + String(event.name || '');
  const hit = occasionHit(t, 'line');
  return hit ? hit.line : DECK_DEFAULT;
}
