// ─── THE INVITATION'S DECK LINE (moved out of hostv2 InviteV2, 11/19/2026) ───
// The italic line under the event's name on the guest invite. Moved here so
// the invitation PICTURE in the invite email (lib/inviteCard) prints the SAME
// line as the page: one owner, no copy to drift. Unchanged otherwise.
import { resolveEventIdentity } from './eventIdentityEngine';
import { hostNameFor } from './hostNameFor';

// Deck line — the celebration copy under the event name (the original's
// DECK_BY_VOICE concept, scoped to what V2 can honestly claim). Ordered
// [signal, line] pairs; copy strings unchanged since the remake shipped.
const DECK_LINES = [
  [/crab|crawfish|low.?country|fish\s*fry|cook.?out|bbq|barbecue/i, 'Good food, good people'],
  [/retire/i, 'A career worth celebrating'],
  // More specific birthdays and reveals come BEFORE the generic /birthday/
  // and /baby|shower/ below, so "Sweet 16", a child's birthday and a gender
  // reveal each read as themselves, not as "Another year" or "Something
  // wonderful" (12/9/2026: these used to fall to the default line).
  [/sweet\s*(16|sixteen)/i, 'Sixteen, and worth a proper party'],
  [/quincea|quince\b/i, 'Fifteen years, and a celebration to match'],
  [/gender\s*reveal/i, 'One big reveal, best shared with you'],
  // Needs the word AFTER it too: a bare /kids|children/ matched "Children's Hospital
  // Gala" and "kids welcome" in any name, giving a gala a child's-birthday line.
  [/\b(kid|child)(ren)?['’]?s?\s+(birthday|party|bash)|\b(1st|first)\s+birthday/i, 'A little one’s big day'],
  [/birthday/i, 'Another year, celebrated right'],
  [/graduat/i, 'They did the work — come cheer'],
  [/baby|shower/i, 'Something wonderful is coming'],
  [/wedding|anniversary/i, 'Two names, one day'],
  [/engagement/i, 'They said yes — come celebrate'],
  [/vow\s*renewal/i, 'Still choosing each other — come celebrate'],
  [/elope/i, 'Married, and ready to celebrate with you'],
  [/reunion/i, 'It’s been too long — come catch up'],
  [/bachelor/i, 'Celebrating before the big day'],
  [/house.?warming/i, 'Come see the new place'],
  [/friendsgiving|thanksgiving/i, 'Come grateful, come hungry'],
  [/halloween/i, 'Come in the Halloween spirit'],
  [/new\s*year/i, 'Ring in the new year together'],
  [/kwanzaa/i, 'Gather together and celebrate the season'],
  [/juneteenth/i, 'Come together and celebrate Juneteenth'],
];
// Occasions that are a KIND OF GATHERING, not a milestone (a brunch can be for
// a birthday; a game night for a retirement). They are tried only after every
// pair above has missed, so a "Birthday Brunch" still reads as a birthday and
// the identity's primary/secondary order is never overridden by a wrapper.
const DECK_LINES_GATHERING = [
  [/holiday/i, 'The season is better together'],
  [/game\s*night/i, 'Come ready to play'],
  [/watch\s*party/i, 'Better watched together'],
  [/brunch/i, 'Come hungry, stay a while'],
  [/day\s*party/i, 'Come spend the day'],
  [/sunday\s*dinner/i, 'Pull up a chair'],
];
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
  const hers = !!explicit && explicit !== suggested(event);
  if (past && !somber && !hers) return { text: 'A day worth remembering', signedBy: '' };
  if (explicit) {
    const first = String(hostNameFor(event) || '').trim().split(/\s+/)[0] || '';
    return { text: explicit, signedBy: explicit === suggested(event) ? '' : first };
  }
  if (somber) return { text: 'In loving memory', signedBy: '' };
  return { text: suggested(event), signedBy: '' };
}

// The identity's labels, primary first, then secondaries. Same derivation
// experienceContext.js:40-48 performs before handing the result to
// eventIdentity — reproduced here so the invite reads the identity WITHOUT
// importing the planning engine. One owner (resolveEventIdentity), same inputs.
// Never throws: a guest page degrades to the regex fallbacks below.
function identityLabels(event) {
  try {
    const typeWords = String(event.type || '').toLowerCase().split(/\s+/).filter(Boolean);
    const nameSansType = String(event.name || '').split(/\s+/)
      .filter(w => !typeWords.includes(w.toLowerCase())).join(' ');
    const freeText = [nameSansType, event.secondaryType, event.honoree, event.theme]
      .filter(Boolean).join('. ');
    const id = resolveEventIdentity(event, event.type, 'self', freeText);
    return id ? [id.primaryEventType, ...(id.secondaryEventTypes || [])].filter(Boolean) : [];
  } catch { return []; }
}

function lineFrom(pairs, event, t) {
  for (const label of identityLabels(event)) {
    const hit = pairs.find(([re]) => re.test(String(label)));
    if (hit) return hit[1];
  }
  const hit = pairs.find(([re]) => re.test(t));
  return hit ? hit[1] : '';
}

function suggested(event) {
  const t = String(event.type || '') + ' ' + String(event.name || '');
  return lineFrom(DECK_LINES, event, t) || lineFrom(DECK_LINES_GATHERING, event, t) || DECK_DEFAULT;
}
