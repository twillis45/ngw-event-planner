// ─── THE DAY, START TO FINISH (Wave 3 spec §4a, frozen 12/1/2026) ────────────
//
// The Day reads like every part page (lib/partPath): its steps with their state
// and what is left, one step lit, and the lit step is where the page's one
// button acts. Nothing here is authored:
//   - the steps are the day's own phases (lib/dayPhases), or one per day on a
//     multi-day run of show (programmeDays), so a phase with no rows is not drawn;
//   - "Before guests arrive" leads when the type has a day-of list (dayOfList);
//   - a step is done only when every cue in it is ticked (the rosDone ledger),
//     or, for the list, every item is checked;
//   - the lit step is the phase holding the cue the clock is on (lib/dayState's
//     nowCue), and only while the day is live. A preview lights nothing: the
//     page's button there is the walk-through's or the start-time offer's.
//
// The list never takes the light from the clock: on the day the one button is
// the now card's ("Done — what's next"), which acts on a cue, so the lit step
// is that cue's phase. The list stays a step with its own count.
//
// Pure: no React, no wall clock. The caller passes what the stage already read.

import { partPath } from './partPath';
import { dayPhases, programmeDays, phaseOfRow, dayOfRow } from './dayPhases';

/** The anchor the stage's spine uses: the first timed row's absolute minute. */
export function dayAnchorMin(ros) {
  const first = (Array.isArray(ros) ? ros : []).find((r) => r && r._min != null && r.time);
  return first ? first._min : null;
}

const left = (total, done) => (total - done > 0 ? (total - done) + ' to go' : 'Done');

/**
 * @param {object} p
 * @param {Array}  p.ros        the run of show the stage shows (today's rows on a trip day)
 * @param {number|null} p.anchorMin  dayAnchorMin(ros)
 * @param {object} p.done       event.rosDone
 * @param {boolean} p.live      the day is live (the stage's liveDay)
 * @param {object} [p.nowCue]   dayState(...).nowCue
 * @param {object|null} [p.dayOf]  { done, total } from dayOfList, or null
 * @param {boolean} [p.multiDay] one step per day (programmeDays)
 * @returns {{ steps: Array<{k,label,val,state}>, current: string|null, action: null }}
 */
export function dayPath({ ros, anchorMin = null, done = {}, live = false, nowCue = null, dayOf = null, multiDay = false }) {
  const rows = (Array.isArray(ros) ? ros : []).filter(Boolean);
  const ledger = done && typeof done === 'object' ? done : {};
  const steps = [];
  if (dayOf && dayOf.total > 0) {
    steps.push({ k: 'before', label: 'Before guests arrive', value: () => dayOf.done + ' of ' + dayOf.total,
      done: () => dayOf.done >= dayOf.total, now: () => false });
  }
  let nowKey = null;
  if (multiDay) {
    for (const d of programmeDays(rows, anchorMin, ledger)) {
      steps.push({ k: 'day-' + d.day, label: d.label, value: () => left(d.total, d.done), done: () => d.done >= d.total });
    }
    if (live && nowCue) nowKey = 'day-' + dayOfRow(nowCue);
  } else {
    for (const ph of dayPhases(rows, anchorMin, ledger)) {
      steps.push({ k: ph.id, label: ph.label, value: () => left(ph.total, ph.done), done: () => ph.done >= ph.total });
    }
    if (live && nowCue) nowKey = phaseOfRow(nowCue, anchorMin);
  }
  for (const st of steps) if (st.k !== 'before') st.now = () => st.k === nowKey;
  return partPath({ key: 'day', questions: [], steps }, {});
}
