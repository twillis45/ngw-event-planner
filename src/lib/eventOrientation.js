import { planPartsProgress, planPartsCount } from './planProgress';
import { SCHEDULE_WORD } from './scheduleWords';
// ─── eventOrientation — "where are we?", derived (Phase 5G-C1 Parts 8-9) ─────
//
// The host surface already showed counts ("4 of 5 plan parts handled") and a ranked
// next cue. What it never said was WHERE IN THE ARC the event is, or what that means
// in plain language. This adds exactly those two things, plus the per-dimension
// segments behind the count.
//
// THIN COMPOSITION, NOT A NEW ENGINE. Everything here reads `deriveEventPhaseProgress`
// output — phase, label, completedCount/totalCount, nextCue, and the `items` ledger.
// No readiness is recomputed and no new source of truth is introduced, so this can
// never disagree with the hairline it sits next to.
//
// THREE HONESTY RULES, each test-locked:
//   1. UNKNOWN STAYS UNKNOWN. No date means "Getting started", never a fabricated
//      phase and never a percentage.
//   2. A SEVERE BLOCKER DOMINATES COSMETIC COMPLETION. 6-of-7 handled with an
//      overdue critical item does not get to read as nearly done.
//   3. A WEAK SEGMENT WITHOUT A DESTINATION GETS A SENTENCE, NEVER A CTA. The
//      phaseProgress ledger carries `route` per item; items without one are
//      explained instead of being given a button that goes nowhere.

// Host-facing lifecycle words. The engine's own labels ("Planning readiness",
// "Planning setup") name a MEASUREMENT; a host wants to know what part of the arc
// they are in. Mapped, never invented — every value here comes from `phase`.
export const LIFECYCLE_LABELS = Object.freeze({
  unknown: 'Getting started',
  pre_event: 'Active planning',
  live_event: 'Event day',
  post_event: 'Wrapping up',
});

// Plain-language names for each readiness dimension the engine tracks.
export const DIMENSION_LABELS = Object.freeze({
  datetime: 'Date & time',
  location: 'Place',
  // The venue address, split out of `location` by the board 2026-08-14. Without
  // an entry here `label` falls through to `it.id` and the RAW ID reaches host
  // copy — driven live, the summary line read "date & time and venueaddress
  // still need you". A missing label in this map is not a styling gap, it is a
  // string the host was never meant to see.
  venueaddress: 'Venue address',
  headcount: 'Guests',
  food: 'Food',
  shopping: 'Shopping',
  budget: 'Budget',
  vendors: 'Vendors',
  lodging: 'Where everyone stays',
  rain: 'Backup plan',
  moment: 'The moment',
  crabs: 'Seafood order',
});

/**
 * The segmented readiness summary (Part 9).
 *
 * One visual, driven entirely by the engine's own per-essential ledger. Each segment
 * is CATEGORICAL — handled / open — never a percentage of itself, because the engine
 * knows whether an essential is done, not how done it is.
 */
export function readinessSegments(phaseCues, opts = {}) {
  // A plan for two stays where you are staying, never where everyone stays (rule r39).
  const labelOf = (id) => (id === 'lodging' && opts.pair ? 'Where you are staying' : DIMENSION_LABELS[id] || id);
  const items = (phaseCues && Array.isArray(phaseCues.items)) ? phaseCues.items : [];
  return items.map((it) => ({
    id: it.id,
    label: labelOf(it.id),
    handled: !!it.handled,
    // A destination only when the engine actually has one. Rendering a CTA for an
    // item with no route is the dead-navigation defect.
    route: (!it.handled && it.route) ? it.route : null,
    cueLabel: (!it.handled && it.cueLabel) ? it.cueLabel : null,
    // Weak AND unroutable: say why rather than offering a button.
    explanation: (!it.handled && !it.route)
      ? `${labelOf(it.id)} is still open — it is handled elsewhere in the plan.`
      : null,
  }));
}

/**
 * Is something genuinely urgent, as opposed to merely unfinished?
 *
 * `queue` is the host shell's own attention queue. A critical or overdue lead item
 * outranks any completion count — 6 of 7 handled with an overdue vendor payment is
 * not "nearly done".
 */
export function severeBlocker(queue) {
  const q = Array.isArray(queue) ? queue : [];
  const lead = q[0];
  if (!lead) return null;
  const critical = lead.level === 'critical' || lead.status === 'overdue'
    || (typeof lead.dueInDays === 'number' && lead.dueInDays < 0 && lead.dueIsRankOnly !== true);
  if (!critical) return null;
  return { id: lead.id, title: lead.title || lead.headline || null, overdue: true };
}

/**
 * orientation(phaseCues, queue, opts) -> what the host is told about where they are.
 *
 * Returns null when there is no engine output at all, so the caller renders the
 * surface it already had rather than an empty shell.
 */
export function orientation(phaseCues, queue = [], opts = {}) {
  if (!phaseCues || !phaseCues.phase) return null;
  const phase = phaseCues.phase;
  const done = Number(phaseCues.completedCount) || 0;
  const total = Number(phaseCues.totalCount) || 0;
  const segments = readinessSegments(phaseCues, opts);
  const blocker = severeBlocker(queue);
  const openNames = segments.filter((s) => !s.handled).map((s) => s.label.toLowerCase());
  // Before the day a part's verdict is presence, so the words say "set"; after it the parts are facts (planProgress).
  const isFact = phase === 'live_event' || phase === 'post_event';

  // ── The plain-language summary, composed from real state only ──────────────
  let summary;
  if (phase === 'unknown') {
    // Rule 1. No date means the plan cannot be timed at all, and that is the whole
    // story — do not dress it up with a count that implies progress toward a day.
    summary = 'No date yet, so nothing can be timed. Add the day and the rest of the plan falls into place.';
  } else if (blocker) {
    // Rule 2. The blocker leads, whatever the count says.
    summary = total && done >= total
      ? `Everything is ${isFact ? 'handled' : 'set'}, but one thing has gone past its date and needs you now.`
      : `One thing has gone past its date and needs you now — the other ${Math.max(0, total - done)} open ${total - done === 1 ? 'part' : 'parts'} can follow.`;
  } else if (total && done >= total) {
    summary = phase === 'live_event'
      ? 'Everything is handled. Today is about running it, not planning it.'
      : isFact ? 'Every part of the plan is handled. Nothing is waiting on you.' : 'Every basic is set. Nothing is waiting on you.';
  } else if (openNames.length) {
    const named = openNames.slice(0, 2).join(' and ');
    const rest = openNames.length > 2 ? `, plus ${openNames.length - 2} more` : '';
    summary = `Your plan is moving. ${named}${rest} still need${openNames.length === 1 ? 's' : ''} you.`;
  } else {
    summary = 'Your plan is moving.';
  }

  // THE RAIL'S STATUS LINE (cohesion #48, owner 11/24/2026): the count first,
  // then what still needs her, in one plain sentence. "Active planning · … —
  // Your plan is moving. food and vendors, plus 1 more still need you." became
  // "4 of 7 handled. Food, vendors and 1 more still need you." Where the
  // summary says something else first (no date, a blocker, all handled) it is
  // the summary, after the count.
  const countLead = total ? `${planPartsCount({ done, total, phase })}.` : null;
  let needs = null;
  if (phase !== 'unknown' && !blocker && openNames.length && !(total && done >= total)) {
    const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    const more = openNames.length - 2;
    const named = openNames.length === 1 ? cap(openNames[0])
      : openNames.length === 2 ? `${cap(openNames[0])} and ${openNames[1]}`
        : `${cap(openNames[0])}, ${openNames[1]} and ${more} more`;
    needs = `${named} still need${openNames.length === 1 ? 's' : ''} you.`;
  }
  const statusLine = [countLead, needs || (summary === 'Your plan is moving.' && countLead ? null : summary)].filter(Boolean).join(' ');

  // A recommendation assumption worth surfacing here, passed in rather than read —
  // this module does not reach into the knowledge layer.
  const assumption = opts.assumption || null;

  return {
    phase,
    lifecycleLabel: LIFECYCLE_LABELS[phase] || LIFECYCLE_LABELS.unknown,
    engineLabel: phaseCues.label || null,
    completedCount: done,
    totalCount: total,
    summary,
    statusLine,
    segments,
    blocker,
    primaryAction: phaseCues.nextCue || null,
    assumption,
    // Explicitly NOT a percentage. Categorical only — see rule 1.
    countText: total ? planPartsCount({ done, total, phase }) : null,
  };
}

/**
 * The parts still open, named, for the visible hairline.
 *
 * WHY THIS EXISTS: the hairline used to read "2 of 4 plan parts handled" beside a bar
 * whose green-vs-grey strips already encode exactly that count — one truth, printed
 * twice, and the NAMES (which only the strips' hover tooltip carried) reached no
 * touch device at all. Naming the open parts here spends the same line on information
 * the host does not otherwise have, and it needs no pointer, so touch, keyboard and
 * assistive tech all get the same sentence. Hover stays a desktop refinement.
 *
 * Same two-then-rest idiom as `summary` above, so the surface does not grow a second
 * way of saying the same thing.
 */
export function openPartsLabel(orientationResult) {
  if (!orientationResult) return '';
  const open = orientationResult.segments.filter((s) => !s.handled).map((s) => s.label);
  if (!open.length) return 'nothing open';
  if (open.length === 1) return `${open[0]} open`;
  if (open.length === 2) return `${open[0]} and ${open[1]} open`;
  return `${open[0]}, ${open[1]} +${open.length - 2} more`;
}

/**
 * The hairline's visible left label — HYBRID, and the split is deliberate.
 *
 * The board frames (Figma 922:121 "0 of 5 plan parts handled", 120:60 "4 of 7
 * clashes cleared") specify the COUNT. Naming the open parts beats the count when
 * the host is nearly done and there are one or two things left — that is real
 * information, and it is the only form that survives on touch, where the strips'
 * hover tooltip does not exist.
 *
 * But names do not survive the extremes. At 0 of 5 handled they degrade to
 * "Date & time, Place +3 more", which is longer than the count and says less. So:
 * names while the remaining list is short enough to BE a list, the specified
 * count otherwise.
 */
export function hairlineLabel(orientationResult, opts = {}) {
  const o = orientationResult;
  if (!o) return '';
  const openCount = o.segments.filter((s) => !s.handled).length;
  const done = o.completedCount;
  const total = o.totalCount;
  // ON THE DAY the engine counts run-of-show cues the host has ticked
  // (phaseProgress liveProgress), not plan parts (audit 2 lane C P0-2: "0 of 13
  // plan parts handled" on a board whose plan was done). Named for what it counts.
  if (o.phase === 'live_event') return total ? `${done} of ${total} ${SCHEDULE_WORD} cues done` : '';
  // UNDER A CALM BOARD (Renna audit follow-up, 11/22/2026). "5 of 7 · Food and
  // Vendors open" sat under "All quiet": the parts are open and nothing in them
  // is due, which is the board's own reason for being quiet. Said, not dropped.
  if (openCount > 0 && openCount <= 2) return `${done} of ${total} · ${openPartsLabel(o)}${opts.calm ? ', nothing due yet' : ''}`;
  return planPartsCount({ done, total, phase: o.phase });
}

/**
 * The hairline's right half when every plan part is handled, or null.
 *
 * The hairline shows only while the board is asking something, so with every
 * part handled the question on screen is outside the ledger. It used to say
 * "this one's still open" beside "6 of 6 plan parts handled", which read as a
 * contradiction (owner notes 12/5/2026, D11). It says what is true instead.
 */
export function hairlineTail(orientationResult) {
  const o = orientationResult;
  if (!o || !o.totalCount || o.completedCount < o.totalCount) return null;
  return 'plus the question above';
}

/**
 * A text equivalent of the segmented visual, for screen readers.
 *
 * The existing progress hairline is `aria-hidden="true"`, so its labels reach nobody
 * using assistive tech. A visual that encodes state must have a text form.
 */
export function segmentsText(orientationResult) {
  if (!orientationResult) return '';
  const o = orientationResult;
  const open = o.segments.filter((s) => !s.handled).map((s) => s.label);
  const head = `${o.lifecycleLabel}. ${o.countText || 'Nothing counted yet'}.`;
  const body = open.length ? ` Still open: ${open.join(', ')}.` : ' Nothing open.';
  const tail = o.blocker ? ' One item is past its date.' : '';
  return head + body + tail;
}

// ─── THE TALL-TABLET RIBBON (owner, 11/22/2026) ─────────────────────────────
// The tall-iPad board leads with the plan-parts ledger as a ribbon. These two
// read the SAME phaseProgress items the chips and the .eprog strips read; they
// add one fact: which open part the hero question is about (NOW).

// The hero item's own fields, mapped to a ledger part. Never the headline prose.
const DOMAIN_PART = Object.freeze({
  food: 'food', menu: 'food', catering: 'food', shopping: 'shopping',
  budget: 'budget', money: 'budget',
  vendors: 'vendors', vendor: 'vendors', caterer: 'vendors',
  guests: 'headcount', attendance: 'headcount', headcount: 'headcount',
  date: 'datetime', datetime: 'datetime',
  venue: 'location', location: 'location',
  lodging: 'lodging', rain: 'rain', weather: 'rain', crabs: 'crabs',
});

/**
 * heroPartId(action, items) -> the id of the OPEN ledger part the hero is
 * about, or null. A phase decision identity ('phase:food') wins; then the
 * item's domain/category. A handled part is never the one being asked for.
 */
export function heroPartId(action, items) {
  if (!action) return null;
  const list = Array.isArray(items) ? items : [];
  const open = (id) => !!id && list.some((it) => it && it.id === id && !it.handled);
  const phase = /^phase:(\w+)$/.exec(String(action.decisionId || action.id || ''));
  if (phase && open(phase[1])) return phase[1];
  for (const k of [action.domain, action.category]) {
    const id = DOMAIN_PART[String(k || '').toLowerCase()];
    if (open(id)) return id;
  }
  // THE VENUE ASK (H5, audit batch 9) declares no domain: it names its blocker or its ask, and it is the place's part.
  if (action.blockerType === 'venue-selection' || ['location', 'town', 'venue-kind'].includes(action.askKind)) {
    const place = ['location', 'venueaddress'].find(open);
    if (place) return place;
  }
  // A BUY IS SHOPPING (owner screenshot 12/9/2026, 4:08 AM): "Bug spray … 1 kit
  // today" led the board while "Shopping needs you", yet no part was lit — the
  // buy task declares no domain. A step that points at a line to buy (its route
  // focuses a line of the list) is the Shopping part's work, when Shopping is open.
  const r = action.route || action.primaryRoute || null;
  if (r && r.foodFocus && open('shopping')) return 'shopping';
  return null;
}

/**
 * planRibbon(phaseCues, heroAction) -> { parts:[{id, handled, now, route,
 * cueLabel, why}], done, total, allHandled, phase } or null when there is no ledger.
 */
export function planRibbon(phaseCues, heroAction) {
  // The one progress reader (lib/planProgress, cause 3): the ribbon, the strip
  // and "what's counted" count the same parts the same way.
  const pp = planPartsProgress(phaseCues);
  if (!pp) return null;
  const nowId = heroPartId(heroAction, phaseCues.items.filter(Boolean));
  const parts = pp.parts.map((p) => ({
    id: p.id, handled: p.handled, now: !p.handled && p.id === nowId,
    route: p.route, cueLabel: p.cueLabel, why: p.why,
  }));
  return { parts, done: pp.done, total: pp.total, allHandled: pp.allHandled, phase: pp.phase };
}
