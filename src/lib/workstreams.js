// workstreamsFor(event, ctx, vendors, playbook) — POP-1/WOW-1 read-only composition layer.
//
// Groups EXISTING vendor records into Workstreams (Venue, Photography, Food, Bar,
// Entertainment, Decor, Guest Experience) — a pure, derive-don't-store function,
// same pattern as taskEngine.js's taskSatisfied/effectiveDone and
// experienceContext.js's buildExperienceContext. Does NOT replace ExperienceContext,
// Human Intelligence, Event Identity, or eventPlan()'s reactive tier ladder — it
// composes their existing outputs (ctx.decisionBlockers) plus event.vendors into one
// per-workstream readiness rollup.
//
// Explicitly out of scope for this pass (docs/POP1_PHASE1_FOUNDATION_AUDIT.md,
// docs/POP1_PHASE1_DELTA_AND_WORKSTREAM_DESIGN.md): the cross-workstream dependency
// graph (Venue -> Decor -> Photography, etc.) is authored knowledge, not derivable
// from event data — `dependencies` below is populated ONLY when already known
// (currently: never, until that graph is authored), never invented here.

import { getVendorCOIState } from './vendorIntelligence';
import { normalizeCategory } from './vendorAccountability/playbooks.js';

// Category (from vendorCategoriesByType.js / the add-vendor picker) -> workstream.
// Deliberately conservative: categories not listed fall into 'other' rather than
// guessing a workstream that might be wrong.
const CATEGORY_TO_WORKSTREAM = {
  'Venue': 'venue',
  'Catering': 'food', 'Cake': 'food', 'Grazing Table': 'food', 'Dessert Caterer': 'food',
  'Photography': 'photography', 'Videography': 'photography', 'Content Creator': 'photography',
  '360 Booth': 'photography', 'Photo Booth': 'photography',
  'DJ': 'entertainment', 'MC / Host': 'entertainment', 'Entertainment': 'entertainment',
  'Live Streaming / Hybrid': 'entertainment', 'Choreographer': 'entertainment',
  'Speakers / Talent': 'entertainment', 'Facilitator / Trainer': 'entertainment',
  'Florals': 'decor', 'Balloon Décor': 'decor', 'Decor': 'decor', 'Lighting': 'decor',
  'Mobile Bar': 'bar', 'Full Bar': 'bar',
  'Rentals': 'guest_experience', 'AV / Tech': 'guest_experience', 'Transport': 'guest_experience',
  'Transportation': 'guest_experience', 'Printing / Signage': 'guest_experience',
  'Registration / Badging': 'guest_experience', 'Staffing': 'guest_experience',
  'Hair & Makeup': 'guest_experience', 'Officiant': 'guest_experience', 'Favors': 'guest_experience',
  'Activities': 'guest_experience', 'Awards / Engraving': 'guest_experience',
  'Lodging / Concierge': 'guest_experience', 'Brand Activation': 'guest_experience',
  'Sponsor / Exhibitor': 'guest_experience', 'Event App': 'guest_experience',
  // POP-1/WOW-1 data addition: generic categories (any Retirement Party, not
  // Army-only) confirmed missing against the flagship validation event — each
  // gets its own workstream, matching the doctrine's flagship workstream list
  // (Recognition Ceremony / Recognition Slideshow named as distinct from
  // Photography and Guest Experience, not folded into either).
  'Recognition Ceremony': 'recognition_ceremony',
  'Recognition Slideshow': 'recognition_slideshow',
  'Military Display': 'military_display',
};

const WORKSTREAM_LABELS = {
  venue: 'Venue',
  food: 'Food',
  photography: 'Photography',
  entertainment: 'Entertainment',
  decor: 'Decor',
  bar: 'Bar',
  guest_experience: 'Guest Experience',
  recognition_ceremony: 'Recognition Ceremony',
  recognition_slideshow: 'Recognition Slideshow',
  military_display: 'Military Display',
  other: 'Other',
};

// Same "Booked" vocabulary as CommandCenter.jsx's vendorReadinessRollup /
// VendorPlanningWorkspace.jsx's hostStatusWord — kept in sync deliberately;
// see docs/POP1_PHASE1_FOUNDATION_AUDIT.md §6 for the contradiction this
// vocabulary mismatch caused before it was unified.
// 'Paid' added (per-screen audit, 2026-07-12): HostShellV2.jsx's own
// cycleVendorStatus already treats 'Booked' and 'Paid' as equivalent legacy
// synonyms that both normalize to 'Confirmed' when a status is advanced —
// this set had 'Booked' but was missing its documented equivalent, which is
// exactly how a vendor could read "ready" in one surface and unresolved on
// its own card in another.
// EXPORTED (2026-09-18). The predicates were exported; the SETS were not — so
// csvParsers, which needs the vocabulary itself rather than a yes/no about one
// vendor, had to MIRROR the list by hand. A mirror is a copy with a promise
// attached, and this file's own history is the argument against that: the
// comment above describes four surfaces drifting apart on exactly this
// vocabulary. Intake now derives from here, so a status added to the ladder
// cannot be one the importer rejects.
// Frozen so a consumer cannot mutate the canon it is reading from.
export const BOOKED_STATUSES = Object.freeze(new Set(['Confirmed', 'Booked', 'Paid', 'Deposit Paid', 'Contracted']));

// POP-1C: the ONE canonical "is this vendor booked?" status predicate. Four
// surfaces used to re-derive this with drifting vocabularies (a regex that
// omitted 'Deposit Paid', a 3-value set that omitted 'Booked') — the confirmed
// contradiction a 'Deposit Paid' vendor being READY here and a GAP elsewhere.
// Status only; surfaces with an EXTRA concern (e.g. unpaid deposit) layer it on.
export function isVendorBooked(vendor) {
  return !!vendor && BOOKED_STATUSES.has(vendor.status);
}

// ── THE BOOKED VENDOR OF A KIND, ONCE (11/22/2026) ───────────────────────────
// A booked, hired vendor whose category normalizes to `key` ('venue',
// 'catering'), or null. Moved here from playbooks/index.js so the place checks
// can read the same booked venue the venue call settles from without importing
// the playbook engine (which imports them).
export function bookedVendorIn(event, key) {
  return ((event && Array.isArray(event.vendors)) ? event.vendors : [])
    .find((v) => isHiredVendor(v) && isVendorBooked(v) && normalizeCategory(String(v.category || '')) === key) || null;
}

// ── WHO GETS A RECONFIRM (11/21/2026) ────────────────────────────────────────
// A reconfirm says "just confirming we're all set", so it goes only to a vendor
// who is BOOKED. The sweep sheet, its 0–3-days-out banner and the board's
// vendor-reconfirm raise all took every named vendor, so a brunch still at
// "Inquired" got that note (owner's Group Trip review). Informal helpers (a
// friend bringing the cooler) are never put through a paid-vendor reconfirm.
export function isReconfirmable(vendor) {
  return isHiredVendor(vendor) && !!String(vendor.name || '').trim() && isVendorBooked(vendor);
}

// ── WHO COUNTS AS A VENDOR, ONCE (Wanda audit P0-9, 11/22/2026) ──────────────
// "Single sources not duplicative sources" (owner). A friend on the vendor list
// (`isInformal` — the church singer, a day-of helper) is help, not a hire: no
// contract, no deposit, no insurance, counted with the helpers. The board left
// them out ("Vendors 1 of 7 confirmed · 3 booked") while the sheet's rollup
// counted them as booked vendors ("Booked so far 5 of 9"). Every vendor count
// reads these two now.
export function isHiredVendor(vendor) {
  return !!vendor && !vendor.isInformal;
}
// A ROW WITH NO NAME IS A SLOT, NOT A HIRE (NYE-25 #360, P1-3). "Add" on a job writes `{ id, category, name: '' }`: the
// host has not said who. Nobody is hired and nothing is unbooked, so the plan ledger (phaseProgress) never counted it;
// the part's path did, and one tap on Add reopened a finished section. One predicate, read by both.
export function isVendorNamed(vendor) {
  return !!vendor && !!String(vendor.name || '').trim();
}
/** The hired vendors of an event (or of a vendor list). */
export function hiredVendors(eventOrList) {
  const list = Array.isArray(eventOrList) ? eventOrList : ((eventOrList && eventOrList.vendors) || []);
  return (Array.isArray(list) ? list : []).filter(isHiredVendor);
}
/** { total, booked, confirmed } over hired vendors — the one vendor count. */
export function vendorCounts(eventOrList) {
  const hired = hiredVendors(eventOrList);
  return {
    total: hired.length,
    booked: hired.filter(isVendorBooked).length,
    confirmed: hired.filter(isVendorConfirmed).length,
  };
}

// The STRICT "fully locked in" set — the final rung of the host's status ladder
// (Confirmed/"Locked in"; legacy Booked/Paid are equivalents). DISTINCT from
// isVendorBooked, which also counts Deposit Paid / Contracted as "secured enough
// for the day". A vendor can be booked-enough-for-day-of yet NOT fully locked in,
// so "is this vendor DONE — nothing left to confirm?" needs its own ONE source.
// Used by BOTH the readiness area dot (phaseProgress) and the "Confirm vendor"
// action (CommandCenter) so a green dot never coexists with a confirm action.
export const CONFIRMED_STATUSES = Object.freeze(new Set(['Confirmed', 'Booked', 'Paid']));
export function isVendorConfirmed(vendor) {
  return !!vendor && CONFIRMED_STATUSES.has(vendor.status);
}

// ── A DEPOSIT OWED, AND A VENDOR WITH NOTHING LEFT (hero-clears sweep, 11/20/2026) ──
// The plan's Vendors part already held a vendor open while a recorded deposit
// was unpaid (phaseProgress, inline), but the vendor sheet's hero counted only
// the status ladder, so a Confirmed vendor with $200 still owed read "Everyone's
// locked in — confirms, times, and paperwork all set" over a part the board
// listed open. One rule for both now. A balance paid in full includes the
// deposit, so it settles the deposit too — the only change to what "done"
// meant for the part, and the honest one: nothing is owed.
export function vendorDepositOwed(vendor) {
  if (!vendor) return false;
  const dep = Number(vendor.depositAmt);
  return Number.isFinite(dep) && dep > 0 && vendor.depositPaid !== true && vendor.balancePaid !== true;
}
/** Locked in AND no deposit owed: the Vendors part's "handled" bar, per vendor. */
export function isVendorSettled(vendor) {
  return isVendorConfirmed(vendor) && !vendorDepositOwed(vendor);
}

// The rungs BEFORE any commitment — the host ladder's shopping phase. Named here
// so intake has one place to ask "is this a status this app tracks at all",
// rather than a second hand-kept list beside the first.
export const SHOPPING_STATUSES = Object.freeze(new Set(['Considering', 'Quoted']));

/** Every status this app tracks. The union the importer validates against. */
export const ALL_VENDOR_STATUSES = Object.freeze(
  new Set([...SHOPPING_STATUSES, ...BOOKED_STATUSES]),
);

function workstreamKeyForVendor(vendor) {
  return CATEGORY_TO_WORKSTREAM[vendor && vendor.category] || 'other';
}

// SSOT #1 ROOT FIX. 'ready' is the token every consumer treats as "done — nothing
// left here" (it licenses the green chip, the lifecycle's Completed state, the
// "Nothing needs you here right now" line, and the collapse-to-hidden health row).
// It used to fire on BOOKED, so a Deposit-Paid vendor — who still owes a confirm —
// made all of those say done. Patching each consumer's copy string was the wrong
// altitude: the token itself was the lie, and every new consumer inherited it.
//
// Now: 'ready' means fully CONFIRMED (nothing left). All-booked-but-not-confirmed
// gets its own token, 'to_confirm', so a consumer can render the honest middle
// state instead of being forced to choose between "done" and "not started".
function statusFor(booked, confirmed, total) {
  if (total === 0) return 'empty';
  if (confirmed === total) return 'ready';       // nothing left to do
  if (booked === total) return 'to_confirm';     // secured for the day, confirms still open
  if (booked === 0) return 'not_started';
  return 'in_progress';
}

// Decision blockers (from ExperienceContext / deriveDecisionBlockers, already
// composed elsewhere) matched to a workstream by a simple type-prefix match —
// e.g. a 'venue-selection' blocker's next decision surfaces on the 'venue'
// workstream. No new blocker logic is introduced here.
function nextDecisionFor(workstreamKey, ctx) {
  const blockers = (ctx && Array.isArray(ctx.decisionBlockers)) ? ctx.decisionBlockers : [];
  const match = blockers.find(b => b && typeof b.type === 'string' && b.type.split('-')[0] === workstreamKey);
  return match ? { type: match.type, reasoning: match.reasoning || null, urgency: match.urgency || null } : null;
}

/**
 * @param {object} event
 * @param {object|null} ctx - ExperienceContext (buildExperienceContext output), optional
 * @param {Array|null} vendors - defaults to event.vendors
 * @param {object|null} playbook - reserved for future workstream-aware playbook content;
 *   not yet consumed (no playbook-derived workstream data exists to compose — honestly
 *   left unused rather than inventing a placeholder read)
 * @returns {Array<{id, label, status, blocked, nextDecision, dependencies, deepLink, vendors, readiness}>}
 */
export function workstreamsFor(event, ctx = null, vendors = null, playbook = null) {
  // Hired vendors only (hiredVendors): a friend helping is not a workstream to
  // book, and counting one here put two helpers into "Booked so far" (P0-9).
  const list = hiredVendors(vendors || (event && event.vendors) || []);
  const groups = new Map();

  for (const v of list) {
    const key = workstreamKeyForVendor(v);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(v);
  }

  const workstreams = [];
  for (const [key, vendorsInGroup] of groups.entries()) {
    const total = vendorsInGroup.length;
    const booked = vendorsInGroup.filter(v => BOOKED_STATUSES.has(v.status)).length;
    const needsAttention = total - booked;
    // The confirm residual, carried on the readiness object itself so no consumer
    // has to re-derive it (four of them did, each with a drifting vocabulary — that
    // drift IS this bug class). booked sizes the day; confirmed licenses the claim.
    const confirmed = vendorsInGroup.filter(v => CONFIRMED_STATUSES.has(v.status)).length;
    const toConfirm = Math.max(0, booked - confirmed);

    // Blocked: a real, already-existing signal (COI/insurance critical) — not a
    // new blocking concept. Distinct from "needs attention" (routine follow-up).
    const blocked = vendorsInGroup.some(v => {
      try { return getVendorCOIState(v, event)?.level === 'critical'; }
      catch { return false; }
    });

    // First-undone routing: an unbooked vendor outranks a booked-but-unconfirmed
    // one, but once everything is booked the open CONFIRM is the real first-undone
    // item — previously this fell through to vendorsInGroup[0], landing the host on
    // a vendor with nothing to do while a confirm sat open on another row.
    const firstNeedsAttention = vendorsInGroup.find(v => !BOOKED_STATUSES.has(v.status))
      || vendorsInGroup.find(v => !CONFIRMED_STATUSES.has(v.status))
      || vendorsInGroup[0] || null;

    workstreams.push({
      id: key,
      label: WORKSTREAM_LABELS[key] || key,
      status: statusFor(booked, confirmed, total),
      blocked,
      nextDecision: nextDecisionFor(key, ctx),
      dependencies: [], // none authored/known yet — see file header
      deepLink: firstNeedsAttention ? { tab: 'Vendors', vendorId: firstNeedsAttention.id } : { tab: 'Vendors' },
      vendors: vendorsInGroup,
      readiness: { total, booked, confirmed, toConfirm, needsAttention },
    });
  }

  return workstreams;
}

// Rollup across all workstreams — the single number eventPlan()/Vendors should
// both read, replacing two independently-computed vendor counts with one.
export function workstreamReadinessRollup(event, ctx = null, vendors = null, playbook = null) {
  const workstreams = workstreamsFor(event, ctx, vendors, playbook);
  return workstreams.reduce((acc, w) => ({
    total: acc.total + w.readiness.total,
    booked: acc.booked + w.readiness.booked,
    confirmed: acc.confirmed + w.readiness.confirmed,
    toConfirm: acc.toConfirm + w.readiness.toConfirm,
    needsAttention: acc.needsAttention + w.readiness.needsAttention,
  }), { total: 0, booked: 0, confirmed: 0, toConfirm: 0, needsAttention: 0 });
}

// POP-1 Phase 1 (exact first slice, narrow alignment): a presentational
// read-only rollup for eventPlan()'s `vendorReadinessRollup` field — composes
// the SAME workstreamReadinessRollup()/workstreamsFor() data above into a
// status/label/nextAction shape a UI can render directly, instead of each
// consumer re-deriving its own copy from the flat counts. Not persisted, not
// a new engine — every field here is derived from data already computed by
// workstreamsFor()/workstreamReadinessRollup() in this same file.
export function buildVendorReadinessRollup(event, ctx = null, vendors = null, playbook = null) {
  const workstreams = workstreamsFor(event, ctx, vendors, playbook);
  // `ready` keeps its established meaning (= BOOKED — it sizes "secured for the
  // day", and the arrival/COI/day-of surfaces correctly depend on that). The
  // confirm residual rides alongside it so a consumer can tell "secured" apart
  // from "nothing left to do" WITHOUT re-deriving either.
  const counts = workstreams.reduce((acc, w) => ({
    total: acc.total + w.readiness.total,
    ready: acc.ready + w.readiness.booked,
    confirmed: acc.confirmed + w.readiness.confirmed,
    toConfirm: acc.toConfirm + w.readiness.toConfirm,
    needsAttention: acc.needsAttention + w.readiness.needsAttention,
    missing: acc.missing, // no "expected but not yet added" signal exists to derive this from — left at 0, not invented
  }), { total: 0, ready: 0, confirmed: 0, toConfirm: 0, needsAttention: 0, missing: 0 });

  const blockedWorkstream = workstreams.find(w => w.blocked) || null;

  if (counts.total === 0) {
    return {
      status: 'not_started', label: 'No vendors added yet',
      nextAction: 'Add your first vendor.', ctaLabel: 'Add vendor',
      // Deep-link doctrine: 'Add vendor' lands ON the add button, not the tab top.
      target: { tab: 'Vendors', focusField: 'vendor-add' }, reason: null, counts,
    };
  }
  if (blockedWorkstream) {
    // Reuses the same per-vendor "needs you" reason already surfaced on the
    // Vendors tab (getVendorCOIState) — not a new blocking concept.
    const blockedVendor = blockedWorkstream.vendors.find(v => v && v.coiStatus !== undefined) || blockedWorkstream.vendors[0];
    return {
      status: 'needs_attention', label: `${counts.needsAttention} vendor${counts.needsAttention === 1 ? '' : 's'} to follow up`,
      nextAction: `Resolve the ${blockedWorkstream.label} blocker.`, ctaLabel: 'Review vendors',
      target: { tab: 'Vendors', vendorId: blockedVendor ? blockedVendor.id : undefined },
      reason: `${blockedWorkstream.label} has a critical issue that needs your attention.`, counts,
    };
  }
  // First-undone-item rule: a list-shaped landing targets the FIRST actionable
  // row, never the container. All-booked -> the first vendor row (the list's
  // first available item); attention open -> the first vendor that needs it.
  const allVendors = workstreams.flatMap(w => w.vendors || []).filter(v => v && v.id);
  if (counts.needsAttention === 0) {
    // SSOT #1 ROOT FIX. This branch used to fire on ALL-BOOKED and say
    // "All vendors booked · Nothing needs you here right now." — while a
    // Deposit-Paid vendor still owed a confirm and the next-action engine was
    // simultaneously offering "Confirm <vendor>". Now the all-booked case is a
    // DISTINCT state that names the open confirm and routes to the vendor who
    // owes it; only a fully-confirmed roster earns "nothing needs you".
    if (counts.toConfirm > 0) {
      const firstToConfirm = allVendors.find(v => !CONFIRMED_STATUSES.has(v.status)) || allVendors[0];
      return {
        status: 'to_confirm',
        label: `All booked · ${counts.toConfirm} to confirm`,
        nextAction: firstToConfirm && firstToConfirm.name
          ? `Confirm ${firstToConfirm.name} for your date.`
          : 'Confirm your booked vendors for the date.',
        // RECORD-ONLY truthfulness (review-board ruling 2026-07-18): this CTA writes a
        // LOCAL self-report status flip — nothing reaches the vendor — so the verb must
        // be "Mark", not "Confirm" (which implies the vendor's own word). See UX_07.
        ctaLabel: 'Mark as locked in',
        target: firstToConfirm ? { tab: 'Vendors', vendorId: firstToConfirm.id } : { tab: 'Vendors', focusField: 'vendor-list' },
        reason: 'Booked holds the date; marking it locked in is your own tracking.',
        counts,
      };
    }
    const first = allVendors[0];
    return {
      status: 'ready', label: 'All vendors confirmed',
      nextAction: 'Nothing needs you here right now.', ctaLabel: 'Review vendors',
      target: first ? { tab: 'Vendors', vendorId: first.id } : { tab: 'Vendors', focusField: 'vendor-list' },
      reason: null, counts,
    };
  }
  const firstOpenWorkstream = workstreams.find(w => w.readiness.needsAttention > 0);
  const firstOpenVendor = firstOpenWorkstream
    ? firstOpenWorkstream.deepLink
    : (allVendors[0] ? { tab: 'Vendors', vendorId: allVendors[0].id } : { tab: 'Vendors', focusField: 'vendor-list' });
  return {
    status: 'in_progress', label: `${counts.ready} booked · ${counts.needsAttention} to follow up`,
    nextAction: `Follow up on ${firstOpenWorkstream ? firstOpenWorkstream.label : 'your remaining vendors'}.`,
    ctaLabel: 'Review vendors', target: firstOpenVendor,
    reason: `${counts.needsAttention} of ${counts.total} vendors are still deciding.`, counts,
  };
}
