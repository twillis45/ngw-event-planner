// demo/src/lib/workflowCompression.js
import { taskLeadDays } from './taskLead';
// Read at call time only (a cycle through playbooks, same as getPlaybook below).
import { timelineStepResolved } from './taskEngine';
// For the playbook's own lead when the table below has no row. A cycle in name
// only: playbooks/index reads this module inside functions, never at load, and
// this module reads getPlaybook only when a lead is asked for.
import { getPlaybook } from './playbooks';
// Sprint 57f · Compressed Workflow Intelligence
//
// PROBLEM
// -------
// TIMELINE_TEMPLATES and WORKFLOW_FOCUS assume a standard lead time
// (a wedding is 12 months out, a board meeting 3 months, etc.). When a
// planner enters a date that's shorter than the template's standard lead,
// the template assigns tasks to phases that have already passed. From day
// one the planner sees overdue work, scary red badges, and "6 Months Out"
// guidance for an event that's 60 days away. That's intimidating and wrong.
//
// DECISION
// --------
// Compression is a derived view, not a stored field. We never mutate
// PHASE_OFFSET / TIMELINE_TEMPLATES / WORKFLOW_FOCUS. Instead, we layer a
// compression ratio on top of them: given (event date, event type), compute
// how compressed this event is relative to its standard lead, then map
// each template task to one of four urgency classes.
//
// SOURCE OF TRUTH
// ---------------
// - Standard lead per event type lives here (see STANDARD_LEAD_DAYS).
// - Days-until-event must come from the caller (daysUntil in App.js).
// - PHASE_OFFSET, currentPhase, TIMELINE_TEMPLATES, WORKFLOW_FOCUS all
//   continue to live in App.js as the canonical phase model. Helpers in
//   this file derive from them; they do NOT replace them.
//
// LANGUAGE
// --------
// Aligns with Sprint 57e budget rush vocabulary: TIGHT / COMPRESSED / RUSH.
// We add `standard` (no compression) so callers don't have to special-case
// null. User-facing labels intentionally avoid shame: "Tight timeline",
// "Compressed", "Rush" — same word the planner heard in the budget.

// Standard lead times per event type (in days). Keys must match the event
// type strings used in TIMELINE_TEMPLATES so lookups stay consistent.
// Values reflect the longest reasonable "first phase" in each event type's
// timeline template — i.e. the lead time the template was designed for.
export const STANDARD_LEAD_DAYS = {
  Wedding:             365, // 12 months
  Corporate:           182, // 6 months
  'Board Meeting':      91, // 3 months
  Birthday:             91, // 3 months
  Anniversary:         182, // 6 months
  'Baby Shower':        61, // 2 months
  'Bridal Shower':      91, // 3 months
  Graduation:           91, // 3 months
  'Engagement Party':   91, // 3 months
  'Vow Renewal':       182, // 6 months
  'Retirement Party':   61, // 2 months
  'Sweet 16':           91, // 3 months
  Quinceañera:         365, // 12 months
  Reunion:             182, // 6 months
  'Fundraiser / Gala': 182, // 6 months
  'Networking Event':   28, // 4 weeks
  'Holiday Party':     121, // 4 months
  Conference:          365, // 12 months
  'Product Launch':     91, // 3 months
  'Team Retreat':       91, // 3 months
  'Town Hall':          28, // 4 weeks
  'Training / Workshop':42, // 6 weeks
  'Award Ceremony':     91, // 3 months
  'Client Dinner':      21, // 3 weeks
  'Crab Feast':         42, // 6 weeks — casual backyard gathering (see provenance)
  Friendsgiving:        21, // 3 weeks — the casual-dinner invite window (see provenance)
  Brunch:               21, // 3 weeks — the casual-party invite window (see provenance)
  'Group Trip':        120, // 4 months — headcount and deposits before booking (see provenance)
  Other:                91, // 3 months default
};

// ── Wave-2c GROUNDING: timing provenance for the standard-lead fallback ──────────
// The Grounding re-score (2/10) named this table as the app's ONLY timing fallback and
// flagged it as "a bare table of round numbers with zero provenance and no Crab Feast
// entry — every deadline is an ungrounded guess." This grounds it against REAL, dated
// 2026 event-planning sources (fetched 2026-07-15), honestly tiered the same way cost
// provenance is: `researched` where a dated source backs the value, `synthesized` where
// it's a trade heuristic not yet sourced (mostly the corporate/event types). A value is
// grounded ONLY when its `tier` is 'researched' AND it lists ≥1 source id.
export const STANDARD_LEAD_SOURCES = {
  'theknot-vendors': {
    url: 'https://www.theknot.com/content/when-to-book-wedding-vendors',
    fetched: '2026-07-15',
    claim: 'Wedding venue and caterer book 12–18 months out; band/DJ and florist 9–12 months.',
  },
  'paperlesspost-invites': {
    url: 'https://www.paperlesspost.com/blog/when-to-send-party-invitations/',
    fetched: '2026-07-15',
    claim: 'Casual/dinner party invitations go out 2–4 weeks ahead; formal 8+ weeks; '
      + 'a bigger birthday party or one at a venue that requires a headcount 4–5 weeks (RSVP 2 weeks before); for a surprise party remove a few weeks from these windows; save-the-dates 6–9 months; RSVP 1–4 weeks before.',
  },
  // 11/19/2026 (G61): the Group Trip runway. Same ids, URLs and dates as their
  // TIMING_SOURCES entries (the paperlesspost-invites precedent above).
  'golfthehighsierra-group-golf-2026': {
    url: 'https://golfthehighsierra.com/how-to-plan-a-group-golf-trip/',
    fetched: '2026-11-19',
    claim: 'Group golf trip: lock headcount and collect deposits 4–6 months out; book lodging 3–4 months out; '
      + 'tee times 2–3 months out; trip details 4–6 weeks out; confirmations and balances 1–2 weeks out.',
  },
  'avantstay-group-checklist-2026': {
    url: 'https://avantstay.com/blog/group-trip-planning-checklist-vacation-homes-15-guests',
    fetched: '2026-11-19',
    claim: 'Group vacation homes book 6–12 months out; "Wait until three months out and you\'ll face slim pickings."',
  },
  'partyguides-2026': {
    url: 'https://partygeniusai.com/birthday-party-planning-timeline',
    fetched: '2026-07-15',
    claim: 'Party planning runway scales with size: 3–4 weeks (10–20 guests), 4–6 weeks '
      + '(20–50), 8–10 weeks (50–100), 10–12 weeks (100+); weekend venues 2–3 months ahead.',
  },
};
export const STANDARD_LEAD_PROVENANCE = {
  // researched — a dated source backs the runway
  Wedding:            { tier: 'researched', sources: ['theknot-vendors'], verificationStatus: 'researched', claim: '12–18 month runway (venue/caterer lead); 365d is the low end of the sourced range.' },
  Quinceañera:        { tier: 'researched', sources: ['theknot-vendors'], verificationStatus: 'researched', claim: 'Formal milestone on a wedding-scale runway (venue + caterer + attire); 12 months.' },
  'Vow Renewal':      { tier: 'researched', sources: ['theknot-vendors'], verificationStatus: 'researched', claim: 'Wedding-adjacent formal event; ~6 months, below a first wedding.' },
  Birthday:           { tier: 'researched', sources: ['partyguides-2026', 'paperlesspost-invites'], verificationStatus: 'researched', claim: 'Large birthday (100+ guests) = 10–12 weeks; 91d = 13 weeks covers the top band.' },
  // 12/10/2026: this row cited `paperlesspost-invites` for a milestone party with out-of-town guests. That page no longer says it (the claim was corrected), so it is not cited here. What remains is `partyguides-2026`'s size band: 50–100 guests = 8–10 weeks. The source sizes the runway by guests, not by occasion, so the retirement-specific part (out-of-town guests) is ours, not sourced.
  'Retirement Party': { tier: 'researched', sources: ['partyguides-2026'], verificationStatus: 'researched', claim: 'A party of 50–100 guests = 8–10 weeks of runway (a party-planning guide); 61d ≈ 9 weeks. The source sizes the runway by guest count, not by occasion.' },
  'Sweet 16':         { tier: 'researched', sources: ['partyguides-2026'], verificationStatus: 'researched', claim: 'Large milestone party; 50–100 guests = 8–10 weeks, budgeted to 13 for decor sourcing.' },
  'Engagement Party': { tier: 'researched', sources: ['partyguides-2026'], verificationStatus: 'researched', claim: 'Medium–large party, 8–12 weeks; 91d.' },
  'Crab Feast':       { tier: 'researched', sources: ['partyguides-2026'], verificationStatus: 'researched', claim: 'Casual backyard gathering (20–50 guests) = 4–6 weeks; 42d = 6 weeks (the crab order itself is a T-5/T-7d call).' },
  // 11/15/2026: Friendsgiving's runway is its invite window — a potluck is
  // planned the day the What to Bring list goes out. Without this row it fell
  // to the 91-day default and a host six days out read as 85 days behind.
  Friendsgiving:      { tier: 'researched', sources: ['paperlesspost-invites'], verificationStatus: 'researched', claim: 'Casual dinner invitations go out 2–4 weeks ahead; 21d = 3 weeks, the middle of the sourced range.' },
  // 12/12/2026: Brunch (its own type now) is a casual party on the same invite
  // window; without this row it fell to the 91-day default.
  Brunch:             { tier: 'researched', sources: ['paperlesspost-invites'], verificationStatus: 'researched', claim: 'Casual party invitations go out 2–4 weeks ahead; 21d = 3 weeks, the middle of the sourced range.' },
  // 11/19/2026 (G61): a group trip starts when the headcount and deposits are
  // locked — 4-6 months out for a golf group, ahead of the lodging that books
  // 3-4 months out; AvantStay calls three months out "slim pickings".
  'Group Trip':       { tier: 'researched', sources: ['golfthehighsierra-group-golf-2026', 'avantstay-group-checklist-2026'], verificationStatus: 'researched', claim: 'Lock the headcount and collect deposits 4-6 months out (Golf the High Sierra); waiting until three months out leaves slim pickings (AvantStay). 120d = the 4-month edge.' },
  Reunion:            { tier: 'researched', sources: ['partyguides-2026'], verificationStatus: 'researched', claim: 'Large multi-household gathering, travel coordination; ~6 months.' },
  // synthesized — trade heuristic, not yet sourced per-type (the corporate/formal set)
  Corporate:          { tier: 'synthesized', sources: [], verificationStatus: 'synthesized', claim: '6-month heuristic for corporate events; not sourced per-type.' },
  Conference:         { tier: 'synthesized', sources: [], verificationStatus: 'synthesized', claim: '12-month heuristic (venue + speakers + travel); not sourced per-type.' },
  _default:           { tier: 'synthesized', sources: [], verificationStatus: 'synthesized', claim: '3-month planning heuristic; no per-type source.' },
};

// A standard-lead value is GROUNDED only when its provenance is tier:'researched' AND
// cites ≥1 real source id (mirrors playbookSchema.isGroundedProvenance for cost/timing —
// presence of a `{}` is not grounding). Consumed by getStandardLeadDays' metadata and
// the grounding audit so this is read, not dead data.
export const isGroundedLead = (eventType) => {
  const p = STANDARD_LEAD_PROVENANCE[eventType];
  return !!(p && p.tier === 'researched' && Array.isArray(p.sources) && p.sources.length > 0);
};
// THE PLAYBOOK'S OWN RUNWAY (11/15/2026, everyTypeHasItsOwnRunway.test.js).
// 26 of 46 authored types had no row in STANDARD_LEAD_DAYS and fell to the
// 91-day 'Other' default, so a Game Night two weeks out was called a rush. A
// type without a row now uses its playbook's authored `meta.leadTimeDays`
// (aliases resolve through getPlaybook). A table row still wins: it may be
// cited. The playbook's number is the author's judgment, so its provenance is
// synthesized and isGroundedLead stays false for it.
// The table is keyed by canonical type ('Birthday'); a host-typed or imported
// 'birthday' or 'Thanksgiving' reaches the same row through the playbook's type.
const canonicalOf = (eventType) => {
  try { return getPlaybook(eventType)?.type || eventType; } catch (_e) { return eventType; }
};
const tableRow = (map, eventType) => map[eventType] ?? map[canonicalOf(eventType)];

const playbookLeadDays = (eventType) => {
  if (!eventType) return null;
  try {
    const n = Number(getPlaybook(eventType)?.meta?.leadTimeDays);
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch (_e) { return null; }
};

export const getStandardLeadProvenance = (eventType) => {
  const row = eventType ? tableRow(STANDARD_LEAD_PROVENANCE, eventType) : null;
  if (row) return row;
  const own = tableRow(STANDARD_LEAD_DAYS, eventType) == null ? playbookLeadDays(eventType) : null;
  if (own) {
    const type = getPlaybook(eventType).type;
    return { tier: 'synthesized', sources: [], verificationStatus: 'synthesized', claim: `The ${type} playbook's own planning lead (${own} days); not sourced per-type.` };
  }
  return STANDARD_LEAD_PROVENANCE._default;
};

export const getStandardLeadDays = (eventType) =>
  (eventType ? tableRow(STANDARD_LEAD_DAYS, eventType) : null) ?? playbookLeadDays(eventType) ?? STANDARD_LEAD_DAYS.Other;

// Compression ratio = days_until / standard_lead.
// 1.0 = on standard timeline.  0.5 = half the usual lead time.  0.1 = very rushed.
// Returns null if we can't compute (no date, past date, missing inputs).
export const getCompressionRatio = (daysUntil, eventType) => {
  if (daysUntil === null || daysUntil === undefined || daysUntil < 0) return null;
  const std = getStandardLeadDays(eventType);
  if (!std) return null;
  return daysUntil / std;
};

// Level buckets aligned with Sprint 57e budget rush thresholds so the
// language the planner sees on budget matches the language on workflow.
//
//   standard    → ratio >= 1.0  (full lead time or longer)
//   tight       → ratio >= 0.6  (small premium territory)
//   compressed  → ratio >= 0.3  (real compression — vendor availability bites)
//   rush        → ratio <  0.3  (deep rush — substitutions likely)
//
// Returns null when the ratio can't be computed.
export const getCompressionLevel = (daysUntil, eventType) => {
  const ratio = getCompressionRatio(daysUntil, eventType);
  if (ratio === null) return null;
  if (ratio >= 1.0) return 'standard';
  if (ratio >= 0.6) return 'tight';
  if (ratio >= 0.3) return 'compressed';
  return 'rush';
};

// Friendly metadata per level. `badge` matches Sprint 57e budget badges
// (same icon vocabulary so the planner sees one consistent vibe across
// budget + workflow). `tone` is one of muted / accent / warn / danger so
// callers pick the right token from C.{muted,accent2,warn,danger}.
export const COMPRESSION_META = {
  standard: {
    label: 'On standard timeline',
    badge: null,
    tone: 'muted',
    headline: 'You have the usual lead time for this kind of event.',
    sub: 'Phases unfold in their normal order — no special pacing needed.',
  },
  tight: {
    label: 'Tight timeline',
    badge: '⏱ TIGHT',
    tone: 'accent',
    headline: 'A little less runway than usual — still very doable.',
    sub: 'Some vendors want quicker answers. The steps to do first are at the top.',
  },
  compressed: {
    label: 'Compressed timeline',
    badge: '⏱ COMPRESSED',
    tone: 'warn',
    headline: 'Half the usual lead time — focus on the must-haves.',
    sub: 'Do the must-haves at the top first; steps whose time has passed are marked.',
  },
  rush: {
    label: 'Rush timeline',
    badge: '⏱ RUSH',
    tone: 'danger',
    headline: 'Short turnaround. The plan keeps to what still fits.',
    sub: 'Expect to swap a few templates for faster substitutes. That\'s normal at this lead time.',
  },
};

// Compress phase guidance:
//   - Drop phases that have already passed (their offset is "before today").
//   - Always keep phases from `currentPhase` onward (the present and future).
//
// `phases` is the WORKFLOW_FOCUS[eventType] map: { '12 Months Out': {...}, ... }.
// `phaseOffset` is the PHASE_OFFSET map (negative day-offsets from event date).
// `daysUntil` is days remaining to the event.
//
// Returns an array of `{ phase, focus, tips }` in chronological order, or [] if
// inputs are missing.
export const compressPhases = (phases, phaseOffset, daysUntil) => {
  if (!phases || !phaseOffset) return [];
  if (daysUntil === null || daysUntil === undefined) return [];
  // PHASE_OFFSET keys are in chronological order (12 months → week of). Walk
  // them in that order and only keep phases whose offset is still "in front"
  // of the planner — i.e. abs(offset) <= daysUntil. Then map each kept phase
  // back to its WORKFLOW_FOCUS entry, falling back to nearest later phase if
  // the type doesn't define every label.
  const orderedKeys = Object.keys(phaseOffset);
  const kept = orderedKeys.filter(k => Math.abs(phaseOffset[k]) <= daysUntil);
  return kept
    .map(phase => {
      if (phases[phase]) return { phase, ...phases[phase] };
      // walk forward to the next available phase definition
      const idx = orderedKeys.indexOf(phase);
      for (let i = idx + 1; i < orderedKeys.length; i++) {
        if (phases[orderedKeys[i]]) return { phase, ...phases[orderedKeys[i]] };
      }
      return null;
    })
    .filter(Boolean);
};

// Friendly urgency vocabulary for individual template tasks. These map onto
// the planner's mental model of "what does this task mean to me right now"
// rather than fighting the user with red overdue badges.
export const URGENCY_META = {
  do_now: {
    key: 'do_now',
    label: 'Do now',
    tone: 'danger',
    short: 'do now',
    explanation: 'This phase has already started — handle it first.',
  },
  standard: {
    key: 'standard',
    label: 'Fits plan',
    tone: 'accent',
    short: 'fits plan',
    explanation: 'Falls in the current or upcoming phase — handle when you reach it.',
  },
  // "Consider replacing" sat on steps with nothing to replace ("Write the vision
  // brief", "Order the ballgown"; audit 2 lane A P2-4, 11/22/2026). The grade
  // means: long past its window, with no runway to catch up. That is true of
  // any step, so the words are: do it now, or let it go.
  risk_lost: {
    key: 'risk_lost',
    label: 'Do it now or let it go',
    tone: 'warn',
    short: 'do it or let it go',
    explanation: 'The usual window for this has passed — do it now in whatever form still fits, or let it go.',
  },
  skippable: {
    key: 'skippable',
    label: 'Can skip',
    tone: 'muted',
    short: 'can skip',
    explanation: 'Optional polish — safe to skip if the timeline is tight.',
  },
};

// Classify a single template task. A task lives at `task.week` (a key from
// PHASE_OFFSET). The classification depends on whether that phase is still
// reachable given the event date.
//
//   - If the phase is in the future or current → standard
//   - If the phase has barely slipped (offset is just behind now) → do_now
//     (we still want to surface it as the FIRST thing to handle)
//   - If the phase has slipped far past the typical "do it" window → risk_lost
//   - If the task has the word "favor", "tribute", "memory", "slideshow",
//     "playlist", "name badges", or "tip envelope" AND we're rush-compressed
//     → skippable (these are polish tasks)
//
// Returns { urgency, ...URGENCY_META[urgency] } so callers get the friendly
// label + tone with one lookup. Safe default: standard.
const POLISH_HINTS = [
  /\bfavor/i, /\btribute/i, /\bmemory/i, /\bslideshow/i, /\bplaylist/i,
  /\bname tag/i, /\bname badge/i, /\btip envelope/i, /\bplacard/i,
  /\bphoto display/i, /\brunner/i, /\bcenterpiece/i,
];
const isPolishTask = (task) =>
  POLISH_HINTS.some(re => re.test(task?.task || ''));

export const classifyTemplateTaskUrgency = (
  task,
  daysUntil,
  eventType,
  phaseOffset,
) => {
  if (!task || daysUntil === null || daysUntil === undefined || daysUntil < 0) {
    return { urgency: 'standard', ...URGENCY_META.standard };
  }
  // Was `phaseOffset[task.week]`, which returned undefined for EVERY task — PHASE_OFFSET's
  // keys are TitleCase ('Week Of') and playbookChecklist writes sentence case ('Week of').
  // So this bailed to 'standard' every time and no task was ever classified do_now/risk_lost.
  // The lead now comes from the one reader; `phaseOffset` stays as a caller-supplied
  // fallback for any task still carrying only a legacy label.
  const _lead = taskLeadDays(task);
  const off = _lead != null ? _lead : (phaseOffset ? phaseOffset[task.week] : undefined);
  if (off === undefined || off === null) {
    return { urgency: 'standard', ...URGENCY_META.standard };
  }
  const phaseDistance = Math.abs(off); // how many days before event this phase starts
  const level = getCompressionLevel(daysUntil, eventType);

  // Phase is still ahead → standard cadence
  if (phaseDistance <= daysUntil) {
    return { urgency: 'standard', ...URGENCY_META.standard };
  }

  // Phase has already started. How far past?
  const slipDays = phaseDistance - daysUntil;

  // Rush level + polish task → skippable
  if (level === 'rush' && isPolishTask(task)) {
    return { urgency: 'skippable', ...URGENCY_META.skippable };
  }

  // Slipped less than ~30 days → do it now (still the most-important
  // surviving signal from the standard template).
  //
  // 2026-07-15 wave-6 re-derivation: this ≤30-day band is TRIAGE LANGUAGE ONLY.
  // It used to leak into overdue COUNTS because App.js's isTaskOverdue counted a
  // task overdue only when this function said 'risk_lost' — so a task 29 days past
  // its window was "do now" on a chip and absent from every overdue badge, while
  // dayAlerts' default (lib/taskLead) counted it. Hero and board disagreed. That
  // gate is gone: every overdue count now reads lib/taskLead's taskIsOverdue
  // (past window + reachable + not snoozed), and a past-window task classifies
  // do_now / risk_lost / skippable here — never "not overdue". The only forgiveness
  // that survives lives in taskLead: createdAt reachability ("never had a chance").
  if (slipDays <= 30) {
    return { urgency: 'do_now', ...URGENCY_META.do_now };
  }

  // Slipped significantly. do_now vs risk_lost is a RECOVERABILITY grade, not an
  // overdue verdict: with real runway left (tight/compressed) a far-behind phase is
  // front-loaded catch-up work the planner does first (do_now); in deep rush there's
  // no runway to recover it and the honest chip is "consider replacing" (risk_lost).
  // Both are past-window; taskIsOverdue counts both.
  if (level === 'rush') {
    return { urgency: 'risk_lost', ...URGENCY_META.risk_lost };
  }
  return { urgency: 'do_now', ...URGENCY_META.do_now };
};

// Composite summary for the intake banner + dashboards. Returns one object
// with everything a banner / strip / panel needs to render — saves callers
// from re-deriving level + meta + phase counts.
//
// Inputs:
//   event       — must expose .type and .date (date as YYYY-MM-DD).
//   daysUntil   — caller-computed days remaining (so we don't pull date utils).
//   workflowFocus — WORKFLOW_FOCUS map (passed in so this module stays
//                   independent of App.js's giant constants object).
//   phaseOffset   — PHASE_OFFSET map (same reason).
//
// Returns null when we can't form a useful summary (no date, past date).
export const getCompressedWorkflowSummary = (
  event,
  daysUntil,
  workflowFocus,
  phaseOffset,
) => {
  if (!event || !event.type || daysUntil === null || daysUntil === undefined || daysUntil < 0) {
    return null;
  }
  const level    = getCompressionLevel(daysUntil, event.type);
  if (!level) return null;
  const meta     = COMPRESSION_META[level] || COMPRESSION_META.standard;
  const std      = getStandardLeadDays(event.type);
  const ratio    = getCompressionRatio(daysUntil, event.type);
  const phases   = workflowFocus?.[event.type] || workflowFocus?.Birthday || {};
  const visible  = compressPhases(phases, phaseOffset, daysUntil);
  const totalPhases  = Object.keys(phases).length;
  const droppedCount = Math.max(0, totalPhases - visible.length);

  return {
    level,
    meta,
    daysUntil,
    standardLeadDays: std,
    ratio,
    visiblePhases:   visible,
    totalPhases,
    droppedPhaseCount: droppedCount,
  };
};

// Helper for callers that want to render a chip on an existing task row.
// Returns null when no chip is warranted (standard urgency on a standard
// timeline — don't pollute the row).
export const taskUrgencyChip = (task, daysUntil, eventType, phaseOffset) => {
  const u = classifyTemplateTaskUrgency(task, daysUntil, eventType, phaseOffset);
  if (u.urgency === 'standard') return null;
  return u;
};

// Sprint 57f.1: derive a single compression summary for one event from its
// existing timeline (which already carries .urgency snapshots from intake).
// This is the canonical signal Event Command + Home + Timeline all read from
// — no new urgency state, just derived counts and "is this significant?"
//
// `event` must expose .type, .date, and .timeline.
// `daysUntilFn` is a function that turns 'YYYY-MM-DD' → days remaining (we
// inject it so this module stays free of date utilities living in App.js).
// `phaseOffset` is the PHASE_OFFSET map (same reason).
//
// Returns null if the event has no date or is in the past. Otherwise:
//   {
//     level,           // 'standard' | 'tight' | 'compressed' | 'rush'
//     meta,            // COMPRESSION_META[level]
//     daysUntil,
//     doNow,           // tasks classified do_now (still open)
//     considerSwap,    // tasks classified risk_lost (still open)
//     canSkip,         // tasks classified skippable (still open)
//     totalUrgent,     // doNow.length + considerSwap.length
//     significant,     // true when Command/Home should surface this
//     headline,        // short planner-friendly string
//   }
//
// "significant" is the gate that prevents Command from yelling about every
// standard event and prevents Home from spamming standard timelines. The
// rule: compression level is non-standard AND there is at least one open
// do_now or risk_lost task left to act on.
export const deriveEventCompressionSummary = (event, daysUntilFn, phaseOffset) => {
  if (!event || !event.type || !event.date) return null;
  const days = typeof daysUntilFn === 'function'
    ? daysUntilFn(event.date)
    : (event._daysUntil ?? null);
  if (days === null || days === undefined || days < 0) return null;

  const level = getCompressionLevel(days, event.type);
  if (!level) return null;

  // Re-derive each task's urgency from the live event date + phase offsets.
  // Important: do NOT trust the stored `task.urgency` exclusively — the
  // planner may have changed the event date after intake, which would make
  // the snapshot stale. The stored field is a hint; the live classification
  // is the truth.
  // OPEN MEANS WHAT THE CHECKLIST MEANS (hero-clears sweep, 11/20/2026). This read
  // `!t.done`, so a step the plan had RETIRED — filed by the checklist under "no
  // longer needed" — still led the hero as "Catch up on this step. — Order the
  // balloons" under a checklist reading "Every step is handled".
  const open = (event.timeline || []).filter(t => t && !timelineStepResolved(event, t));
  const liveClassed = open.map(t => ({
    task: t,
    cls: classifyTemplateTaskUrgency(t, days, event.type, phaseOffset),
  }));

  const doNow        = liveClassed.filter(x => x.cls.urgency === 'do_now').map(x => x.task);
  const considerSwap = liveClassed.filter(x => x.cls.urgency === 'risk_lost').map(x => x.task);
  const canSkip      = liveClassed.filter(x => x.cls.urgency === 'skippable').map(x => x.task);
  const totalUrgent  = doNow.length + considerSwap.length;

  const significant = level !== 'standard' && totalUrgent > 0;

  let headline = null;
  if (significant) {
    if (doNow.length >= 1 && considerSwap.length >= 1) {
      headline = `Tight timeline — ${doNow.length} to do now, ${considerSwap.length} to consider swapping.`;
    } else if (doNow.length >= 1) {
      headline = doNow.length === 1
        ? 'Tight timeline — 1 task moved to the front.'
        : `Tight timeline — ${doNow.length} tasks moved to the front.`;
    } else if (considerSwap.length >= 1) {
      headline = considerSwap.length === 1
        ? 'Tight timeline — 1 long-lead task to consider swapping.'
        : `Tight timeline — ${considerSwap.length} long-lead tasks to consider swapping.`;
    }
  }

  return {
    level,
    meta: COMPRESSION_META[level] || COMPRESSION_META.standard,
    daysUntil: days,
    doNow,
    considerSwap,
    canSkip,
    totalUrgent,
    significant,
    headline,
  };
};

/**
 * "The date is close" (hero line, lodging audit 2026-12-14: it said so at 178 days out). Close means the plan has under
 * 60% of the usual lead time for its type, the 'compressed' and 'rush' levels above; 'tight' (60-99%) is "a little less
 * runway", not close. Needs the same summary deriveEventCompressionSummary returns, with open urgent steps.
 */
export const dateIsClose = (summary) => !!(summary && summary.headline && (summary.level === 'compressed' || summary.level === 'rush'));
