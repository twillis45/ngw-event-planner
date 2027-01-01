// demo/src/lib/vendorIntelligence.js
// Sprint 53 · Vendor Intelligence + Detail Cockpit Pass
//
// Deterministic vendor readiness logic — no AI, no fake scoring.
// Every helper is a pure function over { vendor, event } with explicit
// rules and honest "not_tracked" states when the data model doesn't
// support a signal yet.
//
// Used by:
//   - VendorPlanningWorkspace (command strip, list rows, detail cockpit)
//   - CommandCenter vendor attention items (future consolidation)
//
// Vocabulary (kept in sync with the Sprint 53 brief):
//   readiness levels: 'safe' | 'attention' | 'critical' | 'not_tracked' | 'not_started'
//   lifecycle stages: 10-stage model from inquiry through archived
//   challenge categories: 9 categories from the brief
//
// Field-model reality (per inspection report):
//   - vendor.status: 'Considering' | 'Quoted' | 'Contracted' | 'Deposit Paid' | 'Confirmed'
//     (+ legacy synonyms 'Booked' and 'Paid'). This file no longer spells that
//     vocabulary out itself — see the isVendorBooked / isVendorConfirmed import below.
//   - vendor.contractSigned (bool — camelCase). Some legacy code reads contract_signed (snake_case).
//   - vendor.depositPaid, vendor.balancePaid (bools). vendor.payDueDate (ISO).
//   - vendor.arrivalTime (HH:MM). vendor.contactName, vendor.contact (email), vendor.phone.
//   - vendor.commsChecklist ({ stringPrompt: bool }) — exists in model but not surfaced today.
//   - vendor.log (array of { id, date, text }).
//   - NO day-of contact field, NO check-in field, NO post-event closeout fields,
//     NO vendor→document FK. We represent these as 'not_tracked' honestly.

import { isCalledOff } from './offState';
import { tipAfterWords } from './tips';
import { isOrderVendor, orderWay } from './orderVendor';
import { vendorKind, rideFrom } from './vendorKinds';
import { isPrivateHome, venueAsksInsurance } from './venueFor';
import { getVendorRequiredQuestions } from './vendorQuestions';
import { daysUntil } from './dates';
// SSOT: the ONE vendor-status vocabulary lives in workstreams.js.
//   isVendorBooked    — BOOKED_STATUSES    {Confirmed, Booked, Paid, Deposit Paid, Contracted}
//   isVendorConfirmed — CONFIRMED_STATUSES {Confirmed, Booked, Paid}
// This file carried three private spellings of those sets (an `isCommitted`
// missing 'Paid', an `isConfirmed` missing 'Paid', and a bare
// `status !== 'Confirmed' && status !== 'Booked'`). MEASURED consequence of the
// gap, vendor status 'Paid', category DJ, event 2026-12-01:
//   challenge.booking  'attention' / "Status: Paid."  (not the confirmed branch)
//   nextAction         "Follow up with Acme."         (not "Get the signed contract")
//   planning.contract  'pending'                      (not 'missing')
// i.e. a vendor the rest of the app calls fully locked in read here as a
// stranger. workstreams.js imports getVendorCOIState from this module, so this
// is a module cycle — safe because neither side calls the other at module-eval
// time, only inside functions. Do not move a call to top level.
import { isVendorBooked, isVendorConfirmed } from './workstreams';
import { vendorBalance, vendorOwes } from './vendorMoney';
import { hasContractFile } from './eventDocuments';
import { SCHEDULE, SCHEDULE_WORD, THE_SCHEDULE } from './scheduleWords';

// ── Tiny date utils (deliberately self-contained — no import from elsewhere) ──
// daysFrom() used to compute this itself, subtracting a wall-clock instant from a
// midnight — so from noon onward the day BEFORE the event it returned 0 and every
// surface below said "Event Day". One reader now: daysUntil() in lib/dates.js.
const daysFrom = (iso) => daysUntil(iso);
function fieldEither(v, ...keys) {
  for (const k of keys) {
    if (v && v[k] !== undefined && v[k] !== null && v[k] !== '') return v[k];
  }
  return undefined;
}

// ─────────────────────────────────────────────────────────────────────────────
// COI / insurance certificate gate (operational reality — board 2026-06-10 #4)
// ─────────────────────────────────────────────────────────────────────────────
// Most venues legally require a Certificate of Insurance from liability-bearing
// vendors, naming the venue as additional insured, ON FILE ~30 days before the
// event. No COI = no load-in — a hard, real-world gate the screen never modeled.
// This tracks the EVENT-SPECIFIC COI as a real GATE (distinct from the vendor's
// general `insuranceStatus` reputation string). Board 2026-06-10: "received" (a
// PDF arrived) is NOT "valid" — the venue gate is that the certificate names the
// venue as additional insured AND covers the event date. So a received-but-
// unverified COI stays AMBER, not green; only a verified cert with coverage
// through the event reads safe. Fields:
//   vendor.coiStatus     = 'received' | 'requested' | 'not_required' (else inferred)
//   vendor.coiVerified   = bool  — a human confirmed venue-as-additional-insured + window
//   vendor.coiExpiryDate = ISO   — coverage valid through
// COI-LOGIC-1: the blunt COI_REQUIRED_CATEGORIES list is retired — requirement
// now comes from vendorCoiRequirement() (service mode + venue requirement),
// so a pickup order can never read "COI missing".
// ─────────────────────────────────────────────────────────────────────────────
// COI-LOGIC-1 — service-mode-aware insurance requirement classification.
// COI is about ON-SITE OPERATIONAL RISK and VENUE REQUIREMENTS, not vendor
// category alone. A restaurant the host picks food up from almost never needs
// a COI; a tent installer almost always does. Uses EXISTING fields only
// (category / name / notes text + event.houseRules/venueNotes + explicit
// vendor.coiStatus) — when the data can't say, it says "check", never
// "missing". This is host guidance, not legal or insurance advice.
const COI_TEXT = (vendor) => [vendor.category, vendor.name, vendor.notes, vendor.serviceNotes]
  .filter(Boolean).join(' · ').toLowerCase();
const RE_PICKUP   = /pick[\s-]?up|carry[\s-]?out|take[\s-]?out|drop[\s-]?off|delivery only|deliver only|to[\s-]?go order/;
// Whole words: "content" is no tent (12/28/2026).
const RE_HIGHRISK = /\btents?\b|\bstag(e|es|ing)\b|\bbounce\b|inflatab|\bpyro|firework|\bgenerators?\b|\btransport(ation)?\b|\bshuttles?\b|\blimos?\b|\blimousines?\b|party bus|\bvalet\b|\bsecurity\b|\bbar\b|bartend|alcohol|open flame|food truck|grill on[\s-]?site|on[\s-]?site cooking/;
const RE_ONSITE   = /cater|venue|rental|furniture|staffing|lighting|\bav\b|production|install|full[\s-]?service|on[\s-]?site/;
// At a private home insurance is not asked unless the venue's words ask (owner, 12/28/2026), except for these three.
const RE_HOME_STILL_ASKS = /\bbounce\b|\binflatables?\b|\btents?\b|\bbar\b|\bbartend|\bmixologist\b/;
// What the three get at home: a question she may ask or wave off, never a required step (reviewer, 12/30/2026; the owner
// has not ruled). To make it a step again, set this to 'required'.
const HOME_ASK_LEVEL = 'home_ask';
const HOME_ASK_COPY = 'It’s your home, so this is your call.';

// The host's recorded insurance status, in the gate's own words. `'n/a'` is a
// host (and seed) spelling of "not required" (Renna audit P0-10): read as an
// unknown explicit status, it fell through to "required" and raised "Insurance
// still needed" beside "No paperwork needed".
const coiStatusOf = (vendor) => {
  const s = vendor && vendor.coiStatus;
  return /^n\/?a$/i.test(String(s || '').trim()) ? 'not_required' : s;
};

export function vendorCoiRequirement(vendor, event) {
  if (!vendor) return null;

  // 0 · Informal helper (friend/family, not a paid booking) — never gate on
  // COI. Outranks even an explicit coiStatus, since HOST-APPROPRIATE-VENDOR-UI
  // hides that control entirely once isInformal is set (App.js VendorModal).
  if (vendor.isInformal) {
    return { level: 'not_needed', reason: 'Informal helper, not a paid vendor booking.', source: 'explicit',
      hostCopy: 'No paperwork needed — this is someone helping out, not a paid vendor.' };
  }

  const t = COI_TEXT(vendor);
  const venueRequires = venueAsksInsurance(event);

  // 1 · Explicit handling always wins — never re-litigate what the host recorded.
  if (coiStatusOf(vendor) === 'not_required') {
    return { level: 'not_needed', reason: 'You marked insurance as not required for this vendor.', source: 'explicit',
      hostCopy: 'Marked not required. Change it here if the venue asks for one.' };
  }
  if (vendor.coiStatus === 'received' || vendor.coiStatus === 'requested') {
    return { level: 'required', reason: 'Insurance is already being tracked for this vendor.', source: 'explicit',
      hostCopy: vendor.coiStatus === 'received' ? 'Certificate received — confirm it covers the event date.' : 'Certificate requested — waiting on the vendor.' };
  }

  // A kind that is never asked (rides home, an inn, a policy, a shop, an order): vendorKinds holds which.
  const kind = vendorKind(vendor);
  if (kind.insurance === 'never' && !isOrderVendor(vendor)) {
    return { level: 'not_needed', reason: 'Nothing to collect here.', source: 'kind',
      hostCopy: 'No insurance to ask for here.' };
  }

  // 2 · The venue's own words outrank everything derived.
  if (venueRequires) {
    return { level: 'required', reason: 'Your venue notes mention an insurance requirement.', source: 'venue',
      hostCopy: 'Ask for a COI — your venue notes say insurance is required.' };
  }

  // An order (a restaurant, a chain, takeout) never works on the property (owner 12/11/2026). After
  // the explicit status and the venue's own words, which outrank it.
  if (isOrderVendor(vendor)) {
    return { level: 'not_needed', reason: 'A food order — the store never works on site.', source: 'service_mode',
      hostCopy: 'No insurance needed for an order.' };
  }

  // 3 · Pickup / delivery / drop-off: the vendor never works on the property.
  if (RE_PICKUP.test(t)) {
    return { level: 'not_needed', reason: 'Pickup or drop-off only — this vendor is not working on-site.', source: 'service_mode',
      hostCopy: 'Insurance probably not needed for pickup or drop-off. Ask only if the venue requires it.' };
  }

  // A private home has no venue asking for a certificate.
  if (isPrivateHome(event)) {
    if (!RE_HOME_STILL_ASKS.test(t)) return { level: 'not_needed', reason: 'Nothing to collect here.', source: 'private_home', hostCopy: '' };
    return { level: HOME_ASK_LEVEL, reason: HOME_ASK_COPY, source: 'private_home', hostCopy: HOME_ASK_COPY };
  }

  // 4 · High operational risk on-site: alcohol service, installed structures,
  //     transport, security, open flame.
  if (RE_HIGHRISK.test(t)) {
    return { level: 'required', reason: 'This vendor creates on-site operational risk (alcohol, installed equipment, transport, security, or open flame).', source: 'service_mode',
      hostCopy: 'Ask for a COI. This vendor creates on-site risk, and most venues require a certificate for it.' };
  }

  // 5 · Working on-site (serving, setting up, installing) — recommended, not asserted.
  if (RE_ONSITE.test(t)) {
    return { level: 'recommended', reason: 'This vendor is working on-site (serving, setting up, or installing).', source: 'service_mode',
      hostCopy: 'Ask about insurance. This vendor will be working on-site, and many venues want a certificate for that.' };
  }

  // 6 · Mixed-risk categories where the mode is unknown: check, never "missing".
  if (/dj|\bband\b|music|entertain/.test(t)) {
    return { level: 'ask_venue', reason: 'Sound equipment and cables sometimes trigger a venue COI requirement.', source: 'category',
      hostCopy: 'Check insurance. Sound equipment and cables may trigger a venue COI requirement.' };
  }
  if (/photo|video/.test(t)) {
    return { level: 'ask_venue', reason: 'A solo photographer may not need a COI, but some venues require one.', source: 'category',
      hostCopy: 'Check venue rules. A solo photographer may not need a COI, but some venues require one.' };
  }
  if (/restaurant|bakery|baker|cake|dessert|floral|florist|flower|decor|food|beverage|drink/.test(t)) {
    return { level: 'ask_venue', reason: 'Whether insurance matters depends on delivery vs. on-site work — the mode is not recorded.', source: 'category',
      hostCopy: 'Check insurance need. It depends on whether this vendor is just delivering or working on-site.' };
  }

  // 7 · Nothing to go on — say so.
  return { level: 'unknown', reason: 'Not enough information to classify this vendor\u2019s insurance need.', source: 'none',
    hostCopy: 'Check insurance need. We need to know whether this vendor is just delivering or working on-site.' };
}

export function getVendorCOIState(vendor, event) {
  const s = coiStateOnFile(vendor, event);
  // Called off (owner 1/1/2027, "hide them"): what is on file stays, and an open state is `quiet`: no warning, no ask,
  // and never 'safe', which reads as verified.
  if (!s || !isCalledOff(event) || (s.level === 'safe' && !s.check)) return s;
  return { ...s, level: 'not_tracked', quiet: true };
}

function coiStateOnFile(vendor, event) {
  if (!vendor) return null;
  // WAIVED (host 2026-07-18): the host decided this vendor doesn't need a COI (or
  // genuinely can't provide one). Honor it — stop surfacing the ask/verify steps.
  if (vendor.coiWaived === true) {
    return { required: false, status: 'waived', label: 'Not needed — you waived it', level: 'safe', dueInDays: null, verified: false, expiry: null, need: 'not_needed' };
  }
  const explicit = coiStatusOf(vendor);
  // COI-LOGIC-1: requirement comes from the service-mode classifier, not the
  // old blunt category list. Explicit host tracking still always wins — except
  // over the informal ruling, which vendorCoiRequirement already says outranks
  // any stored status (a friend helping is never gated on insurance, P0-10).
  const req = vendorCoiRequirement(vendor, event) || { level: 'unknown', hostCopy: '', reason: '', source: 'none' };
  if (explicit === 'not_required' || (req.level === 'not_needed' && (!explicit || vendor.isInformal))) {
    return { required: false, status: 'not_required', label: req.source === 'service_mode' ? 'Probably not needed — pickup/drop-off' : 'Not required', level: 'safe', dueInDays: null, verified: false, expiry: null, need: 'not_needed', hostCopy: req.hostCopy, needReason: req.reason };
  }
  if (!explicit && req.level === 'home_ask') {
    const who = String(vendor.name || '').trim() || 'them';
    return { required: false, check: true, status: 'check', label: `Ask ${who} if they carry insurance`, level: 'safe', dueInDays: null, verified: false, expiry: null, need: req.level, hostCopy: req.hostCopy, needReason: req.reason };
  }
  if (!explicit && (req.level === 'ask_venue' || req.level === 'unknown')) {
    // Mode unknown: never "COI missing" — a calm check nudge that raises no alarms.
    return { required: false, check: true, status: 'check', label: 'Check insurance need', level: 'safe', dueInDays: null, verified: false, expiry: null, need: req.level, hostCopy: req.hostCopy, needReason: req.reason };
  }
  const status = explicit === 'received' ? 'received' : explicit === 'requested' ? 'requested' : 'required';
  const eventDays = event && event.date ? daysFrom(event.date) : null;
  const dueInDays = eventDays === null || isCalledOff(event) ? null : eventDays - 30; // COI due 30 days out
  const verified = vendor.coiVerified === true;
  const expiry = vendor.coiExpiryDate || null;
  const expiresBeforeEvent = !!(expiry && event && event.date
    && new Date(expiry + 'T00:00:00').getTime() < new Date(event.date + 'T00:00:00').getTime());

  if (status === 'received') {
    if (expiresBeforeEvent) {
      // Coverage lapses before the event — worse than not having one.
      return { required: true, status: 'expired', label: `Lapses ${expiry} — before the event`, level: 'critical', dueInDays, verified, expiry };
    }
    if (!verified) {
      // The gap Venue Ops flagged: a PDF arrived but no one confirmed it's VALID.
      return { required: true, status: 'received', label: 'Received — not verified valid', level: 'attention', dueInDays, verified: false, expiry };
    }
    return { required: true, status: 'verified', label: expiry ? `Verified · valid through ${expiry}` : 'Verified valid', level: 'safe', dueInDays, verified: true, expiry };
  }
  const overdue = dueInDays !== null && dueInDays <= 0;
  const soon = dueInDays !== null && dueInDays <= 14;
  let level, label;
  if (status === 'requested') {
    level = overdue ? 'critical' : 'attention';
    label = overdue ? 'Late — chase it' : 'Requested — awaiting';
  } else if (!explicit && req.level === 'recommended') {
    // COI-LOGIC-1: "working on-site" is a recommendation, not a venue mandate —
    // it never escalates to a critical dock-blocker on its own, and the label
    // asks instead of asserting.
    level = 'attention';
    label = 'Ask about insurance';
  } else {
    level = (overdue || soon) ? 'critical' : 'attention';
    label = overdue ? 'Required — not requested' : 'Request it';
  }
  return { required: true, status, label, level, dueInDays, verified: false, expiry, need: req.level, hostCopy: req.hostCopy, needReason: req.reason };
}

/**
 * THE ONE ANSWER TO "DOES INSURANCE HOLD A STEP OPEN?" (batch 2 item 21). No when
 * the host waived it or marked it not needed, when it is in hand and good, and
 * when it is only a recommendation nobody has taken up: that stays on the
 * vendor's page to ask about and holds nothing open.
 */
export function coiHoldsStep(vendor, event) {
  const coi = getVendorCOIState(vendor, event);
  if (!coi || !coi.required || coi.quiet || coi.level === 'safe') return false;
  return !(coi.need === 'recommended' && !coiStatusOf(vendor));
}

/** No certificate to collect from this vendor: waived, not needed, or only a recommendation (the solver's "handled"). */
export function coiNothingToCollect(vendor, event) {
  const coi = getVendorCOIState(vendor, event);
  if (!coi) return false;
  if (coi.status === 'waived' || coi.status === 'not_required') return true;
  return coi.required && coi.need === 'recommended' && !coiStatusOf(vendor);
}

/**
 * The hero's insurance bundle: the first vendor with a step, how many still owe one, out of how many must. A waiver, a
 * "not needed" or a bare recommendation is in none of the three.
 */
export function coiBundle(vendors, event) {
  if (isCalledOff(event)) return { first: null, open: 0, total: 0 };   // 0 of 0, never "all on file"
  const owed = (Array.isArray(vendors) ? vendors : []).filter((v) => {
    if (!v || !String(v.name || '').trim() || v.isInformal) return false;
    const st = getVendorCOIState(v, event);
    return !!(st && st.required) && !coiNothingToCollect(v, event);
  });
  const steps = owed.map((v) => { const act = coiNextAction(v, event, String(v.name).trim()); return act ? { vendor: v, ...act } : null; }).filter(Boolean);
  return { first: steps[0] || null, open: steps.length, total: owed.length };
}

// Centralized COI next-action so the priority ladder and the false-done guard
// agree. Returns {title, consequence, ctaCopy, sourceCategory:'coi'} or null.
export function coiNextAction(vendor, event, vname) {
  const coi = getVendorCOIState(vendor, event);
  if (!coi || !coi.required || coi.quiet || coi.level === 'safe') return null;
  const home = isPrivateHome(event) && !/venue notes/.test(coi.needReason || '');
  if (home && coi.status !== 'received') {
    const asked = coi.status === 'requested';
    return { title: asked ? `Get proof ${vname} is insured.` : `Ask ${vname} if they carry insurance.`, ask: 'Ask about insurance.', consequence: HOME_ASK_COPY, ctaCopy: asked ? 'Mark proof received' : 'Mark asked', sourceCategory: 'coi' };
  }
  if (coi.status === 'requested') {
    return { title: `Get proof ${vname} is insured.`, consequence: 'Most venues won’t let a vendor set up without proof of insurance — and they haven’t sent it yet.', ctaCopy: 'Mark proof received', sourceCategory: 'coi' };
  }
  if (coi.status === 'received') { // received but not verified valid
    return { title: `Check ${vname}'s insurance proof.`, consequence: 'They sent something, but no one has checked that it names your venue and covers the event date yet.', ctaCopy: 'Mark insurance checked', sourceCategory: 'coi' };
  }
  if (coi.status === 'expired') {
    return { title: `Get updated insurance proof from ${vname}.`, consequence: `Their coverage ${coi.label.toLowerCase()} — it needs to run through the event date, or the venue may turn them away.`, ctaCopy: 'Ask for current proof', sourceCategory: 'coi' };
  }
  // required, not yet requested
  if (coi.need === 'recommended') {
    // COI-LOGIC-1: on-site work is a recommendation, not a venue mandate — ask,
    // don't assert.
    // `ask` is the hero's headline for this step, declared (six root causes,
    // cause 1, part 2): it was read off this title by an "Ask … about …" regex.
    return { title: `Ask ${vname} about insurance.`, ask: 'Ask about insurance.', consequence: 'They’ll be working on-site, and many venues want proof of insurance for that. Worth a quick ask.', ctaCopy: 'Mark asked', sourceCategory: 'coi' };
  }
  return { title: `Ask ${vname} for proof of insurance.`, consequence: coi.needReason && /venue notes/.test(coi.needReason) ? 'Your venue notes say insurance is required — the proof should name the venue and cover the event date.' : 'They’ll be working on-site, and most venues want proof of insurance naming the venue, usually ~30 days out.', ctaCopy: 'Mark asked', sourceCategory: 'coi' };
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. Lifecycle stage
// ─────────────────────────────────────────────────────────────────────────────
// Maps real vendor data into the 10-stage brief model.
// The underlying STAGES enum is narrower; we use other signals (commsChecklist
// completion ratio, event date, balancePaid) to advance vendors past Booked
// into Planning / Final Confirmation / Day-Of / Closeout.
// Sprint 56 tone calm-down: friendlier lifecycle labels. "Day-Of Active" was
// operational/military-adjacent; "Post-Event Closeout" was bureaucratic.
// "Event day" and "After the event" read like plain English without losing
// any meaning for pros.
export const VENDOR_LIFECYCLE_STAGES = [
  'Looking',
  'Shortlisted',
  'Selected',
  'Contracting',
  'Booked',
  'Planning',
  'Final Confirmation',
  'Event Day',
  'After the Event',
  'Archived',
];

export function getVendorLifecycleStage(vendor, event) {
  if (!vendor) return 'Inquiry / Needed';
  const status = vendor.status || '';
  const eventDays = event && event.date ? daysFrom(event.date) : null;
  const eventPast = eventDays !== null && eventDays < 0;
  const eventToday = eventDays === 0;
  const eventSoon = !isCalledOff(event) && eventDays !== null && eventDays >= 0 && eventDays <= 14;

  // Post-event states
  if (eventPast) {
    if (vendor.balancePaid === true) return 'Archived';
    return 'After the Event';
  }
  if (eventToday) return 'Event Day';

  // Pre-event states driven by status
  // Lifecycle vocab (2026-06): Lead → Booking → Booked → Locked in. The pros
  // wanted the "missing middle" made obvious — a brand-new vendor is a LEAD (not
  // delinquent "Planning"), and a fully-confirmed one is LOCKED IN. Display-only.
  switch (status) {
    case 'Considering': return 'Lead';
    case 'Quoted':      return 'Lead · quoted';
    case 'Contracted':  return 'Booking';
    case 'Deposit Paid': return 'Booked';
    case 'Not Started':
    case '':
    case undefined:
      return 'Lead';
    default:
      // 'Confirmed' and its canonical synonyms ('Booked', 'Paid') are the
      // LOCKED IN rung. This used to be `case 'Confirmed'` plus a separate
      // `case 'Booked'` returning the lesser 'Booked' stage, with 'Paid'
      // falling through to the default — MEASURED: a 'Paid' vendor (booked AND
      // confirmed by the canonical predicate) rendered 'Booked', one rung below
      // the 'Confirmed' vendor it is defined to be equivalent to.
      if (isVendorConfirmed(vendor)) {
        return eventSoon ? 'Locked in · final check' : 'Locked in';
      }
      // Anything left is off-vocabulary. DELIBERATELY UNCHANGED: this branch
      // still answers 'Booked', which over-claims for a status no predicate in
      // the repo recognises. It is left alone because (a) after the csvParsers
      // intake fix in this same pass nothing can mint such a status any more,
      // and (b) re-labelling it would re-stage vendors already sitting on a
      // legacy value in a real store, which is a data call, not a code call.
      // Locked by test so the over-claim is on the record, not a surprise.
      return 'Booked';
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Challenge summary — readiness across 9 brief categories
// ─────────────────────────────────────────────────────────────────────────────
// Each category returns { level, note }.
//   level: 'safe' | 'attention' | 'critical' | 'not_tracked'
//   note: short consequence-based phrase
//
// Categories per brief: Booking, Communication, Logistics, Scope, Timeline,
// Financial, Documents, Day-of, Closeout.
export function getVendorChallengeSummary(vendor, event) {
  if (!vendor) return {};
  const status = vendor.status || '';
  const isCommitted = isVendorBooked(vendor);   // was a private 4-value list — omitted 'Paid'
  const isConfirmed = isVendorConfirmed(vendor); // was Confirmed|Booked — omitted 'Paid'
  const contractSigned = vendor.contractSigned === true || vendor.contract_signed === true;
  const contractFile = hasContractFile(vendor);
  const depositPaid = vendor.depositPaid === true;
  const balancePaid = vendor.balancePaid === true;
  const payDays = daysFrom(vendor.payDueDate);
  const payOverdue = !isCalledOff(event) && payDays !== null && payDays < 0 && vendorOwes(vendor);
  // Rides home keep their time in their own field (vendorKinds rideFrom); everyone else's is an arrival time.
  const arrivalSet = !!(vendorKind(vendor).card === 'plan' ? rideFrom(vendor) : fieldEither(vendor, 'arrivalTime', 'arrival_time'));
  const eventDays = event && event.date ? daysFrom(event.date) : null;
  const eventPast = eventDays !== null && eventDays < 0;
  const eventClose = eventDays !== null && eventDays >= 0 && eventDays <= 30;
  const cost = vendor.cost || 0;

  // ── Booking ──
  let booking;
  if (isConfirmed && contractSigned) booking = { level: 'safe', note: 'Booked and contract signed.' };
  else if (isConfirmed && !contractSigned) booking = { level: 'attention', note: contractFile ? 'Locked in, contract attached but not marked signed.' : 'Locked in, but no contract on file.' };
  // Reached only when NOT confirmed (the two branches above), so "booked but not
  // confirmed" is exactly isCommitted here — the canonical middle rung, rather
  // than a third private spelling of {Deposit Paid, Contracted}.
  else if (isCommitted) booking = { level: 'attention', note: 'Agreed, not locked in yet.' };
  else if (status === 'Quoted') booking = { level: 'attention', note: 'Got a price — your call to book them or pass.' };
  else if (status === 'Considering' || !status) booking = { level: 'not_started', note: 'Not booked yet.' };
  else booking = { level: 'attention', note: `Status: ${status}.` };

  // ── Communication ──
  const checklistKeys = vendor.commsChecklist ? Object.keys(vendor.commsChecklist) : [];
  const checklistDone = checklistKeys.filter(k => vendor.commsChecklist[k]).length;
  const checklistRatio = checklistKeys.length > 0 ? checklistDone / checklistKeys.length : null;
  const lastLog = (vendor.log || []).slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
  const lastLogDays = lastLog && lastLog.date ? -daysFrom(lastLog.date) : null;
  let communication;
  if (!vendor.contact && !vendor.phone) {
    // A vendor you haven't sourced yet (still 'Considering' / a seeded category
    // placeholder) has no one to reach — missing contact is NOT a crisis until
    // you're actually pursuing them. Otherwise a fresh event seeded with N
    // suggested categories would read as "N critical vendors." Only escalate to
    // critical once the vendor is past the considering stage.
    communication = booking.level === 'not_started'
      ? { level: 'not_started', note: 'Not sourced yet — add a contact when you reach out.' }
      // Color-budget honesty (2026-07-07, "vendor tab has too much red"): a
      // missing contact FIELD is bookkeeping to finish, not a day-blocker —
      // hosts often have the number in their phone. Red is reserved for
      // genuinely critical states (lapsed COI, overdue payment, venue
      // turnaway); this stays amber so one unfilled field can't paint the
      // whole tab red.
      : { level: 'attention', note: 'No contact details on file — add a phone or email so day-of reach-out is one tap.' };
  } else if (checklistRatio !== null && checklistRatio < 0.5 && eventClose) {
    communication = { level: 'attention', note: `Less than half of vendor comms checklist complete with ${eventDays}d left.` };
  } else if (lastLogDays !== null && lastLogDays > 21 && isCommitted && !eventPast && eventClose) {
    // Radio silence only counts as "needs follow-up" when a reconfirm is actually
    // DUE — inside the 30-day window, matching the reconfirm rung in the next-
    // action ladder (getVendorNextAction). Far from the event a confirmed vendor
    // with open channels is SAFE, not amber. Flagging a vendor that hadn't been
    // logged in weeks 3 months out made the readiness count read "needs follow-up"
    // with NO live action behind it (board 2026-06-12: "the count is lying" —
    // Bluebell, fully locked in, was counted as follow-up for a 58-day-old note).
    // Now readiness and the action ladder agree on when staleness matters.
    communication = { level: 'attention', note: `Last touch ${lastLogDays}d ago — reconfirm before the event.` };
  } else if (vendor.contact || vendor.phone) {
    communication = { level: 'safe', note: 'You have a way to reach them.' };
  } else {
    communication = { level: 'not_tracked', note: 'No phone or email for them yet.' };
  }

  // ── Logistics ── (arrival, setup, access — we only really have arrivalTime)
  let logistics;
  if (eventClose && !arrivalSet && isCommitted) {
    logistics = { level: 'attention', note: 'Arrival/setup time not confirmed.' };
  } else if (arrivalSet) {
    logistics = { level: 'safe', note: 'Arrival time set.' };
  } else {
    logistics = { level: 'not_tracked', note: 'No arrival time yet.' };
  }

  // ── Scope ── (we don't have a scope field. Use category presence + budgetCategory match)
  let scope;
  if (!vendor.category) scope = { level: 'attention', note: 'Vendor category not set — scope unclear.' };
  else if (isCommitted) scope = { level: 'safe', note: `${vendor.category} scope agreed via booking.` };
  else scope = { level: 'not_tracked', note: 'Scope locked at booking.' };

  // ── Timeline ── (based on run-of-show match)
  let timeline;
  const rosMatches = (event && event.ros) ? event.ros.filter(r => r.vendorName && vendor.name && r.vendorName.toLowerCase().includes(vendor.name.toLowerCase())).length : 0;
  if (rosMatches > 0) timeline = { level: 'safe', note: `${rosMatches} ${SCHEDULE_WORD} entr${rosMatches === 1 ? 'y' : 'ies'} linked.` };
  else if (isCommitted && eventClose) timeline = { level: 'attention', note: `No ${SCHEDULE_WORD} entries reference this vendor.` };
  else timeline = { level: 'not_tracked', note: `No ${SCHEDULE_WORD} entries yet.` };

  // ── Financial ──
  let financial;
  if (cost === 0 && !isCommitted) financial = { level: 'not_tracked', note: 'No cost set yet.' };
  else if (payOverdue) financial = { level: 'critical', note: `Final payment is ${-payDays} day${payDays === -1 ? '' : 's'} late.` };
  else if (isConfirmed && balancePaid) financial = { level: 'safe', note: 'Paid in full.' };
  else if (isConfirmed && depositPaid && payDays !== null && payDays >= 0 && payDays <= 7) financial = { level: 'attention', note: `Final payment due in ${payDays}d.` };
  // SSOT #1 / R2 — an outstanding balance that NOBODY IS WATCHING is not "safe".
  // This branch used to return level 'safe' with the note "Deposit paid; balance
  // pending." — the note named the outstanding money while the level called it a
  // passing check, and that green fed straight into "All checks passing — ready
  // for event day" on a vendor owed thousands.
  // The honest question is not "has some money moved?" but "is the rest being
  // TRACKED?". With no payDueDate on file — which is the DEFAULT for every vendor
  // the app scaffolds — the answer is no. That is precisely 'not_tracked', and
  // untracked now blocks an all-clear and escalates as the event nears.
  else if (depositPaid && vendorBalance(vendor) > 0 && !vendor.payDueDate) {
    const owed = vendorBalance(vendor);
    financial = { level: 'not_tracked', note: `Deposit paid; $${owed.toLocaleString()} balance has no due date on file.` };
  }
  else if (depositPaid) financial = { level: 'safe', note: 'Deposit paid; balance pending.' };
  else if (isCommitted && !depositPaid) financial = { level: 'attention', note: 'Deposit not yet recorded.' };
  else financial = { level: 'not_tracked', note: 'Nothing paid or due on file yet.' };

  // ── Documents ── (contract + COI compliance gate)
  let documents;
  const coi = getVendorCOIState(vendor, event);
  if (coi && coi.required && coi.level === 'critical') {
    documents = { level: 'critical', note: coi.status === 'expired'
      ? `Insurance ${coi.label.toLowerCase()} — venue will turn them away.`
      : coi.dueInDays !== null && coi.dueInDays <= 0
        ? 'Certificate of insurance is late. The venue may hold them at the door.'
        : 'Insurance certificate not on file before the 30-day venue deadline.' };
  } else if (isConfirmed && !contractSigned) {
    documents = { level: 'attention', note: contractFile ? 'Contract attached, not marked signed.' : 'No contract on file.' };
  } else if (coi && coi.required && coi.level === 'attention') {
    documents = { level: 'attention', note: coi.status === 'received'
      ? 'Insurance certificate received but NOT yet verified valid (venue named + covers the event date).'
      : coi.status === 'requested'
        ? 'Insurance certificate requested — awaiting the document.'
        : 'Insurance certificate still needs to be requested.' };
  } else if (contractSigned) {
    documents = { level: coi && coi.quiet ? 'not_tracked' : 'safe', note: coi && coi.required && coi.status === 'verified' ? 'Contract signed; COI verified valid.' : 'Contract signed.' };
  } else {
    documents = { level: 'not_tracked', note: contractFile ? 'Contract attached, not marked signed.'
      : isCommitted || depositPaid ? 'No contract on file.' : 'Contract not yet expected.' };
  }

  // ── Day-of ── (model doesn't support check-in / setup / arrival actuals)
  let dayOf;
  if (eventPast) dayOf = { level: 'not_tracked', note: 'Day-of details not retained after the event.' };
  else if (eventClose) {
    if (arrivalSet) dayOf = { level: 'safe', note: 'Arrival time set — day-of ready.' }; // Readiness reflectivity (2026-06-10): condition (arrival) satisfied → green, not stuck amber. Live check-in is not_tracked, not an open issue.
    else dayOf = { level: 'attention', note: 'Day-of plan not confirmed.' };
  } else dayOf = { level: 'not_tracked', note: 'Nothing to check until closer to the day.' };

  // ── Closeout ── (no closeout fields exist)
  let closeout;
  if (eventPast) {
    if (balancePaid) closeout = { level: 'safe', note: 'Paid in full.' }; // Readiness reflectivity: condition (paid in full) satisfied → green, not stuck amber.
    else closeout = { level: 'critical', note: 'Final payment not recorded after event.' };
  } else closeout = { level: 'not_tracked', note: 'Nothing to settle until the event is over.' };

  // AN ORDER IS NOT A BOOKING (owner 12/11/2026 6:15). A restaurant or chain order has no
  // contract, deposit, insurance or follow-up chase: it is placed, picked up or delivered, and
  // paid when ordered. Its axes say only that (src/lib/orderVendor.js holds the rule).
  if (isOrderVendor(vendor)) {
    const way = orderWay(vendor);
    const when = way === 'delivery' ? 'Delivery time' : way === 'pickup' ? 'Pickup time' : 'Pickup or delivery time';
    const reach = !!(vendor.phone || vendor.dayOfPhone || vendor.website);
    booking = isConfirmed ? { level: 'safe', note: 'Order placed.' }
      : isCommitted ? { level: 'attention', note: 'Order not placed yet.' }
      : { level: 'not_started', note: 'Not ordered yet.' };
    communication = reach ? { level: 'safe', note: 'You have the store’s number or link.' }
      : { level: 'not_tracked', note: 'Add the store’s phone or ordering link.' };
    logistics = arrivalSet ? { level: 'safe', note: when + ' set.' }
      : eventClose && isCommitted ? { level: 'attention', note: when + ' not set yet.' }
      : { level: 'not_tracked', note: 'No ' + when.toLowerCase() + ' yet.' };
    financial = balancePaid ? { level: 'safe', note: 'Paid.' }
      : cost > 0 ? { level: 'not_tracked', note: 'Paid when you order.' }
      : { level: 'not_tracked', note: 'No cost set yet.' };
    documents = { level: 'safe', note: 'No paperwork for an order.' };
    dayOf = eventClose ? (arrivalSet ? { level: 'safe', note: when + ' set.' } : dayOf) : dayOf;
  }

  // A plan the host ticks off (rides home) has no one to contract, pay ahead or write to.
  const kind = vendorKind(vendor);
  if (kind.card === 'plan') {
    booking = isConfirmed ? { level: 'safe', note: 'Plan set.' } : { level: 'not_started', note: 'No plan yet.' };
    communication = { level: 'safe', note: 'No one to reach.' };
    logistics = arrivalSet ? { level: 'safe', note: 'Time home set.' } : { level: 'not_tracked', note: 'No time home yet.' };
    financial = { level: 'not_tracked', note: cost > 0 ? 'Money set aside.' : 'Nothing set aside.' };
    documents = { level: 'safe', note: 'No paperwork for rides.' };
    closeout = { level: 'not_tracked', note: 'Nothing to settle.' };
    scope = { level: 'safe', note: 'Guests getting home.' };
    timeline = { level: 'not_tracked', note: 'No ' + SCHEDULE_WORD + ' entries yet.' };
  } else if (!kind.time) logistics = { level: 'safe', note: 'No arrival to set.' };

  const axes = { booking, communication, logistics, scope, timeline, financial, documents, dayOf, closeout };
  // Off: what is on file still reads; what is late or wanting is not raised (owner 1/1/2027, "hide them").
  if (!isCalledOff(event)) return axes;
  return Object.fromEntries(Object.entries(axes).map(([k, a]) => [k, a.level === 'critical' || a.level === 'attention' ? { level: 'not_tracked', note: '' } : a]));
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. Overall readiness — derived from challenge summary
// ─────────────────────────────────────────────────────────────────────────────
// Returns { level, label, summary, counts }
//   level: 'safe' | 'attention' | 'critical' | 'not_started' | 'closed'
//   label: human-readable status (e.g. "Needs attention", "Critical", "Ready for day-of")
//   summary: short consequence line
//   counts: { critical, attention, safe, notTracked } across challenge categories
// ─── THE VERDICT IS COMPUTED OVER THE AXES ITS READER CAN SEE ───────────────
//
// `axes` is an optional allow-list of challenge keys. Omitted — which is every
// caller that existed before 2026-09-23, the CRA cockpit included — it is null
// and NOTHING changes: all nine axes, exactly as before.
//
// It exists because hostv2 renders six of the nine (HOST_READINESS_AXES below).
// Filtering only the chips would have shipped a verdict citing evidence the host
// cannot see. MEASURED over 1,568 vendor/event combinations before writing this:
// 208 of them (13.3%) produced a readiness sentence sourced from an axis hostv2
// does not render — "Vendor category not set — scope unclear" (64 cases) and
// "No run-of-show entries reference this vendor" (32), each under a label with
// no chip behind it to explain it.
//
// That is this codebase's recurring defect once more: a verdict derived over a
// different population than the one its reader is looking at. Fixed at the
// source, with ONE ladder — not a second copy that drifts.
// The card's own words for each axis (hostv2 labels the six it shows the same
// way), so a sentence that names an axis says what the host sees.
const AXIS_WORDS = {
  booking: 'booking', communication: 'staying in touch', logistics: 'arrival',
  financial: 'money', documents: 'paperwork', closeout: 'after the event',
  scope: 'what they’re doing', timeline: THE_SCHEDULE, dayOf: 'the day itself',
};

export function getVendorReadiness(vendor, event, axes = null) {
  if (!vendor) return { level: 'not_started', label: 'Not started', summary: '', counts: {} };
  const status = vendor.status || '';
  const eventDays = event && event.date ? daysFrom(event.date) : null;
  const eventPast = eventDays !== null && eventDays < 0;
  const eventToday = eventDays === 0;
  const eventSoon = !isCalledOff(event) && eventDays !== null && eventDays >= 0 && eventDays <= 14;

  const _allAxes = getVendorChallengeSummary(vendor, event);
  const c = axes
    ? Object.fromEntries(Object.entries(_allAxes).filter(([k]) => axes.includes(k)))
    : _allAxes;
  const cats = Object.values(c);
  const critical = cats.filter(x => x && x.level === 'critical').length;
  const attention = cats.filter(x => x && x.level === 'attention').length;
  const safe = cats.filter(x => x && x.level === 'safe').length;
  const notTracked = cats.filter(x => x && x.level === 'not_tracked').length;
  const counts = { critical, attention, safe, notTracked };

  // Closed state — past event + balance paid
  if (eventPast && vendor.balancePaid) {
    return { level: 'closed', label: 'Closed', summary: 'Event complete; vendor paid in full.', counts };
  }

  // Critical state — any category is critical
  if (critical > 0) {
    const first = cats.find(x => x && x.level === 'critical');
    return { level: 'critical', label: 'Critical', summary: first ? first.note : 'Critical issue.', counts };
  }

  // Not started — early lead
  if (status === 'Considering' || !status) {
    return { level: 'not_started', label: 'Not started', summary: 'Not booked yet.', counts };
  }

  // Called off: the flags are hidden, so there is no verdict to give. Never 'Safe' over what is not shown.
  if (isCalledOff(event)) return { level: 'not_tracked', label: '', summary: '', counts };

  // Attention state — Sprint 56 tone calm-down: "Needs attention" reads
  // SaaS-y; "Needs follow-up" is what planners actually say.
  if (attention > 0) {
    let label = 'Needs follow-up';
    if (eventToday) label = 'Day-of follow-up';
    const first = cats.find(x => x && x.level === 'attention');
    return { level: 'attention', label, summary: first ? first.note : 'Items pending.', counts };
  }

  // SSOT #1 / R2 — UNTRACKED IS NOT PASSING.
  // `notTracked` was counted above (line ~452) and then never consulted: this
  // fallthrough claimed "All checks passing — ready for event day" no matter how
  // many checks had never run. A vendor could have 3 of 9 axes untracked (no
  // arrival time, no run-of-show row, an insurance question nobody could classify)
  // and $5,000 outstanding, and still report all-clear.
  //
  // The distinction that matters is TIME. An untracked arrival time 45 days out is
  // not a problem — nothing is due yet, and nagging about it would be noise. The
  // same gap inside the final two weeks is exactly what the host needs to see. So
  // untracked stays quiet early and escalates as the day approaches, rather than
  // being silently scored as a pass.
  const untrackedNames = Object.entries(c)
    .filter(([, v]) => v && v.level === 'not_tracked')
    .map(([k]) => k);
  // The host reads the rows by their card labels, not the engine's keys
  // (cohesion audit #23: "(closeout)").
  const hostNameList = untrackedNames.map((k) => AXIS_WORDS[k] || k).join(', ');

  if (notTracked > 0 && (eventSoon || eventToday)) {
    return {
      level: 'attention',
      label: eventToday ? 'Day-of follow-up' : 'Needs follow-up',
      summary: `Nothing flagged, but ${notTracked} check${notTracked === 1 ? '' : 's'} can’t be made yet${hostNameList ? ` (${hostNameList})` : ''} — not the same as passing, and the day is close.`,
      counts,
    };
  }

  // Safe — leans on event proximity for label. "All checks passing" may ONLY be
  // said when every check actually ran.
  let label = 'Safe';
  if (eventSoon || eventToday) label = 'Ready for day-of';
  const summary = notTracked > 0
    ? `${safe} of ${safe + notTracked} look good · ${notTracked} can’t be checked yet${hostNameList ? ` (${hostNameList})` : ''}.`
    : (eventSoon ? 'All checks passing — ready for event day.' : 'Booking healthy.');
  return { level: 'safe', label, summary, counts };
}

// ─── THE HOST'S SIX AXES ─────────────────────────────────────────────────────
//
// Owner ruling 2026-09-23: port only what is important to a host. The CRA
// cockpit was built for planners and shows all nine. Three are cut, and the
// engine's own comments make the argument for two of them:
//
//   scope    — "we don't have a scope field." It reports whether `category` is
//              filled in. Form completeness dressed as intelligence.
//   timeline — counts run-of-show rows naming the vendor. A planner's
//              cross-reference, not a host worry.
//   dayOf    — DUPLICATE. It and `logistics` both key off `arrivalSet`; two
//              chips, one fact.
//
// `closeout` was ALSO cut in the first scoping pass and is kept here, because
// the measurement said so: it is the single largest source of a host-visible
// verdict with no chip behind it (112 of 208 cases), and its one sentence —
// "Final payment not recorded after event" — is money the host owes. It is the
// only axis that can turn a past event critical. Cutting it would have hidden
// the cause of a red state. The sweep corrected the scope, not the other way
// round.
//
// Order is the engine's own, preserved by the filter: the attention sentence is
// picked by first match, so this list's order IS the host's priority order.
export const HOST_READINESS_AXES = [
  'booking', 'communication', 'logistics', 'financial', 'documents', 'closeout',
];

// The six axes a host is shown, in order, as {key, ...challenge} rows.
export function getHostVendorChallenges(vendor, event) {
  const all = getVendorChallengeSummary(vendor, event);
  return HOST_READINESS_AXES
    .filter((k) => all[k])
    .map((k) => ({ key: k, ...all[k] }));
}

// The verdict over exactly those six. Same shape as getVendorReadiness.
export function getHostVendorReadiness(vendor, event) {
  return getVendorReadiness(vendor, event, HOST_READINESS_AXES);
}

// Which vendor needs the host most, ranked over the same six axes their cards
// show. Helpers are excluded before ranking, not after: an informal helper has
// no contract, deposit or insurance to be judged on (standing rule 2026-08-07),
// so scoring them would let a cousin outrank a caterer on paperwork they were
// never going to file.
export function getHostHighestRiskVendor(vendors = [], event) {
  const paid = (vendors || []).filter((v) => v && !v.isInformal);
  return getHighestRiskVendor(paid, event, HOST_READINESS_AXES);
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. Next action — deterministic priority ladder
// ─────────────────────────────────────────────────────────────────────────────
// Returns { title, consequence, ctaCopy, sourceCategory } or null if vendor is fully closed.
// Priority order per brief:
//   1. Critical day-of issue (we don't have day-of issues as data → skip unless near event)
//   2. Missing required category (planner-level — out of vendor scope, skip)
//   3. Unsigned contract on confirmed vendor
//   4. Deposit/final payment overdue
//   5. Missing day-of contact (we don't have dedicated day-of contact field → use phone presence near event)
//   6. Missing arrival/setup time
//   7. Timeline dependency conflict (catering count drift — handled at CommandCenter; vendor-level here is RoS absence)
//   8. Unanswered required vendor-type question
//   9. Missing required document (no FK exists → conflate with contract)
//   10. Closeout item overdue (past event + unpaid)
//   11. Neutral fallback: Review vendor readiness
export function getVendorNextAction(vendor, event) {
  if (!vendor || isCalledOff(event)) return null;   // off: no next chase
  const status = vendor.status || '';
  const isConfirmed = isVendorConfirmed(vendor); // was Confirmed|Booked — omitted 'Paid'
  const isCommitted = isVendorBooked(vendor);    // same set, one source
  const contractSigned = vendor.contractSigned === true || vendor.contract_signed === true;
  const depositPaid = vendor.depositPaid === true;
  const balancePaid = vendor.balancePaid === true;
  const payDays = daysFrom(vendor.payDueDate);
  const arrivalSet = !!fieldEither(vendor, 'arrivalTime', 'arrival_time');
  const eventDays = event && event.date ? daysFrom(event.date) : null;
  const eventPast = eventDays !== null && eventDays < 0;
  const eventClose = eventDays !== null && eventDays >= 0 && eventDays <= 30;
  const eventVeryClose = eventDays !== null && eventDays >= 0 && eventDays <= 14;
  const vname = vendor.name || 'this vendor';
  const cat = (vendor.category || 'vendor').toLowerCase();

  // Rides home is a plan with one tick.
  if (vendorKind(vendor).card === 'plan') {
    return isConfirmed || eventPast ? null : { title: 'Set the plan for rides home.', consequence: 'Who needs a ride, the pickup spot and the time home.',
      ctaCopy: 'Mark plan set', sourceCategory: 'booking' };
  }
  const asksTime = !!(vendorKind(vendor).time && vendorKind(vendor).time.question);

  // Closeout-overdue first (past event)
  if (eventPast && vendorBalance(vendor) > 0) {
    return {
      title: `Settle final payment with ${vname}.`,
      consequence: 'The event is over and the balance isn’t marked paid. They’re not settled until it is.',
      ctaCopy: 'Mark balance paid',
      sourceCategory: 'closeout',
    };
  }
  if (eventPast && (balancePaid || ((vendor.cost || 0) > 0 && !vendorOwes(vendor)))) {
    return {
      title: `Request deliverables and rate ${vname}.`,
      consequence: 'Post-event follow-up: collect deliverables, send thank-you, decide if this vendor goes on the preferred list.',
      ctaCopy: 'Open closeout',
      sourceCategory: 'closeout',
    };
  }

  // Overdue payment (pre-event)
  if (payDays !== null && payDays < 0 && vendorOwes(vendor)) {
    return {
      title: `Send final payment to ${vname}.`,
      consequence: `Balance was due ${-payDays}d ago. Late payments can affect how the vendor prioritizes your event — better to settle now.`,
      ctaCopy: 'Record payment',
      sourceCategory: 'financial',
    };
  }

  // An order: place it, set the pickup or delivery time, keep the store's number (owner 12/11/2026).
  if (isOrderVendor(vendor) && !eventPast) {
    const way = orderWay(vendor);
    if (!isConfirmed) {
      return { title: `Place the order with ${vname}.`, consequence: 'Call the store or use its ordering link, and give the count.',
        ctaCopy: 'Mark order placed', sourceCategory: 'booking' };
    }
    if (!arrivalSet) {
      return { title: way === 'delivery' ? `Set the delivery time with ${vname}.` : way === 'pickup' ? `Set the pickup time at ${vname}.` : `Set a pickup or delivery time with ${vname}.`,
        consequence: 'So the food lands when the guests do.', ctaCopy: 'Set the time', sourceCategory: 'logistics' };
    }
    if (!(vendor.phone || vendor.dayOfPhone || vendor.website)) {
      return { title: `Add ${vname}’s phone or ordering link.`, consequence: 'So you can reach the store if the order runs late.',
        ctaCopy: 'Add contact', sourceCategory: 'communication' };
    }
    return null;
  }

  // Confirmed, attached and not signed: the signature is the step (review 12/30/2026).
  if (isConfirmed && !contractSigned && hasContractFile(vendor)) {
    return {
      title: `Get ${vname}’s contract signed.`,
      consequence: 'The contract is attached but not marked signed.',
      ctaCopy: 'Mark contract signed',
      sourceCategory: 'documents',
    };
  }

  // Confirmed but no contract
  if (isConfirmed && !contractSigned && !hasContractFile(vendor)) {
    return {
      title: `Get the signed contract from ${vname}.`,
      consequence: 'You marked them locked in, but no contract is on file — the booking record is incomplete and protection is thin.',
      ctaCopy: 'Mark contract signed',
      sourceCategory: 'documents',
    };
  }

  // Certificate of insurance — a hard venue gate. Surface it HIGH in the ladder
  // when critical (overdue request, or coverage that lapses before the event).
  // Lower-severity COI states (requested-awaiting, received-but-unverified) are
  // surfaced by the false-done guard near the end.
  const coiCrit = getVendorCOIState(vendor, event);
  if (isCommitted && coiCrit && coiCrit.required && coiCrit.level === 'critical') {
    const a = coiNextAction(vendor, event, vname);
    if (a) return a;
  }

  // Committed but deposit not recorded
  if (isCommitted && !depositPaid && (vendor.cost || 0) > 0) {
    return {
      title: `Confirm deposit paid to ${vname}.`,
      consequence: 'The booking isn’t secure until the deposit lands.',
      ctaCopy: 'Mark deposit paid',
      sourceCategory: 'financial',
    };
  }

  // Final payment due soon
  if (isCommitted && depositPaid && vendorOwes(vendor) && payDays !== null && payDays >= 0 && payDays <= 7) {
    return {
      title: `Final payment due in ${payDays}d to ${vname}.`,
      consequence: 'Final payment due before vendor is fully secured.',
      ctaCopy: 'Record payment',
      sourceCategory: 'financial',
    };
  }

  // Missing arrival/setup time near event
  if (isCommitted && asksTime && !arrivalSet && eventVeryClose) {
    return {
      title: `Confirm arrival time for ${vname}.`,
      consequence: 'Arrival time missing — timeline readiness cannot be trusted in the last two weeks.',
      ctaCopy: 'Set arrival time',
      sourceCategory: 'logistics',
    };
  }

  // Vendor unconfirmed and event approaching
  if (!isConfirmed && (status === 'Quoted' || status === 'Considering') && eventClose) {
    return {
      title: `Decide on ${vname}.`,
      consequence: `Currently ${status.toLowerCase()}. The closer to the event, the harder it gets to find another option if this one falls through.`,
      ctaCopy: 'Open vendor',
      sourceCategory: 'booking',
    };
  }

  // No run-of-show coverage for committed vendor near event
  const rosMatches = (event && event.ros) ? event.ros.filter(r => r.vendorName && r.vendorName.toLowerCase().includes((vendor.name || '').toLowerCase())).length : 0;
  if (isCommitted && rosMatches === 0 && eventVeryClose) {
    return {
      title: `Add ${vname} to ${THE_SCHEDULE}.`,
      consequence: `This vendor isn't on ${THE_SCHEDULE} yet — adding them makes sure their setup is included in the day-of timeline.`,
      ctaCopy: 'Open timeline',
      sourceCategory: 'timeline',
      route: { tab: 'Timeline' },
    };
  }

  // Unanswered category questions near event
  if (isCommitted && eventClose) {
    const questions = getVendorRequiredQuestions(vendor, event);
    const unanswered = questions.find(q => q.status === 'unknown' || q.status === 'missing');
    if (unanswered) {
      return {
        title: unanswered.actionTitle || `Confirm: ${unanswered.question}`,
        consequence: unanswered.consequence || `${cat} prep is incomplete without this answer.`,
        ctaCopy: unanswered.ctaCopy || 'Open vendor',
        sourceCategory: 'scope',
      };
    }
  }

  // Communication stale near event
  if (isCommitted && eventClose) {
    const lastLog = (vendor.log || []).slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
    const lastLogDays = lastLog && lastLog.date ? -daysFrom(lastLog.date) : null;
    if (lastLogDays !== null && lastLogDays > 21) {
      return {
        title: `Send a reconfirmation to ${vname}.`,
        consequence: `Last touch ${lastLogDays}d ago. Checking in 14–30 days out catches small changes before they become day-of surprises.`,
        ctaCopy: 'Log reconfirmation',
        sourceCategory: 'communication',
      };
    }
  }

  // ── "FALSE DONE" GUARD (board 2026-06-10, pros' #1 safety bug) ──────────────
  // Before declaring "no blockers", honestly check whether anything is still
  // amber. The old fallback said "No blockers detected" while the vendor chip
  // was still amber (booking unconfirmed, COI requested-not-received) — telling
  // the planner they were DONE when they weren't. Absence of a *critical* item
  // is NOT readiness. Surface the most important remaining attention item — COI
  // first (the #1 reason a vendor is turned away at load-in).
  const ch = getVendorChallengeSummary(vendor, event);
  // COI first (the #1 reason a vendor is turned away). Covers requested-awaiting,
  // received-but-unverified ("verify it's valid"), and expired states.
  if (isCommitted) {
    const coiA = coiNextAction(vendor, event, vname);
    if (coiA) return coiA;
  }
  if (isCommitted && ch.booking && ch.booking.level === 'attention') {
    return {
      title: `Confirm ${vname} is fully booked.`,
      // Not the booking row's own sentence again: the card shows that row
      // right below this line (cohesion audit #61).
      consequence: 'Ask them to confirm, then set them to Locked in.',
      ctaCopy: 'Mark confirmed',
      sourceCategory: 'booking',
    };
  }
  const stillOpenEntries = Object.entries(ch).filter(([, v]) => v && (v.level === 'attention' || v.level === 'critical'));
  const stillOpen = stillOpenEntries.map(([, v]) => v);
  const stillOpenKey = stillOpenEntries.length ? stillOpenEntries[0][0] : null;
  if (stillOpen.length > 0) {
    return {
      title: `Follow up with ${vname}.`,
      // Names the row that is open rather than repeating its sentence, which
      // the card already shows (cohesion audit #61: one sentence, four times).
      consequence: `${AXIS_WORDS[stillOpenKey] ? 'Start with ' + AXIS_WORDS[stillOpenKey] + '.' : 'One thing is still open.'}`,
      ctaCopy: 'Open vendor',
      sourceCategory: 'review',
    };
  }

  // Truly clear — every category is safe/not-applicable. Only NOW is it "done".
  return {
    title: `${vname} is on track.`,
    consequence: 'No open items. Spot-check before event day.',
    ctaCopy: 'Open vendor',
    sourceCategory: 'review',
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// 4b. Actionable next step — what the CTA actually DOES when clicked
// ─────────────────────────────────────────────────────────────────────────────
// Sprint 56d — pushed deeper. The CTAs now do the actual thing, not just
// record that the planner did it manually.
//
// Action kinds:
//   'payment'  — open a payment-method picker; each method either deep-links
//                to the payment rail (Venmo/PayPal/Cash App) or shows
//                copy-paste instructions (Zelle/Check/Wire). After the
//                planner sends payment externally, they confirm "I sent it"
//                which flips balancePaid + logs the method used.
//   'contract' — expand to 3 options: paste contract link (saves to
//                vendor.contractUrl + marks signed), mark received offline,
//                or email the vendor for signature (mailto: with template).
//   'arrival'  — expand to an inline time picker. Save updates
//                vendor.arrivalTime + logs.
//   'patch'    — one-click vendor mutation (mark deposit paid, mark confirmed).
//                Kept for cases where there's nothing more to do.
//   'log'      — one-click log entry (reconfirmation sent, deliverables
//                requested). No vendor field changes.
//   'edit'     — open the full Vendor editor for category-specific work
//                that doesn't fit inline (timeline, scope questions).
//
// Step shape:
//   {
//     kind, ctaLabel,
//     patch?,          // for 'patch'
//     logText?,        // for 'patch'+'log'+'arrival'+'payment'
//     editHint?,       // for 'edit'
//     amount?,         // for 'payment' — pre-filled amount
//     amountLabel?,    // for 'payment' — "Balance due" or "Deposit"
//     contractContext? // for 'contract' — vendor name, email, etc.
//   }
export function getActionableNextStep(nextAction, vendor) {
  if (!nextAction || !vendor) return null;
  const cat = nextAction.sourceCategory;
  const vname = vendor.name || 'vendor';

  // ── Closeout (post-event paid) — deliverables follow-up log only ──
  if (cat === 'closeout' && vendor.balancePaid === true) {
    return {
      kind: 'log',
      ctaLabel: 'Log follow-up sent',
      logText: `Post-event follow-up sent to ${vname}: requested deliverables and shared thank-you.`,
    };
  }

  // ── Closeout / financial — actually pay the balance ──
  if ((cat === 'closeout' || cat === 'financial') && !vendor.balancePaid && vendor.depositPaid) {
    const balanceAmt = vendorBalance(vendor);
    return {
      kind: 'payment',
      ctaLabel: 'Send payment',
      amount: balanceAmt,
      amountLabel: 'Balance due',
      target: 'balance',
    };
  }

  // ── Financial: deposit not yet recorded — actually pay the deposit ──
  if (cat === 'financial' && !vendor.depositPaid) {
    const depositAmt = vendor.depositAmt
      || (vendor.cost ? Math.round(vendor.cost * 0.3) : 0); // default 30%
    return {
      kind: 'payment',
      ctaLabel: 'Send deposit',
      amount: depositAmt,
      amountLabel: 'Deposit',
      target: 'deposit',
    };
  }

  // ── COI: certificate of insurance gate — one-click request/receive ──
  if (cat === 'coi') {
    // No event in scope here; derive status from vendor fields (expiry-vs-event
    // is handled where the action TITLE is built, in coiNextAction).
    const coi = getVendorCOIState(vendor, null);
    const st = coi ? coi.status : (vendor.coiStatus || 'required');
    if (st === 'requested') {
      // PDF arrives → mark received (still NOT verified valid).
      return { kind: 'patch', ctaLabel: 'Mark COI received', patch: { coiStatus: 'received' }, logText: `Certificate of insurance received from ${vname} — needs verifying (venue named + covers the event date).` };
    }
    if (st === 'received' || st === 'expired') {
      // Verify validity — requires the expiry date + a human check, so open the
      // editor (you can't one-click "valid"). This is the real gate.
      return { kind: 'edit', ctaLabel: st === 'expired' ? 'Request current COI' : 'Verify COI', editHint: 'Confirm it names the venue as additional insured and covers the event date, then set "verified" + the expiry.' };
    }
    return { kind: 'patch', ctaLabel: 'Mark COI requested', patch: { coiStatus: 'requested' }, logText: `Requested a certificate of insurance from ${vname} (naming the venue as additional insured).` };
  }

  // ── Documents: contract not on file — paste URL or email for signature ──
  if (cat === 'documents') {
    const contractSigned = vendor.contractSigned === true || vendor.contract_signed === true;
    if (!contractSigned) {
      return {
        kind: 'contract',
        ctaLabel: 'Handle contract',
      };
    }
  }

  // ── Booking: vendor unconfirmed and event close — one-click confirm ──
  // isVendorConfirmed, not a bare two-value comparison: this is a WRITE CTA. The
  // old test omitted 'Paid', so the cockpit offered "Mark confirmed" (patching
  // status to 'Confirmed') on a vendor the canonical predicate already calls
  // confirmed — an action whose work was already done.
  if (cat === 'booking' && !isVendorConfirmed(vendor)) {
    return {
      kind: 'patch',
      ctaLabel: 'Mark confirmed',
      patch: { status: 'Confirmed' },
      logText: `Marked Confirmed via vendor cockpit (was ${vendor.status || 'unset'}).`,
    };
  }

  // ── Communication: stale — log a reconfirmation send ──
  if (cat === 'communication') {
    return {
      kind: 'log',
      ctaLabel: 'Log reconfirmation sent',
      logText: `Reconfirmation message sent to ${vname}.`,
    };
  }

  // ── Logistics: missing arrival time — inline time picker ──
  if (cat === 'logistics') {
    return {
      kind: 'arrival',
      ctaLabel: 'Set arrival time',
    };
  }

  // ── Scope: unanswered category question — open editor ──
  if (cat === 'scope') {
    return {
      kind: 'edit',
      ctaLabel: 'Open vendor details',
      editHint: 'Answer the category-specific questions in the vendor editor.',
    };
  }

  // ── Timeline: not on RoS — for now, open editor; future: cross-tab nav ──
  if (cat === 'timeline') {
    return {
      kind: 'edit',
      ctaLabel: 'Open vendor details',
      editHint: `Add this vendor to ${THE_SCHEDULE} by hand for now.`,
    };
  }

  // ── Universal fallback — the app must ALWAYS offer a next step ──────────────
  // Board 2026-06-12 ("the first CTA isn't actionable" / "the app should always
  // tell you the next step"): a Next-action card must NEVER render without a
  // working CTA. Whatever the category — including the 'review' / spot-check
  // fallback from getVendorNextAction — opening the vendor editor lets the
  // planner resolve the open item and clear "needs follow-up". No dead cards.
  return {
    kind: 'edit',
    ctaLabel: 'Review & update',
    editHint: 'Update the open item to clear follow-up.',
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. Planning state — what must be true before event day
// ─────────────────────────────────────────────────────────────────────────────
// Returns array of { key, label, status, value, consequence? }
//   status: 'done' | 'pending' | 'missing' | 'not_tracked'
export function getVendorPlanningState(vendor, event) {
  if (!vendor) return [];
  const status = vendor.status || '';
  const isConfirmed = isVendorConfirmed(vendor); // was Confirmed|Booked — omitted 'Paid'
  const isCommitted = isVendorBooked(vendor);    // same set, one source
  const contractSigned = vendor.contractSigned === true || vendor.contract_signed === true;
  const depositPaid = vendor.depositPaid === true;
  const balancePaid = vendor.balancePaid === true;
  const arrivalTime = fieldEither(vendor, 'arrivalTime', 'arrival_time');
  const coi = getVendorCOIState(vendor, event);

  // An order's plan is the order itself (owner 12/11/2026): placed, timed, reachable, paid.
  if (isOrderVendor(vendor)) {
    const way = orderWay(vendor);
    const when = way === 'delivery' ? 'Delivery time' : way === 'pickup' ? 'Pickup time' : 'Pickup or delivery time';
    const reach = vendor.phone || vendor.dayOfPhone || vendor.website;
    return [
      { key: 'selected', label: 'Order placed', status: isConfirmed ? 'done' : 'missing', value: isConfirmed ? 'Placed' : 'Not yet' },
      { key: 'arrival', label: when, status: arrivalTime ? 'done' : 'missing', value: arrivalTime || 'Not set' },
      { key: 'contact', label: 'Store phone or ordering link', status: reach ? 'done' : 'missing', value: reach || 'Not added' },
      { key: 'balance', label: 'Paid', status: balancePaid ? 'done' : 'pending', value: balancePaid ? 'Paid' : 'Paid when you order' },
    ];
  }

  if (vendorKind(vendor).card === 'plan') {
    return [
      { key: 'selected', label: 'Plan set', status: isConfirmed ? 'done' : 'missing', value: isConfirmed ? 'Set' : '' },
      { key: 'arrival', label: 'Rides home from', status: rideFrom(vendor) ? 'done' : 'pending', value: rideFrom(vendor) },
    ];
  }

  const keep = (row) => !(row.key === 'arrival' && !vendorKind(vendor).time);
  return [
    {
      key: 'selected',
      label: 'Vendor selected',
      status: isCommitted ? 'done' : (status === 'Quoted' ? 'pending' : 'missing'),
      value: status || '—',
    },
    {
      key: 'scope',
      label: 'Scope confirmed',
      status: isCommitted ? 'done' : 'pending',
      value: vendor.category ? `${vendor.category} scope` : 'Category not set',
      consequence: isCommitted ? undefined : 'Scope locks at booking.',
    },
    {
      key: 'contract',
      label: 'Contract signed',
      status: contractSigned ? 'done' : (isConfirmed ? 'missing' : 'pending'),
      value: contractSigned ? 'Signed' : hasContractFile(vendor) ? 'Attached, not marked signed' : (isConfirmed ? 'Not attached' : 'Awaiting booking'),
      consequence: !contractSigned && isConfirmed ? 'Booking record is incomplete without a signed contract.' : undefined,
    },
    {
      // Payment stage 1 — deposit (books the date). Board #5: carry a real due
      // date so it's a scheduled stage, not a guess.
      key: 'deposit',
      label: 'Deposit (books the date)',
      status: depositPaid ? 'done' : (isCommitted ? 'missing' : 'pending'),
      value: depositPaid ? 'Paid'
        : vendor.depositAmt
          ? `$${vendor.depositAmt.toLocaleString()} due${vendor.depositDueDate ? ` ${vendor.depositDueDate}` : ''}`
          : 'Not recorded',
      consequence: !depositPaid && isCommitted ? 'Booking is not fully secured until deposit lands.' : undefined,
    },
    {
      // Payment stage 2 — final balance (typically due 2–4 weeks out).
      key: 'balance',
      label: 'Final payment',
      status: balancePaid ? 'done' : (vendor.payDueDate ? 'pending' : 'not_tracked'),
      value: balancePaid ? 'Paid'
        : vendor.payDueDate
          ? (() => { const d = daysFrom(vendor.payDueDate); return d !== null && d >= 0 ? `Due ${vendor.payDueDate} · in ${d}d` : `Due ${vendor.payDueDate}`; })()
          : 'No due date set',
    },
    {
      key: 'primaryContact',
      label: 'Primary contact',
      status: (vendor.contactName || vendor.contact) ? 'done' : 'missing',
      value: vendor.contactName || vendor.contact || 'Not set',
      consequence: !vendor.contactName && !vendor.contact ? 'No one to reach if anything changes.' : undefined,
    },
    {
      key: 'dayOfContact',
      label: 'Day-of contact',
      // Model has no separate day-of contact. Use phone presence as proxy, but
      // flag it as 'not_tracked' so the user knows we don't have a dedicated field.
      status: 'not_tracked',
      value: vendor.phone ? `Likely: ${vendor.phone}` : 'Not tracked yet',
      consequence: 'No one to call if setup is delayed (dedicated day-of contact field coming).',
    },
    {
      key: 'arrival',
      label: 'Arrival / setup time',
      status: arrivalTime ? 'done' : (isCommitted ? 'missing' : 'pending'),
      value: arrivalTime || 'Not tracked yet',
      consequence: !arrivalTime && isCommitted ? 'Timeline readiness cannot be trusted without arrival times.' : undefined,
    },
    {
      key: 'logistics',
      label: 'Venue / logistics needs',
      status: 'not_tracked',
      value: 'Not tracked yet',
      consequence: 'Load-in route, power, parking, kitchen access — to be added.',
    },
    {
      key: 'coi',
      label: 'Insurance certificate (COI)',
      // 'done' ONLY when verified valid (level safe). Received-but-unverified is
      // pending; overdue/expired is missing.
      status: !coi || !coi.required ? 'done'
        : coi.level === 'safe' ? 'done'
        : coi.level === 'critical' ? 'missing' : 'pending',
      value: coi && coi.need === 'home_ask' ? 'Your call' : !coi || !coi.required ? 'Not required for this vendor'
        : coi.label + (coi.status !== 'verified' && coi.dueInDays !== null && coi.dueInDays > 0 && coi.status !== 'received' ? ` · due in ${coi.dueInDays}d` : ''),
      consequence: coi && coi.required && coi.level !== 'safe'
        ? (coi.status === 'received'
            ? 'A PDF arrived but no one confirmed it names the venue and covers the event date — "received" is not "valid".'
            : 'Most venues hold vendors at the door without a current COI naming the venue.')
        : undefined,
    },
  ].filter(keep);
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. Day-of state — what we need when the event is live
// ─────────────────────────────────────────────────────────────────────────────
// Model has almost no day-of fields. Be honest: most items return 'not_tracked'
// with a label explaining what they'd be when the model supports them.
export function getVendorDayOfState(vendor, event) {
  if (!vendor) return [];
  const arrivalTime = fieldEither(vendor, 'arrivalTime', 'arrival_time');
  const eventDays = event && event.date ? daysFrom(event.date) : null;
  const eventToday = eventDays === 0;
  const eventPast = eventDays !== null && eventDays < 0;
  const eventClose = eventDays !== null && eventDays >= 0 && eventDays <= 30;
  // Operational reality (board 2026-06-10 #6): real day-of planning fields.
  const onSiteName  = fieldEither(vendor, 'onSiteContactName', 'onsiteContactName');
  const onSitePhone = fieldEither(vendor, 'onSitePhone', 'onsitePhone');
  const loadInOrder = fieldEither(vendor, 'loadInOrder', 'load_in_order');
  const reportsTo   = fieldEither(vendor, 'reportsTo', 'reports_to');
  // "Plan now" items are missing (not just untracked) once the event is close.
  const planStatus = (val) => val ? 'done' : (eventClose ? 'missing' : 'pending');

  return [
    {
      key: 'expectedArrival',
      label: 'Arrival / setup time',
      status: arrivalTime ? 'done' : (eventClose ? 'missing' : 'pending'),
      value: arrivalTime || (eventToday ? 'Not set — needed today' : 'Not set'),
      consequence: !arrivalTime && eventClose ? `${SCHEDULE} timing cannot be trusted without an arrival time.` : undefined,
    },
    {
      key: 'loadInOrder',
      label: 'Load-in order',
      status: planStatus(loadInOrder),
      value: loadInOrder || (eventClose ? 'Not set — sequence load-in' : 'Not set yet'),
      consequence: !loadInOrder && eventClose ? 'Vendors arriving out of order block the dock and each other.' : undefined,
    },
    {
      key: 'onSiteContact',
      label: 'On-site contact',
      status: (onSiteName || onSitePhone) ? 'done' : (vendor.phone ? 'pending' : (eventClose ? 'missing' : 'pending')),
      value: (onSiteName || onSitePhone)
        ? `${onSiteName || vendor.name}${onSitePhone ? ` · ${onSitePhone}` : ''}`
        : (vendor.phone ? `Default: ${vendor.contactName || vendor.name} · ${vendor.phone}` : 'No on-site contact set'),
      consequence: !onSiteName && !onSitePhone && !vendor.phone && eventClose ? 'No one to call if setup is delayed on the day.' : undefined,
    },
    {
      key: 'reportsTo',
      label: 'Reports to',
      status: planStatus(reportsTo),
      value: reportsTo || (eventClose ? 'Not set — assign a point person' : 'Not set yet'),
    },
    {
      key: 'actualArrival',
      label: 'Checked in on the day',
      status: 'not_tracked',
      value: eventPast ? 'Not retained' : 'Tracked live on event day',
    },
    {
      key: 'strike',
      label: 'Strike / load-out',
      status: 'not_tracked',
      value: 'Tracked live on event day',
    },
  ];
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. Closeout state — what must happen after the event
// ─────────────────────────────────────────────────────────────────────────────
export function getVendorCloseoutState(vendor, event) {
  if (!vendor) return [];
  const balancePaid = vendor.balancePaid === true;
  const eventDays = event && event.date ? daysFrom(event.date) : null;
  const eventPast = eventDays !== null && eventDays < 0;

  return [
    {
      key: 'finalInvoice',
      label: 'Final invoice received',
      status: 'not_tracked',
      value: 'Not tracked yet',
    },
    {
      key: 'finalPayment',
      label: 'Final payment',
      status: balancePaid ? 'done' : (eventPast ? 'missing' : 'pending'),
      value: balancePaid ? 'Paid' : (eventPast ? 'Late' : 'Pending event close'),
    },
    {
      key: 'gratuity',
      label: 'Tip',
      status: 'not_tracked',
      value: tipAfterWords(vendor),
    },
    {
      key: 'deliverables',
      label: 'Deliverables received',
      status: 'not_tracked',
      value: 'Not tracked yet',
    },
    {
      key: 'issues',
      label: 'Issues / disputes',
      status: 'not_tracked',
      value: 'Not tracked yet',
    },
    {
      key: 'thankYou',
      label: 'Thank-you / follow-up',
      status: 'not_tracked',
      value: 'Not tracked yet',
    },
    {
      key: 'rating',
      label: 'Vendor rating',
      status: 'not_tracked',
      value: 'Not tracked yet',
    },
    {
      key: 'preferredFlag',
      label: 'Preferred vendor flag',
      status: 'not_tracked',
      value: 'Not tracked yet',
    },
    {
      key: 'closeoutNotes',
      label: 'Closeout notes',
      status: 'not_tracked',
      value: 'Not tracked yet',
    },
  ];
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. Linked event work
// ─────────────────────────────────────────────────────────────────────────────
// Returns { timeline, decisions, tasks, communication, budget, documents }
// Each is array of { id?, label, note? } or 'not_tracked' marker.
export function getVendorLinkedWork(vendor, event) {
  if (!vendor || !event) return { timeline: [], decisions: [], tasks: [], communication: [], budget: [], documents: [] };
  const vname = (vendor.name || '').toLowerCase();
  const vcat = (vendor.category || '').toLowerCase();
  const vbcat = (vendor.budgetCategory || '').toLowerCase();

  // Timeline / RoS entries matching this vendor by name
  const timeline = (event.ros || [])
    .filter(r => r.vendorName && vname && r.vendorName.toLowerCase().includes(vname))
    .map(r => ({ id: r.id, label: r.title || r.activity || `${SCHEDULE} entry`, note: r.time ? `${r.time}` : undefined }));

  // Decisions linked by vendor name or category mention in title
  const decisions = (event.decisions || event.approvals || [])
    .filter(d => {
      const t = (d.title || '').toLowerCase();
      return (vname && t.includes(vname)) || (vcat && t.includes(vcat));
    })
    .map(d => ({ id: d.id, label: d.title || 'Decision', note: d.status || d.urgency }));

  // Tasks / checklist
  const tasks = (event.checklist || event.tasks || [])
    .filter(t => {
      const txt = (t.text || t.title || '').toLowerCase();
      return (vname && txt.includes(vname)) || (vcat && txt.includes(vcat));
    })
    .map(t => ({ id: t.id, label: t.text || t.title, note: t.done ? 'Done' : (t.due ? `Due ${t.due}` : undefined) }));

  // Communication threads (commVendor + commClient with vendor channel)
  const communication = [
    ...(event.commVendor || []),
    ...(event.commClient || []).filter(m => m.channel === 'vendor'),
  ]
    .filter(m => {
      const txt = ((m.subject || '') + ' ' + (m.body || '') + ' ' + (m.to || '') + ' ' + (m.from || '')).toLowerCase();
      return vname && txt.includes(vname);
    })
    .slice(0, 5)
    .map(m => ({ id: m.id, label: m.subject || m.body?.slice(0, 60) || 'Message', note: m.date || undefined }));

  // Budget items by budgetCategory
  const budget = (event.budget || [])
    .filter(b => {
      const cat = (b.category || b.name || '').toLowerCase();
      return vbcat && cat.includes(vbcat);
    })
    .slice(0, 5)
    .map(b => ({ id: b.id, label: b.name || b.category || 'Budget item', note: b.amount ? `$${b.amount.toLocaleString()}` : undefined }));

  // Documents — no FK exists. Try kind/title heuristics.
  const documents = (event.documents || [])
    .filter(d => {
      const t = ((d.title || '') + ' ' + (d.notes || '')).toLowerCase();
      return (vname && t.includes(vname)) || (vcat && t.includes(vcat));
    })
    .map(d => ({ id: d.id, label: d.title || d.kind, note: d.status }));

  return { timeline, decisions, tasks, communication, budget, documents };
}

// ─────────────────────────────────────────────────────────────────────────────
// 9. Highest-risk vendor
// ─────────────────────────────────────────────────────────────────────────────
// Used by the command strip CTA: "Start with highest-risk vendor".
// Rank by readiness severity, then by event proximity.
// `axes` behaves exactly as it does on getVendorReadiness: omitted, nothing
// changes for any existing caller. Passed, the ranking is decided by the same
// axes the reader renders — otherwise the host is told "Fired Up needs you most"
// on the strength of a run-of-show row they will never see, which is the
// wrong-population defect one level up from where it was fixed for one card.
export function getHighestRiskVendor(vendors = [], event, axes = null) {
  if (!vendors || vendors.length === 0) return null;
  const scored = vendors.map(v => {
    const r = getVendorReadiness(v, event, axes);
    const levelRank = { critical: 1000, attention: 500, not_started: 100, safe: 0, closed: -100 }[r.level] || 0;
    // Higher rank = more urgent. Tiebreak by criticals count.
    const score = levelRank + (r.counts.critical || 0) * 50 + (r.counts.attention || 0) * 5;
    return { v, score, readiness: r };
  });
  scored.sort((a, b) => b.score - a.score);
  const top = scored[0];
  if (!top || top.score <= 0) return null;
  return { vendor: top.v, readiness: top.readiness };
}

// ─────────────────────────────────────────────────────────────────────────────
// 10. Vendor portfolio summary — counts for the command strip
// ─────────────────────────────────────────────────────────────────────────────
export function getVendorPortfolioSummary(vendors = [], event) {
  const summary = { total: vendors.length, safe: 0, attention: 0, critical: 0, notStarted: 0, closed: 0 };
  for (const v of vendors) {
    const r = getVendorReadiness(v, event);
    if (r.level === 'critical') summary.critical++;
    else if (r.level === 'attention') summary.attention++;
    else if (r.level === 'safe') summary.safe++;
    else if (r.level === 'not_started') summary.notStarted++;
    else if (r.level === 'closed') summary.closed++;
  }
  return summary;
}

/**
 * The insurance line as the host reads it: label, then the engine's copy —
 * unless the copy already starts with the label (owner's demo, 11/16/2026:
 * "Ask about insurance — Ask about insurance. This vendor…").
 */
export function coiLine(coi) {
  const label = String((coi && coi.label) || '').trim();
  const copy = String((coi && coi.hostCopy) || '').trim();
  if (!copy) return label;
  if (!label || copy.toLowerCase().startsWith(label.toLowerCase())) return copy;
  return label + ' — ' + copy;
}
