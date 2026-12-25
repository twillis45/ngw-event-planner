// ── THE RUNWAY (owner pick 12/8/2026: the plan pulse, A + B) ────────────────
// B — the plan's parts, the current one lit — is already on the board: the
// ribbon (tall iPad) and the phone's segments, both from the one progress
// reader (planRibbon). A is the missing half: WHEN. The open checklist steps,
// placed between today and the day by the date each is due, so "am I on
// time?" is one look. Nothing is ranked or scored here: each step's place is
// its own due date (lib/taskLead, the one reader of "when is it due"), and the
// words for late are the checklist's own (taskWindowClosed + taskWasReachable:
// a window that closed before the plan existed is "due now", never late).
import { daysUntil } from './dates';
import { timelineStepResolved } from './taskEngine';
import { taskDueInDays, taskWindowClosed, taskWasReachable, planningStepAfterTheDay } from './taskLead';
import { slidWords } from './nextStepWords';
import { stepIsDone } from './taskEngine';

const WEEK = 7;

/**
 * planRunway(event, now) → null, or
 *   { days, marks:[{ id, label, dueIn, pos, state }], late, soon, later, undated, open }
 * `pos` is 0 at today and 1 at the day; a late step sits at 0 (behind today).
 * `state` is 'late' | 'soon' | 'later'. Undated steps are counted, not placed.
 * Null when the event has no date in the future or nothing is open.
 */
export function planRunway(event, now) {
  if (!event || typeof event !== 'object') return null;
  const days = daysUntil(event.date, now);
  if (days == null || days < 0) return null;
  const live = (Array.isArray(event.timeline) ? event.timeline : []).filter((t) => t && !t.retired && !stepIsDone(event, t));
  const open = live.filter((t) => { try { return !timelineStepResolved(event, t); } catch { return true; } });
  if (!open.length) return null;
  const marks = [];
  let undated = 0;
  for (const t of open) {
    let due = null;
    try { due = taskDueInDays(t, event, now); } catch { due = null; }
    let afterDay = false;
    try { afterDay = planningStepAfterTheDay(t, event, now); } catch { afterDay = false; }
    // No due date: counted, not placed. Owed after the day, or a day-of step
    // asked after it: not on the road to the day, so not on this runway.
    if (due == null) { undated += 1; continue; }
    if (afterDay || due > days) continue;
    let closed = false; let reachable = true;
    try { closed = taskWindowClosed(t, event, now); reachable = taskWasReachable(t, event); } catch { /* keep defaults */ }
    const state = closed && reachable ? 'late' : (due <= WEEK ? 'soon' : 'later');
    const pos = days > 0 ? Math.max(0, Math.min(1, due / days)) : 0;
    marks.push({ id: t.id, label: t.task || t.label || '', dueIn: due, pos, state });
  }
  marks.sort((a, b) => a.dueIn - b.dueIn);
  const count = (s) => marks.filter((m) => m.state === s).length;
  return { days, marks, late: count('late'), soon: count('soon'), later: count('later'), undated, open: open.length };
}

/**
 * "Five things slid. Here’s a calmer order. 3 this week · 9 later" — only the
 * parts that are non-zero. WM5 (owner YES 12/10/2026): a step past its window is
 * said like a friend would, not counted at the host. "Here’s a calmer order" is
 * said only when there IS an order to show: two or more slid, and the strip opens
 * the checklist at the step due first (the checklist's own due-date order).
 * Nothing slid: the line is the same plain counts as before.
 * `withOrder:false` leaves the offer out of the line: under ?neu=1 the offer is its own
 * key beside the strip (it opens the order as a sheet), so it is not said twice.
 */
export function planRunwayLine(r, { withOrder = true } = {}) {
  if (!r) return '';
  const parts = [];
  // THE DAY IS THIS WEEK (owner screenshot 12/11 05:16, a watch party a day out: "What is this asking?"): "4 this
  // week" between Today and Tomorrow named nothing. When the day itself is inside the week, every open step is
  // before the day, so the line counts steps and says so, naming today or tomorrow.
  if (r.soon) parts.push(typeof r.days === 'number' && r.days <= WEEK
    ? `${r.soon} step${r.soon === 1 ? '' : 's'} ${r.days === 0 ? 'left today' : r.days === 1 ? 'before tomorrow' : 'before the day'}`
    : `${r.soon} this week`);
  if (r.later) parts.push(`${r.later} later`);
  const rest = parts.join(' · ');
  if (!r.late) return rest;
  const slid = slidWords(r.late) + (withOrder && r.late > 1 ? ' Here’s a calmer order.' : '');
  return rest ? `${slid} ${rest}` : slid;
}
