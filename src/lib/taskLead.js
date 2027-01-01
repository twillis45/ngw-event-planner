// ─── When is a task actually due? ONE reader. ────────────────────────────────
//
// THE BUG (2026-07-14): nothing in this app was EVER overdue. Not one task, on any
// event, ever. The playbooks author real lead times — crabFeast's "Pre-order the crabs
// by size and count" is `when: 'T-5d'` — and then the contract breaks in transit:
//
//   playbookChecklist WRITES     week: taskPhaseLabel(offset)  →  'Week of'
//   every consumer READS         /T-(\d+)\s*d/.exec(task.week) →  never matches
//                          or    PHASE_OFFSET[task.week]       →  keys are 'Week Of'
//                                                                 (TitleCase — and
//                                                                 '2 weeks out' vs
//                                                                 '2 Weeks Out')
//
// So `isTaskOverdue` was permanently false, `overdueCount` permanently 0, the readiness
// engine's decision axis permanently "No open decisions", `classifyTemplateTaskUrgency`
// permanently 'standard', and the day-of "N things still open" alert could never fire.
// A host who never pre-ordered the crabs was never told. App-wide, silent.
//
// The half of the contract that WAS right: `dueInDays` is already written on every task
// — but it is `dte + offset`, computed at GENERATION time, so it is a snapshot that goes
// stale the moment the task is persisted into event.timeline and the calendar moves on.
//
// The stable number is the OFFSET — days relative to the event, which never decays.
// This module owns it, and everything that asks "is this late?" asks here.
//
// A note on the label: taskPhaseLabel's prose ('Week of', 'Day before') is a fine thing
// to SHOW a host. Its sin was being load-bearing. It stays a label; it stops being data.

import { isCalledOff } from './offState';
import { daysUntil, getToday, spanEnd } from './dates';
import { timelineStepResolved, stepIsDone } from './taskEngine';

// The prose buckets taskPhaseLabel emits, mapped back to the lead they represent — the
// fallback for tasks persisted before `leadDays` existed. Lowercased on lookup so the
// TitleCase-vs-sentence-case mismatch that caused this whole bug cannot recur.
//
// 2026-07-15 wave-6: extended to the FULL runtime vocabulary. App.js's PHASE_OFFSET
// table (the phase model the stored timeline's TitleCase `week` labels come from,
// App.js ~:1832) holds 19 keys including the near-term crunch band — '3 Weeks Out',
// '10 Days Out', '5 Days Out' … 'Event Day'. None of those resolved here, so a stored
// playbook row ('5 Days Out', offsetDays: 5) had NO readable lead and could never be
// overdue. Every key that table holds must resolve below (see taskLeadVocabulary test).
// '1 month out' stays -31 (taskPhaseLabel's own bucket claim, test-pinned) even though
// PHASE_OFFSET says '1 Month Out' → -30; stored rows carry the exact offsetDays anyway,
// so the label only decides for label-only legacy rows and 1 day of slack is the
// label's own imprecision, not ours.
const LABEL_TO_LEAD = {
  'day of': 0,
  'event day': 0,
  // AFTER the event -- a POSITIVE lead, which this table had never held because
  // nothing in the corpus was ever due after the day. The generic pattern below
  // catches "N days after"; this entry catches the singular prose form.
  'the day after': 1,
  'day before': -1,
  '2 days out': -2,
  '3 days out': -3,
  '4 days out': -4,
  '5 days out': -5,
  'week of': -7,
  '10 days out': -10,
  '2 weeks out': -14,
  '3 weeks out': -21,
  '1 month out': -31,
  // '12 Months Out' etc. from the legacy PHASE_OFFSET vocabulary — same table, one place.
  '1 months out': -30, '2 months out': -61, '3 months out': -91, '4 months out': -121,
  '5 months out': -152, '6 months out': -182, '8 months out': -243, '10 months out': -304,
  '12 months out': -365,
};

/**
 * Days relative to the event this task should be done by. ≤ 0 (before the event).
 * Null when the task carries no lead at all — which is NOT the same as "due today",
 * and callers must not treat it as one.
 */
export function taskLeadDays(task) {
  if (!task) return null;
  // 1. The authored number, persisted. The only non-lossy source. The != null guard
  //    matters: Number(null) is 0, and a playbookChecklist row whose `when` was null
  //    persists leadDays: null — "no lead" must stay null, never coerce to "due today".
  if (task.leadDays != null && Number.isFinite(Number(task.leadDays))) return Number(task.leadDays);
  // 2. The STORED timeline schema's authored number. playbookTimelineEntries persists
  //    `offsetDays` — POSITIVE days-before-event, straight from the playbook milestone
  //    (App.js ~:3005) — alongside a TitleCase `week`. This is the schema every event
  //    created from a playbook actually carries; before wave-6 this reader skipped it
  //    and fell through to a label table that didn't know '5 Days Out' either.
  if (Number.isFinite(task.offsetDays)) return 0 - task.offsetDays; // 0 - 0 = +0, never -0
  // 3. An authored 'T-5d' string, if a caller kept one.
  const m = /T-\s*(\d+)\s*d/i.exec(String(task.when || ''));
  if (m) return -Math.abs(Number(m[1]));
  if (/^T-?0|^T0/i.test(String(task.when || ''))) return 0;
  // 4. The prose bucket, for tasks written before leadDays existed. Lossy but honest:
  //    it is the label's own bucket, not a guess dressed up as precision.
  const label = String(task.week || '').trim().toLowerCase();
  const lead = LABEL_TO_LEAD[label];
  if (lead != null) return lead;
  // taskPhaseLabel can emit ANY "N months out" (7, 9, 11…), not just the ones the table
  // lists — seed events surfaced '7 months out' and got a null lead. Same bucket logic,
  // generic — and the same courtesy for weeks and days, so the near-term vocabulary
  // ('6 days out', '4 weeks out') can never regrow a dead spot: the number is the
  // label's own claim, lossy only to the extent the label was.
  const mm = /^(\d+)\s*months? out$/.exec(label);
  if (mm) return -(Number(mm[1]) * 30);
  const mw = /^(\d+)\s*weeks? out$/.exec(label);
  if (mw) return -(Number(mw[1]) * 7);
  const md = /^(\d+)\s*days? out$/.exec(label);
  if (md) return -Number(md[1]);
  // Post-event prose, the mirror of "N days out". Positive because it is owed
  // AFTER the day, and the sign is the whole meaning.
  const ma = /^(\d+)\s*days? after$/.exec(label);
  if (ma) return Number(ma[1]);
  return null;
}

/**
 * Days from TODAY until this task is due, computed live against the event date.
 * Negative = past its window. Null when the task has no lead or the event has no date.
 */
export function taskDueInDays(task, event, now) {
  const lead = taskLeadDays(task);
  if (lead == null) return null;
  // A step owed AFTER the day counts from the LAST day of a multi-day event
  // (audit 2 lane C P1-4): a trip's thank-yous were due a week after day 1.
  // A step timed inside a plan of several days counts from its first day (audit 2.1, shiva).
  const fromFirst = !!(task.provenance && task.provenance.fromFirstDay);
  const anchor = lead > 0 && !fromFirst ? (spanEnd(event) || (event && event.date)) : (event && event.date);
  const toEvent = daysUntil(anchor, now);
  if (toEvent == null) return null;
  // A mourner is never told a step is late: it reads "today" (audit 2.1).
  return task.provenance && task.provenance.neverLate ? Math.max(0, toEvent + lead) : toEvent + lead;
}

// Owed after the day itself (thank-yous, returns): nothing about it is waiting on anyone before the day.
export const stepIsOwedAfterTheDay = (task) => taskLeadDays(task) > 0;

/**
 * A step whose job was to get the day ready, asked once the day has passed.
 * It is not late then — it simply did not happen — so it is never overdue and
 * never "past its window" (audit 2 lane C P0-4: Renna's overdue count climbed
 * 12 → 21 → 29 after the date). Steps owed after the day (lead > 0) still come due.
 */
export function planningStepAfterTheDay(task, event, now) {
  const lead = taskLeadDays(task);
  if (lead == null || lead > 0) return false;
  const toEnd = daysUntil(spanEnd(event) || (event && event.date), now);
  return toEnd != null && toEnd < 0;
}

/**
 * Was this task ever REACHABLE? An event created two days out never had a chance at a
 * 21-day-lead task — that is a tight timeline, not the host being late, and blaming them
 * for it is how an app teaches people to ignore it. Same guard the decision board already
 * applies (playbooks/index.js wasReachable); unknown createdAt ⇒ assume reachable, which
 * preserves behaviour for legacy events with no timestamp.
 */
export function taskWasReachable(task, event) {
  if (!event || !event.createdAt) return true;
  const lead = taskLeadDays(task);
  if (lead == null) return true;
  const runwayAtCreation = daysUntil(event.date, new Date(event.createdAt));
  if (runwayAtCreation == null) return true;
  return (runwayAtCreation + lead) >= 0;
}

/**
 * Past its window, still not done, and it was fair to expect it.
 *
 * THE overdue policy — 2026-07-15 wave-6. There were three: this one, App.js's private
 * isTaskOverdue (a TitleCase PHASE_OFFSET membership gate + "only risk_lost counts"),
 * and workflowCompression's ≤30-day do_now forgiveness leaking into counts via that
 * risk_lost gate. Same task, three verdicts, hero and board disagreeing. Now App.js
 * delegates here, dayAlerts defaults here, and CommandCenter reads this export for its
 * counts. workflowCompression keeps grading urgency TIERS (do_now vs risk_lost is real
 * triage language) but no tier ever decides whether a task is overdue again.
 *
 * The one piece of "compression forgiveness" that was defensible lives here already:
 * createdAt reachability (taskWasReachable). An event created 2 days out never had a
 * chance at a T-21d task — tight timeline, not a late host. The rest of the forgiveness
 * (a window ≤30 days past reads as not-overdue) was the bug, not a feature.
 *
 * Also honors the decision board's Extend: a snooze (task.snoozedUntil, YYYY-MM-DD)
 * suppresses overdue until the snooze date passes — previously App.js applied this and
 * the lib didn't, so a deferred item was hidden on one surface and counted on another.
 */
// OPEN PAST ITS WINDOW (owner, 11/26/2026: "App is lying somewhere"): not done,
// not handled by the plan, not snoozed, and past its due date — whether or not
// the plan existed back then. What The Day counts as "still open". A step that
// was due before the plan was made is still undone; it is just not the host's
// fault, which is the one thing taskIsOverdue adds below.
export function taskIsOpenPastWindow(task, event, now) {
  if (!task || stepIsDone(event, task)) return false;
  // ONE done-truth (W12 closed, 2026-07-22): a task the event's own state proves
  // handled (effectiveDone — booked venue, paid balance) cannot be overdue, even
  // unticked. Living HERE, in the one overdue policy, every reader converges —
  // including the frozen planner calendars, which delegate to this function
  // through App.js's isTaskOverdue wrapper. Defensive: callers sometimes pass a
  // synthetic {date, type} event; a reader crash must never invent an overdue.
  // …and since 11/20/2026 (hero-clears sweep) the WHOLE "is this step handled"
  // answer the checklist prints — retired, the arrivals grid, a bought food shop
  // — so the hero never calls overdue a step the checklist calls handled.
  if (task.retired) return false;
  if (isCalledOff(event)) return false;   // off: no step is past anything (owner 1/1/2027, "hide them")
  try { if (event && timelineStepResolved(event, task)) return false; } catch { /* fall through to timing */ }
  if (task.snoozedUntil && new Date(task.snoozedUntil + 'T00:00:00') > getToday(now)) return false;
  if (planningStepAfterTheDay(task, event, now)) return false;
  const due = taskDueInDays(task, event, now);
  if (due == null) return false;
  return due < 0;
}

export function taskIsOverdue(task, event, now) {
  return taskIsOpenPastWindow(task, event, now) && taskWasReachable(task, event);
}

/**
 * Is this row's window CLOSED — i.e. does the checklist print "N days past its
 * window" over it?
 *
 * DELIBERATELY NOT `taskIsOverdue` (2026-09-18). That one is the BLAME policy: it
 * forgives a snoozed row, and a row the event was created too late to ever reach.
 * This is the DISPLAY fact — the same number `taskDueLabel` renders from — so a
 * surface that needs to reason about what the host is being SHOWN reads this and
 * cannot drift from the label sitting beside it.
 *
 * The distinction is load-bearing, and it was found the hard way: a calm-state
 * veto built on `taskIsOverdue` measured green in jest and was INERT on the real
 * screen, because the rows the host was reading as late were ones the blame
 * policy had already forgiven. "Is the host being told this is late" and "is the
 * host to blame for it being late" are two different questions, and the hero was
 * answering the second while the list in front of them showed the first.
 */
export function taskWindowClosed(task, event, now) {
  if (!task || stepIsDone(event, task) || task.retired) return false;
  if (planningStepAfterTheDay(task, event, now)) return false;
  const due = taskDueInDays(task, event, now);
  return due != null && due < 0;
}

/** Due today or in the next `within` days (default 3), and not already overdue. */
export function taskIsDueSoon(task, event, within = 3, now) {
  if (!task || stepIsDone(event, task)) return false;
  const due = taskDueInDays(task, event, now);
  return due != null && due >= 0 && due <= within;
}

/**
 * Honest due language. The old dueLabel() returned 'today' for ANY dueInDays <= 0, so a
 * pre-order 13 days past its window still read "Buy the crabs — 4 bushels today". It never
 * said the window had closed. A closed window is not a deadline; it is a different problem,
 * and the host deserves to be told which one they have.
 */
/** Past this many days late, the exact count stops informing and starts
 *  reading as a rendering error. Two months: long enough that a real 6-week
 *  slip keeps its number, short enough that a playbook-runway artifact loses
 *  the spurious digits. */
const LATE_BEYOND_COUNTING = 60;

/** How late, in the one wording every screen uses ("3 days late"; "late" once the count stops informing). Calls read it too. */
export function lateWords(daysLate) {
  const n = Math.abs(Number(daysLate) || 0);
  if (n > LATE_BEYOND_COUNTING) return 'late';
  return `${n} ${n === 1 ? 'day' : 'days'} late`;
}

export function taskDueLabel(task, event, now) {
  const due = taskDueInDays(task, event, now);
  if (due == null) return '';
  if (planningStepAfterTheDay(task, event, now)) return 'before the day';
  if (due < 0) {
    if (isCalledOff(event)) return '';
    // A TIGHT TIMELINE IS NOT LATENESS (issue #100, D-10): a window that closed
    // before the plan existed was never the host's to miss. taskIsOverdue
    // already forgives it; the label beside it has to agree, or the list blames
    // the host the policy cleared. Still urgent: taskWindowClosed stays true.
    if (!taskWasReachable(task, event)) return 'due now';
    const late = Math.abs(due);
    // ── FALSE PRECISION READS AS A BUG (2026-08-21) ──────────────────────────
    // Caught in a marketing frame: a wedding 85 days out showed "280 days past
    // its window" on its budget task. Arithmetically exact -- the wedding
    // playbook authors that task at T-365 -- and useless. Nobody plans a
    // wedding 280 days late; the host started inside a runway shorter than the
    // playbook assumes, which is the ordinary case and not a failure. A number
    // that large stops being information and starts looking like a defect.
    //
    // THE FIRST RULE HERE WAS `late > daysToEvent` AND IT WAS WRONG, caught by
    // an existing test rather than by reasoning: as the event approaches,
    // daysToEvent goes to zero and every late task collapses to "long past".
    // A crab pre-order 13 days past its window on an event TOMORROW is exactly
    // the case that matters most, and it was being stripped of its number.
    //
    // So the instrument is absolute, because the thing being fixed is how a
    // number READS, not what it equals. Past about two months, "N days late"
    // is not a figure anyone acts on -- it is a figure people assume is broken.
    // Under it, the count is real and stays.
    // Host words (owner OK 12/3/2026, Guests audit F-15): "3 days late", not
    // planner jargon ("past its window").
    return lateWords(late);
  }
  if (due === 0) return 'today';
  if (due === 1) return 'tomorrow';
  return `in ${due} days`;
}
