// ─── Vendor Accountability Derivation Helpers ──────────────────────────────
// Sprint 61.A Phase A. Pure functions that read vendor + event + promise
// state and return: expected promises, accountability tier, missing proof,
// follow-up questions, brief readiness, conflicts, next action.

// An order (restaurant, chain, takeout) has no promises to chase either (owner 12/11/2026).
import { isOrderVendor } from '../orderVendor.js';
import { getVendorPlaybook, normalizeCategory, UNIVERSAL_VENDOR_QUESTIONS } from './playbooks.js';
import { makePromise, PROMISE_STATUS_SEVERITY } from './promiseModel.js';
import { daysUntil, localISO, usShortDate } from '../dates.js';
import { isVendorBooked } from '../workstreams.js';
import { tastingRuledOut, foodListSaidSent } from '../playbooks/serviceStyles';

// Internal accountability tier (machine-internal). UI maps to display labels.
export const ACCOUNTABILITY_TIERS = Object.freeze([
  'on_track',
  'needs_proof',
  'needs_follow_up',
  'at_risk',
  'missed_promise',
]);

export const ACCOUNTABILITY_LABEL = Object.freeze({
  on_track:        'On track',
  needs_proof:     'Needs proof',
  needs_follow_up: 'Needs follow-up',
  at_risk:         'At risk',
  missed_promise:  'Missed promise',
});

// ─── Utilities ────────────────────────────────────────────────────────────
// One reader: daysUntil() in lib/dates.js. This was a private copy — correct, but a
// private copy is how vendorIntelligence's copy drifted into announcing "Event Day" the
// day before. Correct-and-duplicated is one edit away from wrong-and-duplicated.
// (Also: `new Date(iso)` parsed a bare YYYY-MM-DD as UTC — the CommunicationHub bug.)

function isPast(iso) {
  if (!iso) return false;
  return daysUntil(iso) < 0;
}

// ──────────────────────────────────────────────────────────────────────────
// 1. deriveVendorExpectedPromises
// Returns the full set of promise records the planner SHOULD have for a
// given vendor + event, regardless of whether any have been created yet.
// Each entry is shaped like a Promise — callers can persist them as is.
// ──────────────────────────────────────────────────────────────────────────
export function deriveVendorExpectedPromises(vendor, event) {
  if (!vendor || !event) return [];
  // Informal helper (friend/family, not a paid booking) — never expect
  // professional promises. Mirrors vendorCoiRequirement's isInformal gate
  // (vendorIntelligence.js) at the accountability-engine root.
  if (vendor.isInformal || isOrderVendor(vendor)) return [];
  const playbook = getVendorPlaybook(vendor.category);
  const eventDate = event.date || null;
  // A DEADLINE IS NEVER EARLIER THAN THE PLAN (run 2, R2-11): an event created
  // a day out had every vendor promise "overdue" — "Final guest count overdue
  // (2026-10-31)" — for a deadline that passed before the vendor existed. When
  // the usual lead time is already gone, the promise is due the day planning
  // began: "due now", never "late" for something no one could have done.
  const began = (() => {
    const at = vendor.createdAt || event.createdAt;
    const d = at ? new Date(at) : null;
    return d && !isNaN(d) ? localISO(d) : null;
  })();
  return playbook.commonPromises.map(pp => {
    let dueDate = eventDate
      ? new Date(new Date(eventDate).getTime() - pp.daysBefore * 86_400_000).toISOString().slice(0, 10)
      : null;
    if (dueDate && began && dueDate < began) dueDate = began;
    return makePromise({
      vendorId: vendor.id,
      eventId: event.id,
      categoryKey: playbook.categoryKey,
      playbookPromise: pp,
      dueDate,
      whyItMatters: playbook.whyItMattersByField[pp.key] || null,
    });
  });
}

// ──────────────────────────────────────────────────────────────────────────
// promiseEvidenceSatisfied / promiseNeedsHost
// One definition of "this promise still needs you", so the SURFACES that list
// open items and the ENGINE that raises the worry cannot disagree.
//
// They used to. Both lists filtered on `status !== 'confirmed'`, which was fine
// only because a confirmed promise always carried faked evidence. With evidence
// told honestly, a promise can be CONFIRMED (we know the payment terms) and still
// UNPROVEN (no contract on file) — and the old filters would have hidden exactly
// that promise from the clearable list while the engine kept raising "evidence
// missing" about it. A worry with no row to clear it is worse than the lie.
// ──────────────────────────────────────────────────────────────────────────
export function promiseEvidenceSatisfied(p) {
  if (!p || !p.evidenceRequired) return true;
  return p.evidenceStatus === 'attached' || p.evidenceStatus === 'confirmed';
}

export function promiseNeedsHost(p) {
  if (!p) return false;
  if (p.status === 'completed' || p.status === 'not_required') return false;
  if (p.status !== 'confirmed') return true;
  return !promiseEvidenceSatisfied(p);
}

// THE ONE WRITER of a promise marked done (owner, 12/26/2026: one source): the patch its vendor record takes.
export function promiseDonePatch(vendor, promiseKey) {
  return { promiseEvidence: { ...((vendor && vendor.promiseEvidence) || {}), [promiseKey]: 'attached' } };
}

// THE ONE LIST of a vendor's open promises, in the order it is shown: the one asked for first, then by due date (late
// first), undated last. The Calendar and the vendor card both read it, so no dated row is out of the card's reach.
export function openPromisesFor(vendor, event, askedKey) {
  const rank = (p) => (p.promiseKey === askedKey ? '' : p.dueDate || '~');
  return inferPromisesFromVendor(vendor, event).filter(promiseNeedsHost)
    .sort((a, b) => (rank(a) < rank(b) ? -1 : rank(a) > rank(b) ? 1 : 0));
}

// ──────────────────────────────────────────────────────────────────────────
// 2. deriveVendorMissingProof
// Returns promise records that require evidence but don't have any.
// ──────────────────────────────────────────────────────────────────────────
export function deriveVendorMissingProof(vendor, event, promises = []) {
  return (promises || []).filter(p =>
    p.evidenceRequired &&
    p.evidenceStatus !== 'attached' &&
    p.evidenceStatus !== 'confirmed' &&
    p.status !== 'not_required' &&
    p.status !== 'completed'
  );
}

// ──────────────────────────────────────────────────────────────────────────
// 3. deriveVendorAccountability
// The big one. Returns { tier, score, reasons[], openIssues, dueSoon, overdue,
// missingProof, criticalUnconfirmed }.
// "Missed promise" requires: promised + dueDate passed + no completion +
// no evidence. Calm by default; harsh only when evidence supports it.
// ──────────────────────────────────────────────────────────────────────────
export function deriveVendorAccountability(vendor, event, promises = []) {
  if (!vendor || !event) {
    return { tier: 'on_track', score: 100, reasons: [], openIssues: 0, dueSoon: 0, overdue: 0, missingProof: 0, criticalUnconfirmed: 0 };
  }
  // Informal helper — nothing to hold accountable. Without this, an empty
  // `promises` array (from the isInformal-gated deriveVendorExpectedPromises
  // above) would still read playbook.requiredConfirmations independently and
  // score every one of them "criticalUnconfirmed", making an informal helper
  // look WORSE than an untouched vendor instead of exempt.
  if (vendor.isInformal || isOrderVendor(vendor)) {
    return { tier: 'on_track', score: 100, reasons: [], openIssues: 0, dueSoon: 0, overdue: 0, missingProof: 0, criticalUnconfirmed: 0, missedPromiseCount: 0, eventDays: daysUntil(event.date) };
  }
  const eventDays = daysUntil(event.date);
  const playbook = getVendorPlaybook(vendor.category);

  // Categorize promises. `actionable` = anything still needing planner
  // attention; `confirmed` promises drop out of follow-up math even if
  // their due date is approaching.
  const actionable = promises.filter(p =>
    p.status !== 'completed' &&
    p.status !== 'not_required' &&
    p.status !== 'confirmed'
  );
  const open       = actionable;
  const overdueRaw = actionable.filter(p => isPast(p.dueDate));
  const dueSoon    = actionable.filter(p => {
    const d = daysUntil(p.dueDate);
    return d !== null && d >= 0 && d <= 3;
  });
  // NOT `actionable` (which drops anything confirmed): a promise can be confirmed and
  // still unproven — that is the whole point of the evidence fix. Reading this off
  // `actionable` would let the tier say "on track" about the very promise
  // deriveVendorMissingProof is listing as missing its proof.
  const evidenceMissing = promises.filter(p =>
    p.status !== 'completed' &&
    p.status !== 'not_required' &&
    !promiseEvidenceSatisfied(p)
  );

  // Critical confirmations missing from playbook
  const required = new Set(playbook.requiredConfirmations || []);
  const confirmedKeys = new Set(promises.filter(p => p.status === 'confirmed' || p.status === 'completed').map(p => p.promiseKey));
  const criticalUnconfirmed = [...required].filter(k => !confirmedKeys.has(k));

  // "Missed promise" — strict criteria
  const missed = overdueRaw.filter(p =>
    (p.status === 'promised' || p.status === 'evidence_needed' || p.status === 'at_risk' || p.status === 'overdue') &&
    p.evidenceStatus !== 'attached' &&
    p.evidenceStatus !== 'confirmed' &&
    !p.completedAt
  );

  // Reasons — explainable, plain language
  const reasons = [];
  missed.forEach(p => reasons.push(`${p.promiseText} promised by ${p.dueDate ? usShortDate(p.dueDate) : 'unknown date'} — no completion or evidence.`));
  overdueRaw.forEach(p => {
    if (!missed.includes(p)) reasons.push(`${p.promiseText} overdue (${p.dueDate ? usShortDate(p.dueDate) : 'no date'}).`);
  });
  // "due in 0 day(s)" (run 3, R3-1) reads like a form; say the day.
  dueSoon.forEach(p => { const d = daysUntil(p.dueDate); reasons.push(`${p.promiseText} due ${d === 0 ? 'today' : d === 1 ? 'tomorrow' : 'in ' + d + ' days'}.`); });
  evidenceMissing.forEach(p => {
    if (!overdueRaw.includes(p) && !missed.includes(p)) reasons.push(`${p.promiseText} — evidence missing.`);
  });
  criticalUnconfirmed.forEach(key => {
    const label = (playbook.commonPromises.find(pp => pp.key === key) || {}).label || key;
    reasons.push(`${label} — critical confirmation missing.`);
  });

  // Score (0–100). Transparent: every penalty is named.
  let score = 100;
  score -= missed.length * 25;
  score -= overdueRaw.length * 15;
  score -= dueSoon.length * 6;
  score -= evidenceMissing.length * 5;
  score -= criticalUnconfirmed.length * (eventDays !== null && eventDays < 14 ? 12 : 6);
  if (eventDays !== null && eventDays < 7 && criticalUnconfirmed.length > 0) score -= 8;
  if (vendor && vendor.lastContactedAt) {
    const days = daysUntil(vendor.lastContactedAt);
    if (days !== null && days < -21) score -= 4; // stale contact
  }
  if (score < 0) score = 0;

  // Tier — issue-type aware, not just score-based
  let tier;
  if (missed.length > 0)                                    tier = 'missed_promise';
  else if (eventDays !== null && eventDays < 14 && (criticalUnconfirmed.length > 0 || overdueRaw.length > 0)) tier = 'at_risk';
  else if (overdueRaw.length > 0)                           tier = 'needs_follow_up';
  else if (criticalUnconfirmed.length > 0 || dueSoon.length > 0) tier = 'needs_follow_up';
  else if (evidenceMissing.length > 0)                      tier = 'needs_proof';
  else                                                       tier = 'on_track';

  return {
    tier,
    score,
    reasons,
    openIssues: open.length,
    dueSoon: dueSoon.length,
    overdue: overdueRaw.length,
    missingProof: evidenceMissing.length,
    criticalUnconfirmed: criticalUnconfirmed.length,
    missedPromiseCount: missed.length,
    eventDays,
  };
}

// ──────────────────────────────────────────────────────────────────────────
// 4. deriveVendorFollowUpQuestions
// Returns the category-driven list of questions the planner should ask to
// close the open promises.
// ──────────────────────────────────────────────────────────────────────────
export function deriveVendorFollowUpQuestions(vendor, event, promises = []) {
  if (!vendor) return [];
  if (vendor.isInformal || isOrderVendor(vendor)) return { items: [], suggestedQuestions: [] };
  const playbook = getVendorPlaybook(vendor.category);
  const open = (promises || []).filter(p => p.status !== 'completed' && p.status !== 'not_required' && p.status !== 'confirmed');
  const openKeys = new Set(open.map(p => p.promiseKey));
  // Prioritize: overdue + critical first, then due-soon, then everything else
  const fromPlaybook = playbook.questionsToAsk || [];
  const items = playbook.commonPromises
    .filter(pp => openKeys.has(pp.key) || (pp.critical && !openKeys.has(pp.key)))
    .map(pp => ({
      key: pp.key,
      label: pp.label,
      critical: pp.critical,
      why: playbook.whyItMattersByField[pp.key] || null,
    }));
  // Category script first (most relevant), then the universal baseline every
  // vendor should be asked — de-duplicated.
  const suggestedQuestions = [...fromPlaybook, ...UNIVERSAL_VENDOR_QUESTIONS.filter(q => !fromPlaybook.includes(q))];
  return { items, suggestedQuestions };
}

// ──────────────────────────────────────────────────────────────────────────
// 5. deriveVendorBriefReadiness
// How ready is the vendor brief? Returns ready/missing items + percentage.
// ──────────────────────────────────────────────────────────────────────────
export function deriveVendorBriefReadiness(vendor, event, promises = []) {
  if (!vendor || !event) return { readyCount: 0, totalCount: 0, percentage: 0, missingItems: [], readyItems: [], recommendedNextAction: null };
  // Informal helper — no vendor brief applies; vacuously "ready" (no
  // blockers), not "0% ready" which would read as a problem.
  if (vendor.isInformal || isOrderVendor(vendor)) return { readyCount: 0, totalCount: 0, percentage: 100, missingItems: [], readyItems: [], recommendedNextAction: null };
  const playbook = getVendorPlaybook(vendor.category);
  const sections = playbook.briefSections || [];
  // Map brief section -> playbook promise key (best-effort by case-insensitive substring match).
  // Sprint 60.W Phase A — briefSections reference playbook promise keys
  // directly. Exact key match avoids fuzzy matching ambiguity.
  const promiseByKey = new Map((promises || []).map(p => [p.promiseKey, p]));
  const readyItems = [];
  const missingItems = [];
  sections.forEach(sec => {
    const p = promiseByKey.get(sec);
    if (p && (p.status === 'confirmed' || p.status === 'completed')) readyItems.push(sec);
    else missingItems.push(sec);
  });
  const total = sections.length || 1;
  const percentage = Math.round((readyItems.length / total) * 100);
  const recommendedNextAction = missingItems.length
    ? `Confirm ${missingItems[0]} with vendor`
    : null;
  return {
    readyCount: readyItems.length,
    totalCount: sections.length,
    percentage,
    missingItems,
    readyItems,
    recommendedNextAction,
  };
}

// ──────────────────────────────────────────────────────────────────────────
// 6. deriveVendorNextAccountabilityAction
// Single concrete next action the planner should take.
// ──────────────────────────────────────────────────────────────────────────
export function deriveVendorNextAccountabilityAction(vendor, event, promises = []) {
  if (!vendor) return null;
  const acc = deriveVendorAccountability(vendor, event, promises);
  // Priority: missed > overdue > due_soon > evidence missing > critical unconfirmed
  const open = (promises || []).filter(p => p.status !== 'completed' && p.status !== 'not_required');
  const missed = open.find(p => isPast(p.dueDate) && p.evidenceStatus !== 'attached' && p.evidenceStatus !== 'confirmed' && p.status !== 'completed');
  const overdueP = open.find(p => isPast(p.dueDate));
  const dueSoonP = open.find(p => { const d = daysUntil(p.dueDate); return d !== null && d >= 0 && d <= 3; });
  const evidenceP = open.find(p => p.evidenceRequired && p.evidenceStatus !== 'attached' && p.evidenceStatus !== 'confirmed');
  const pick = missed || overdueP || dueSoonP || evidenceP;
  if (!pick) {
    return acc.tier === 'on_track'
      ? { label: 'On track — no action needed', kind: 'none', promiseKey: null, route: null }
      : { label: 'Review open promises', kind: 'review', promiseKey: null, route: { tab: 'Vendors', vendorId: vendor.id, section: 'promises' } };
  }
  const verb =
    pick === missed   ? 'Resolve missed promise:'
    : pick === overdueP ? 'Follow up on overdue:'
    : pick === dueSoonP ? 'Confirm due soon:'
    : 'Attach proof for:';
  return {
    label: `${verb} ${pick.promiseText}`,
    kind: pick === missed ? 'resolve' : pick === overdueP ? 'follow_up' : pick === dueSoonP ? 'confirm' : 'attach',
    promiseKey: pick.promiseKey,
    route: { tab: 'Vendors', vendorId: vendor.id, section: 'promises', promiseId: pick.id },
  };
}

// Convenience: tier label for UI without importing two modules.
export function accountabilityLabel(tier) {
  return ACCOUNTABILITY_LABEL[tier] || tier;
}

// ──────────────────────────────────────────────────────────────────────────
// 7. inferPromisesFromVendor
// Phase C bridge — synthesizes Promise state from EXISTING vendor fields
// (arrivalTime, contractUrl, contractSigned, balancePaid, etc.) so we can
// surface accountability tiers at the list level without requiring the
// planner to migrate to Promise Tracker persistence. Phase B will replace
// these inferences with real persisted Promise records.
//
// The inference is one-way (vendor → promises). It never writes back.
// ──────────────────────────────────────────────────────────────────────────
// What the host said in Food is not proof: the item stays open and says what is still wanted (owner, 12/26/2026).
export const PROOF_KEY_LABEL = 'Mark proof on file';   // the key on the vendor card; the line below names it
const SAID_SENT_LINE = `You said it’s sent. When they confirm they got it, tap ${PROOF_KEY_LABEL}.`;
export function inferPromisesFromVendor(vendor, event) {
  const said = foodListSaidSent(event);
  return promisesFromRecord(vendor, event).map((p) => (
    said && p.promiseKey === 'allergy_dietary' && promiseNeedsHost(p) && p.evidenceStatus !== 'attached' ? { ...p, hostSaid: SAID_SENT_LINE } : p));
}

function promisesFromRecord(vendor, event) {
  if (!vendor || !event) return [];
  const playbook = getVendorPlaybook(vendor.category);
  const expected = deriveVendorExpectedPromises(vendor, event);

  // Heuristic per-vendor field map. Each entry says "if this vendor field is
  // truthy, this promise has been CONFIRMED." Whether that also means PROOF is on
  // file is a separate question, answered by inferredEvidence() below — a field
  // holding a value is not, by itself, a document.
  //
  // `artifact: true` means the field IS a real artifact (an uploaded file, a link,
  // an explicit "I signed it") rather than a value typed into a box.
  const heuristics = {
    arrival_time:    { whenTruthy: !!vendor.arrivalTime },
    coverage_hours:  { whenTruthy: !!(vendor.coverageStart || vendor.coverageEnd) },
    payment_terms:   { whenTruthy: !!(vendor.cost || vendor.depositAmt || vendor.balancePaid || vendor.depositPaid) },
    scope_confirmed: { whenTruthy: !!(vendor.contractUrl || vendor.contractFileName || vendor.contractSigned), artifact: true },
    day_of_contact:  { whenTruthy: !!(vendor.contact || vendor.phone || vendor.contactName) },
    delivery_time:   { whenTruthy: !!vendor.deliveryTime },
    delivery_window: { whenTruthy: !!(vendor.deliveryWindowStart || vendor.deliveryWindowEnd) },
    setup_window:    { whenTruthy: !!(vendor.setupStart || vendor.setupEnd) },
    passenger_count: { whenTruthy: vendor.passengerCount != null },
    headcount:       { whenTruthy: vendor.headcount != null || vendor.staffCount != null },
    guard_count:     { whenTruthy: vendor.guardCount != null },
    staff_count:     { whenTruthy: vendor.staffCount != null },
    final_guest_count: { whenTruthy: vendor.guestCount != null },
  };

  // ── Evidence honesty (2026-07-14) ───────────────────────────────────────
  // The bug this replaces: `payment_terms` claimed evidence was `'attached'` the
  // moment the host typed anything into the cost field. A price is a price. It is
  // not a signed contract, and telling a host their contract is on file — when all
  // they did was type "2400" — is the same class of lie as a presence check
  // licensing a completion claim. Ask the PROMISE what proof it wants:
  //
  //   'count'               → the number IS the artifact. Recording it is the proof.
  //   'document'/'contract' → only a real file, or the planner's explicit
  //                           "Mark proof on file", may say attached. A typed value
  //                           confirms the TERM and leaves the proof still missing.
  //
  // Downgrading to 'none' (not 'confirmed') is deliberate: deriveVendorMissingProof
  // treats 'confirmed' as satisfying evidence, so it would have kept the same lie
  // under a quieter name. 'none' is what surfaces "Needs proof" — which is true.
  function inferredEvidence(p, h) {
    if (!p.evidenceRequired) return 'not_required';
    if (h && h.artifact) return 'attached';
    if (p.evidenceKind === 'count') return 'attached';
    return 'none';
  }

  // Broad signal: a vendor whose status says the engagement is real is at least
  // scope-confirmed.
  //
  // ── 2026-09-18: NOT LATENT, AS THE AUDIT BRIEF ASSUMED ──────────────────────
  // This was a private `new Set(['Confirmed', 'Contracted', 'Deposit Paid'])` —
  // a fifth copy of a predicate that lives canonically in workstreams.js — and
  // it omitted 'Booked' and 'Paid', the two legacy synonyms HostShellV2's
  // cycleVendorStatus still reads and writes.
  //
  // I was told this one was inert ("Catering carries no scope_confirmed
  // promise"). I measured instead of taking it, and it is NOT inert. Running the
  // real inferPromisesFromVendor over 8 categories × 7 statuses: the
  // scope_confirmed promise is declared by exactly ONE playbook, the OTHER
  // fallback (playbooks.js:746) — so the Catering half of the claim is right,
  // and every specialised category is unaffected. But a vendor whose category is
  // BLANK, or is any category that does not resolve to a specialised playbook
  // (measured with 'Balloon Artist', a category the picker does not carry), gets
  // the OTHER playbook and therefore the promise. MEASURED before this change,
  // category undefined, no contract fields:
  //     Contracted / Deposit Paid / Confirmed → scope_confirmed 'confirmed'
  //     Booked / Paid                         → 'not_requested'
  //     Considering / Quoted                  → 'not_requested' (correct)
  // A blank category is the app's own default on a quick vendor add, so this was
  // reachable, not theoretical. Reading isVendorBooked also stops the drift
  // returning the next time the ladder gains a word.
  const scopeConfirmedByStatus = isVendorBooked(vendor);

  // Planner override (2026-06-12): `vendor.promiseEvidence` is a studio-scoped
  // map { promiseKey: 'attached' } the planner sets via "Mark proof on file".
  // It's an honest manual assertion ("I have it"), NOT a faked upload — and it
  // wins over the heuristics so the accountability tracker can be CLEARED.
  const overrides = vendor.promiseEvidence || {};

  return expected.map(p => {
    // One record for the tasting (owner, 12/26/2026): Food's "Is there a tasting?" answered none means nothing to complete.
    if (p.promiseKey === 'tastings_complete' && tastingRuledOut(event)) return { ...p, status: 'not_required' };
    const ov = overrides[p.promiseKey];
    if (ov) {
      return {
        ...p,
        status: 'confirmed',
        evidenceStatus: p.evidenceRequired ? ov : 'not_required',
        sourceType: 'planner',
      };
    }
    const h = heuristics[p.promiseKey];
    if (h && h.whenTruthy) {
      return {
        ...p,
        status: 'confirmed',
        evidenceStatus: inferredEvidence(p, h),
        sourceType: 'system',
      };
    }
    // A status dropdown is not a contract. A committed status tells us the SCOPE
    // is agreed — it does not conjure a document. Evidence stays open until a file
    // exists or the planner says they have one.
    if (p.promiseKey === 'scope_confirmed' && scopeConfirmedByStatus) {
      return { ...p, status: 'confirmed', evidenceStatus: inferredEvidence(p, null), sourceType: 'system' };
    }
    return p;
  });
}

// Convenience wrapper used by the VendorList — computes accountability
// directly from a vendor + event without requiring the caller to thread
// Promise records.
export function quickAccountabilityForVendor(vendor, event) {
  const inferred = inferPromisesFromVendor(vendor, event);
  return deriveVendorAccountability(vendor, event, inferred);
}
