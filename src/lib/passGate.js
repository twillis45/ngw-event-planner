// ─── Model H paywall engine ──────────────────────────────────────────────────
//
// Owner ruling 11/13/2026, "Go with H for now", adopting the first-time-host
// review board's recommendation (sitting of 11/12/2026 and both follow-ups:
// BOARD_2026-11-12.md, Model H, as amended by follow-up 1 and kept by
// follow-up 2). It replaces Model D (ruled 2026-08-18, amended 2026-08-19:
// docs/audits/2026-08-18_COMMERCE_AND_NOTIFICATIONS_RULING.md and
// docs/audits/2026-08-19_MODEL_D_VS_LEADERS.md), whose mechanics below carry
// over unchanged.
//
// FREE, forever: EVERY event, first or fifth — full planning, every vendor
// tracked, a free account, plus ONE complete vendor-brief loop per event.
// THE $39 ONE-EVENT PASS (one price, one SKU, two doors): sharing briefs
// beyond the first vendor on this event · a destination/multi-day event,
// stamped at creation. Whichever door fired, one pass unlocks that whole event.
// There is NO event-count door: Model D's door 3 ("any event after the first",
// reason 'additional-event') is removed, and an event stamped under it alone
// is free (see `lockingReasons`).
//
// LOAD-BEARING MECHANICS, each from a named ruling clause:
//  · GRANDFATHER — the door-2 verdict is stamped ONCE, at event creation
//    (`passVerdictAtCreation`), and stored on the event. Nothing here ever
//    recomputes it from live fields: an event that began free stays free,
//    including a host who later marks it destination or adds a span mid-plan.
//    We eat that edge case for trust, by ruling. The one exception moves
//    events only TOWARD free: a stored 'additional-event' reason is ignored,
//    because the rule it recorded no longer exists.
//  · NEVER MID-CONVERSATION — `briefAllowed` returns allowed for any vendor
//    already in `briefSharedVendorIds`, unconditionally. A brief that has been
//    shared is an open conversation; viewing/updating/confirming it is never
//    gated. Only GENERATING a brief for a new vendor is.
//  · INWARD PLANNING IS NEVER GATED — no function in this module gates
//    budgets, guests, timelines, or reading anything. The pass gates the two
//    outward/premium capabilities only: new-vendor briefs and the
//    destination/multi-day toolkit. (Research: the category punishes gating
//    the product itself — Punchbowl — and rewards a free tier that genuinely
//    works: Evite, Paperless Post, Figma's view-free/edit-paid split.)
//  · THE PASS FACT COMES FROM THE SERVER WHEN THE SERVER HAS SPOKEN (added
//    2026-10-13) — `passHeld` below prefers `public.event_passes`, read through
//    `GET /api/stripe/pass`, over the `ev.passPurchased` boolean on the event
//    blob. A server answer of "no pass" overrides a blob that claims one; a
//    server answer of "pass" survives a cleared browser, which the blob never
//    could. See `passEntitlement.js` for why the blob is still a fallback
//    rather than banned outright.
//  · THE SERVER APPLIES THE SAME STAMP RULE — backend/app/routers/
//    vendor_brief.py `_brief_blocked_reason` blocks on the same locking
//    reasons as `lockingReasons` here. Change one, change both, or the server
//    answers 402 where this file says allowed.
//  · DORMANT UNTIL BILLING IS LIVE — every gate answers "allowed" while
//    `isBillingLive()` is false. D-2's five preconditions govern flipping it;
//    the flag is the same double-gate the pass sheet has always used
//    (backend configured AND REACT_APP_BILLING_LIVE === '1').
//
// The fourth sitting's standing commitments live in copy, not code, but are
// restated here because this file is where a future revenue conversation will
// land first: (1) no vendor-side fees while the no-vendor-fees sentence ships
// on the pass sheet; (2) any future hotel-block/booking layer ships
// free-with-commission, OUTSIDE the pass. Board sitting required to unwind
// either, copy first.
import { spanIntel } from './eventSpan';
import { serverPassHeld } from './passEntitlement';
import { formatPassPrice, PASS_PRICE_CENTS } from './passPrice';
import { REFUND_WINDOW_DAYS } from './refundRule';
import { isPairEvent } from './playbooks';
import { tripKind } from './tripCopy';

// Reads env at CALL time, not import time — stripeApi captures its BASE const
// on import, which is fine for the app but untestable and one restart stale.
// Same semantics as the pass sheet's own double-gate: isStripeApiConfigured()
// (a truthy API base) AND the explicit billing switch.
export function isBillingLive() {
  try { return Boolean(process.env.REACT_APP_API_BASE_URL) && process.env.REACT_APP_BILLING_LIVE === '1'; } catch { return false; }
}

// User-created events only. Samples (`ev-x-*`, `demo-*`, pool ids) are
// exploration, not the host's own event — they are never gated, and the pass
// is never sold for one.
export function isUserCreatedEvent(ev) {
  const id = String((ev && ev.id) || '');
  return id.startsWith('cust-') || id.startsWith('ev-copy-');
}

/**
 * The ONE stamping moment (grandfather rule). Called exactly when an event is
 * created. Returns the fields to store on the event: { passRequired, passReasons }.
 *
 * Door 2 (destination/multi-day) reads the same authored facts the travel
 * stack gates on — `isDestination` (heard at intake, never inferred) and
 * `spanIntel()` (host-declared span or taxonomy-definitional; never a guess).
 *
 * Model H (owner ruling 11/13/2026): there is no event-count door, so how many
 * events came before this one never enters the verdict. `priorEvents` is still
 * accepted so existing callers need no change; it is deliberately unread.
 */
// eslint-disable-next-line no-unused-vars
export function passVerdictAtCreation(ev, priorEvents) {
  const reasons = [];
  if (ev && ev.isDestination === true) reasons.push('destination');
  let span = null;
  try { span = spanIntel(ev); } catch { span = null; }
  if (span && span.state === 'multi') reasons.push('multi-day');
  return { passRequired: reasons.length > 0, passReasons: reasons };
}

/**
 * The stamped reasons that still LOCK anything, read from the stored verdict
 * only (grandfather rule: never recomputed from live fields).
 *
 * THE RULE (Model H, owner ruling 11/13/2026): only 'destination' and
 * 'multi-day' lock. A stored 'additional-event' reason — Model D's door 3,
 * "any event after the first" — is ignored, because that rule no longer
 * exists, and keeping an event locked by it would charge for a removed rule.
 * So an event stamped `passRequired: true` with ONLY 'additional-event' is
 * free; one whose reasons also include 'destination' or 'multi-day' keeps
 * those and stays locked exactly as before. This only ever moves an event
 * toward free, which the grandfather rule allows.
 *
 * Returns [] for an unstamped or free-stamped event. The server mirrors this
 * in backend/app/routers/vendor_brief.py (`_LOCKING_REASONS`).
 */
const LOCKING_REASONS = ['destination', 'multi-day'];
export function lockingReasons(ev) {
  if (!ev || ev.passRequired !== true) return [];
  const r = Array.isArray(ev.passReasons) ? ev.passReasons : [];
  return r.filter((x) => LOCKING_REASONS.includes(x));
}

/**
 * Does this event hold the pass, and HOW DO WE KNOW? Returns
 * { held, source } where source is 'server' or 'claim'.
 *
 * Added 2026-10-13 when `public.event_passes` and `GET /api/stripe/pass`
 * landed. Before that the only answer was `ev.passPurchased`, a boolean on the
 * persisted event blob — which meant a host who paid and then cleared their
 * browser had bought nothing recoverable. `passEntitlement` holds the server's
 * answers; the precedence, and why the blob is still consulted rather than
 * banned outright, is written up at the top of that module.
 *
 *   server true  → held, source 'server'
 *   server false → NOT held even if the blob says otherwise (revocation)
 *   never asked  → the blob's claim stands, source 'claim'
 *
 * The source is returned rather than discarded so the shell can say "pass
 * confirmed" and "pass on file, not yet confirmed with the server" differently.
 * Nothing in here fetches: these functions run inside render and are
 * synchronous. Asking is the shell's job, once per event.
 */
export function passHeld(ev) {
  const server = serverPassHeld(ev && ev.id);
  if (server === true)  return { held: true,  source: 'server' };
  if (server === false) return { held: false, source: 'server' };
  return { held: !!(ev && ev.passPurchased === true), source: 'claim' };
}

/**
 * May the host GENERATE a vendor brief for `vendorId` on this event, right
 * now? Returns { allowed, reason }. Reasons when blocked name the door, so
 * the shell's copy can be honest about WHY.
 *
 * Order matters and is the ruling's order:
 *   billing dormant → allowed (gate off)
 *   pass held → allowed (the pass unlocks the whole event); the reason names
 *     whether the server confirmed it ('pass') or only the event blob claims
 *     it ('pass-claimed')
 *   vendor already briefed → allowed, ALWAYS (never mid-conversation)
 *   event stamped destination/multi-day (door 2, `lockingReasons`) → blocked
 *   a different vendor already briefed (door 1) → blocked
 *   else → the free first-brief loop
 */
export function briefAllowed(ev, vendorId) {
  if (!isBillingLive()) return { allowed: true, reason: 'billing-dormant' };
  if (!ev) return { allowed: true, reason: 'no-event' };
  const pass = passHeld(ev);
  if (pass.held) return { allowed: true, reason: pass.source === 'server' ? 'pass' : 'pass-claimed' };
  const shared = Array.isArray(ev.briefSharedVendorIds) ? ev.briefSharedVendorIds.filter(Boolean) : [];
  if (vendorId && shared.includes(vendorId)) return { allowed: true, reason: 'already-shared' };
  if (lockingReasons(ev).length > 0) return { allowed: false, reason: 'pass-required' };
  if (shared.length >= 1) return { allowed: false, reason: 'second-vendor' };
  return { allowed: true, reason: 'first-brief-free' };
}

/**
 * Is the destination/multi-day toolkit (lodging, group air/ground, multi-day
 * program) locked behind the pass for this event? Reads ONLY the stamped
 * verdict — a grandfathered event that turned destination mid-plan stays
 * unlocked, by ruling. Locked surfaces render TEASED with honest copy (the
 * visibility rule), never hidden.
 */
export function destinationLocked(ev) {
  if (!isBillingLive()) return false;
  if (!ev) return false;
  if (passHeld(ev).held) return false;
  return lockingReasons(ev).length > 0;
}

/**
 * The pass status line on the event's command board (owner decision,
 * 11/9/2026: on an event that needs the pass, the main screen said nothing —
 * the host learned only on opening a locked sheet). Returns null where there
 * is nothing true to say: billing dormant, a sample, or a free event without
 * the pass (the ruling's free tier stays quiet — no invented urgency). An
 * event stamped under the removed door 3 alone is a free event here.
 *   { state: 'held' }                        — this event has the pass
 *   { state: 'needed', covers }              — stamped destination/multi-day;
 *     `covers` names what the pass unlocks HERE.
 */
export function passStatus(ev) {
  if (!isBillingLive() || !ev || !isUserCreatedEvent(ev)) return null;
  if (passHeld(ev).held) return { state: 'held' };
  if (lockingReasons(ev).length === 0) return null;
  return {
    state: 'needed',
    covers: 'It covers ' + (isPairEvent(ev) ? 'where you are staying' : 'where everyone stays') + ', getting here, getting around, and every vendor brief.',
  };
}

/**
 * The blunt creation-time disclosure (Grandmother's rider, fourth sitting:
 * the pass sheet SELLS; this line INFORMS — it names the concrete boundary
 * and never softens). Returns null while billing is dormant: no boundary
 * exists yet, and claiming one would be invented urgency.
 */
//
// PRICE AS A PARAMETER (G86 price test): `cents` is the device's price, from
// lib/passPrice. Default $39; null means not yet known, and the copy then names
// no price rather than one the server might not charge.
export function creationDisclosure(verdict, cents = PASS_PRICE_CENTS) {
  if (!isBillingLive()) return null;
  const pass = (formatPassPrice(cents) ? formatPassPrice(cents) + ' ' : '') + 'One-Event Pass';
  const r = lockingReasons(verdict);
  if (r.length > 0) {
    // THE IPHONE APP sells nothing and names no price, link or website (words approved 1/2/2027; App Review 3.1.1(a)).
    if (typeof window !== 'undefined' && window.Capacitor && window.Capacitor.isNativePlatform()) return 'The trip tools, like finding places to stay, are not included in this app.';
    return 'This is a ' + (r.includes('destination') ? 'destination' : 'multi-day') + ' event. Planning it is free. Its trip tools and sending vendors the details take the ' + pass + '.';
  }
  return 'Planning this event is free, including sending one vendor the details (that takes a free account). Sending them to more than one vendor, or a destination or multi-day event, takes the ' + pass + '.';
}

/**
 * The pass sheet's words for THIS event (consumer panel, 11/15/2026: hosts of
 * a dinner were sold "trip tools" and "the full destination toolkit"). The
 * toolkit is only locked — so only part of what $39 buys — on an event stamped
 * destination/multi-day (`lockingReasons`). Anywhere else it is already open,
 * and naming it as a perk would sell something the host has for free.
 */
export function passSheetCopy(ev, cents = PASS_PRICE_CENTS) {
  const trip = lockingReasons(ev).length > 0;
  // A trip's pass sends the details to its bookings (tables, tours), not to vendors it hired (lib/tripCopy).
  const v = (t) => (tripKind(ev) ? t.replace(/vendors/g, 'bookings').replace(/vendor/g, 'booking') : t);
  const price = formatPassPrice(cents);   // null while not known: say no price
  const perks = [
    // Wording C (owner, 11/16/2026): the button says "Send <name> the details",
    // so the sheet does too — "brief" and "say yes to you" confused 25 of 44
    // panel hosts who saw the old sheet (consumer panel round 3, simulated).
    [v('Send every vendor the details'), v('Plan every event free, including sending one vendor the details with a free account. The pass lets you send the details to every vendor on this event — each gets the same clean, honest text and link.')],
    ...(trip ? [['The full destination toolkit', 'Lodging coordination, group travel, and the multi-day program — the deep end of the planner, included.']] : []),
    ['One event, one price', 'A single ' + (price || 'price') + ' for this event. No monthly fee, no auto-renew, nothing to cancel.'],
  ];
  return {
    // THE LINE UNDER THE BUTTON (audit P6, 12/14/2026): what is due today, and
    // that nothing is added to it (Terms section 4: no sales tax is added). The price is
    // the device's, so it follows `cents`; null names none.
    dueToday: (price ? price + ' today. ' : '') + 'No tax added.',
    beforePaying: 'Planning stays free. Pay ' + (price ? price + ' ' : '') + v('once to send the details to all your vendors, not just the first') + (trip ? ', and get trip tools.' : '.'),
    perks,
    heldLine: v(trip ? 'Sending the details to every vendor and the full destination toolkit are unlocked here.' : 'Sending the details to every vendor is unlocked here.')
      + ' Nothing more to pay on this event — the pass covers it.',
  };
}

const usDate = (ms) => new Date(ms).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

/**
 * What a host reads on a held pass: when it was bought, for how much, and where
 * the refund window stands (audit P4, 12/14/2026). `details` is
 * `serverPassDetails(eventId)`. Null when there is no usable purchase date, so
 * the caller falls back to the plain held line and never invents a date.
 *
 * The window is the ruled 14 days (lib/refundRule); whether a new vendor brief
 * has been sent since is not known here, so this states the window only and
 * the refund policy link carries the rest.
 */
export function passReceipt(details, now = Date.now()) {
  const at = details && Date.parse(details.purchasedAt);
  if (!Number.isFinite(at)) return null;
  const price = formatPassPrice(details.amountCents);
  const ends = at + REFUND_WINDOW_DAYS * 86400000;
  return {
    bought: 'Bought ' + usDate(at) + (price ? ' for ' + price : '') + '.',
    refund: now < ends
      ? 'Refund window ends ' + usDate(ends) + '.'
      : 'The ' + REFUND_WINDOW_DAYS + '-day refund window ended ' + usDate(ends) + '.',
  };
}
