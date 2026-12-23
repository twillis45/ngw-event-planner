// A LEAF, on purpose: what a GUEST'S invitation reads about the stay (the stay line, the photo list, and the
// host-booked-rental / pair-trip / room-block gates behind it), moved out of lodgingIntel.js (the 3,000-line lodging engine,
// which reaches the playbook corpus) so the invite never downloads it (guestPayloadGate.spec.mjs,
// hostv2/test/inviteStaysLight.test.mjs). lodgingIntel.js imports and re-exports every name here, so there is one definition.
// Import only light modules (stayTypes, destLodgingOptions, tripCopy are leaves).
import { kitchenFromLodgingPick } from './destLodgingOptions';
import { stayType } from './stayTypes';

// Every https photo the host pasted for one option, in order, deduped. Accepts
// an array (`photos`), the legacy single `photoUrl`, or one string holding
// several links — hosts paste in bulk and a comma is not a URL delimiter they
// think about.
export const HTTPS = /^https:\/\//i;

export function lodgingPlatformFor(url) {
  try {
    const h = new URL(String(url || '')).hostname.toLowerCase();
    // abnb.me is Airbnb's OWN share domain — what the mobile app's Share button
    // produces. Recognising it here rather than only at the URL gate matters:
    // this is the one accessor that answers "which platform is this", and
    // `kitchenSignal` reads it to infer a whole-home kitchen from an Airbnb
    // link. A short link classified as 'other' therefore lost the kitchen
    // inference too, silently — one gap, two consequences.
    // Anchored with `$` so abnb.me.evil.com is not Airbnb.
    if (/(^|\.)airbnb\./.test(h) || /(^|\.)abnb\.me$/.test(h)) return 'airbnb';
    if (/(^|\.)vrbo\.com$/.test(h) || /(^|\.)homeaway\./.test(h)) return 'vrbo';
    if (/(^|\.)booking\.com$/.test(h)) return 'booking';
    return h ? 'other' : null;
  } catch { return null; }
}

export function photoList(raw) {
  const o = raw || {};
  const bag = [];
  const push = (v) => {
    String(v == null ? '' : v)
      .split(/[\s,]+/)
      .map((x) => x.trim())
      .filter((x) => HTTPS.test(x))
      .forEach((x) => { if (!bag.includes(x)) bag.push(x); });
  };
  if (Array.isArray(o.photos)) o.photos.forEach(push); else push(o.photos);
  push(o.photoUrl);
  return bag;
}

/**
 * Where a `lodging` record came from. A stay written by CHOOSING carries this
 * stamp; a stay the host typed off a booking confirmation does not. Two
 * different facts have always lived in `lodging.hotelName` — "the place I
 * picked" and "the name on my confirmation" — and this is what tells them
 * apart. Compared in lodgingStage; never write the literal in either place.
 */
export const STAY_FROM_PICK = 'the option you picked';

/** A name with no booking behind it — where we PLAN to stay, not a held room. */
export const STAY_FROM_PLAN = 'the plan, not booked yet';

/**
 * Is this stay a HOUSE THE HOST RENTS (books once, for everyone)? Told beats inferred, the same ladder the kitchen
 * uses: a room-block answer says no; a rental answer says yes; otherwise the stay's own link (or the chosen
 * listing's) on a whole-home platform says yes. Guests of a rental book nothing, so room-block words do not fit it.
 */
export function isHostBookedRental(event) {
  const ev = event || {};
  const ownStay = stayType(ev.stayType);
  if (ownStay) return ownStay.id === 'rental' || ownStay.id === 'cabin';
  const picks = (ev.foodChoices && typeof ev.foodChoices === 'object') ? ev.foodChoices : {};
  const told = kitchenFromLodgingPick(String(picks.dest_lodging || '').trim());
  if (told === false) return false;
  if (told === true) return true;
  const lo = (ev.lodging && typeof ev.lodging === 'object') ? ev.lodging : {};
  const opts = Array.isArray(ev.lodgingOptions) ? ev.lodgingOptions : [];
  const chosen = opts.find((o) => o && o.status === 'chosen');
  return [lo.url, chosen && chosen.url].some((u) => { const p = lodgingPlatformFor(u); return p === 'airbnb' || p === 'vrbo'; });
}

/**
 * A plan for two (a couple's trip, or a headcount of two). Its stay is one room the two of them book; the
 * group-sales words (a block, a group desk, a final headcount, "what the group gets told") do not fit it.
 * The same test the stay screen already used for "You're staying at" (cockpit Picked), kept in one place.
 */
export function isPairTrip(event) {
  const ev = event || {};
  // The count is saved as guestEstimate at creation and guestCount once she settles it: read whichever is there.
  const n = ev.guestCount != null && ev.guestCount !== '' ? ev.guestCount : ev.guestEstimate;
  return /couple/i.test(String(ev.type || '')) || Number(n) === 2;
}

/**
 * The STAY line a guest reads on the invite (lodging audit round 2, N2). A house the host rented books once, so a guest
 * sees where it is (and the address when typed) and nothing to book: not the host's own confirmation code, not the whole
 * house's nightly rate, not a book-by date. A room block or a hotel the host negotiated keeps its rate, code and cutoff.
 */
export function inviteStayLine(event) {
  const lo = (event && event.lodging && typeof event.lodging === 'object') ? event.lodging : {};
  const name = String(lo.hotelName || '').trim();
  if (!name) return '';
  // Only a room block the HOST negotiated for a group carries a rate, a code and a cutoff the guests need. A rented house or a
  // stay for two is the host's own booking: the guests are told where, never the host's confirmation code or the nightly rate.
  if (!guestsBookTheBlock(event)) {
    const addr = String(lo.address || '').trim();
    return name + (addr ? ` · ${addr}` : '');
  }
  const from = String(lo.from || '');
  const fmt = (iso) => { try { return new Date(String(iso).slice(0, 10) + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric' }); } catch { return ''; } };
  return name
    + (lo.rate ? ` · $${lo.rate}/night${(from !== STAY_FROM_PICK && from !== STAY_FROM_PLAN) ? ' group rate' : ''}` : '')
    + (lo.code ? ` · code ${lo.code}` : '')
    + (lo.deadline ? ` · book by ${fmt(lo.deadline)}` : '');
}

/**
 * Do the guests book their own rooms in a block the host set up? Only when the host SAID so ("Is this a group room block
 * guests book with?" on the stay form, `lodging.groupBlock === true`). The app cannot tell a block code from the host's own
 * confirmation code, so with no answer the guests see the place and address only. A rented house (the host books it once)
 * and a stay for two (the couple's own booking) are never a block. It is the ONE gate for every guest-facing line that
 * would print the booking code, the nightly rate or a book-by date: the invite, the invite text, the where-to-stay note.
 * UNDO / flip the default: `=== true` below becomes `!== false`, and an unanswered hotel shows its block terms again.
 */
export function guestsBookTheBlock(event) {
  const lo = (event && event.lodging && typeof event.lodging === 'object') ? event.lodging : {};
  return lo.groupBlock === true && !isHostBookedRental(event) && !isPairTrip(event);
}
