// ─── WAVE 3: THE DAY, AS A PATH (spec frozen 12/1/2026, §4a;
// https://claude.ai/artifact/5MHXNhAFhAFAgD52p8v6Ev). Behind ?parts=new.
// The Day declared for the shared engine (lib/partPath) the way Wave 2's parts
// are (lib/partPathsB): the steps start to finish, and the one button for the
// step that is now.
//
// Steps: before (the day-of list), then the day's phases, from dayPhases, or
// on a multi-day event the phases of the day holding the cue (programmeDays).
// A phase with no rows is dropped, as the spine drops it.
//
// The engine is dayState (the one reader the board and both shells use), not
// a second ranker: the lit step is the phase that holds dayState's nowCue.
// Before the doors open (dayState.doorsOpen false) with day-of items open,
// `before` is lit. Preview (any other day, or an untimed run of show) shows
// the same path with nothing lit. No engineChoice / boardDecisionND pick
// applies on the day.
//
// A step shows done only from a saved fact (#367's rule): the day-of ticks
// (safetyChecked, or the checklist step they come from) and the rosDone ledger.
import { dayPhases, programmeDays, isMultiDay, phaseOfCue, rosAnchorMin, dayOfRow } from './dayPhases';
import { parseMin, rowOrder } from './dayAlerts';
import { partPath } from './partPath';
import { DATE_PART, datePathState } from './partPathsB';
import { startTimeReading } from './startTimeFieldsToPersist';

/** The day-of list's one name: the path's step and the card it opens (orchestrator, 12/2/2026). */
export const DAY_OF_LIST_LABEL = 'Before guests arrive';

const PHASE_STEPS = [
  { k: 'setup', label: 'Setup' },
  { k: 'doors', label: 'Doors' },
  { k: 'program', label: 'The event' },
  { k: 'wrap', label: 'Send-off' },
];

/** The cue button's words, live and in the walk-through (one source). */
export const cueDoneLabel = ({ solemn, last, walk = false }) =>
  solemn ? 'Continue when ready' : last ? 'Done — that’s the last one' : walk ? 'Done — next' : 'Done — what’s next';

// The rows the app holds carry a time, not the _min the phases read (lib/
// playbooks drops its sort helper; the host's own rows never had one). Derive
// it from the row's own time and day, so the phases come from the times.
const MINUTES_PER_DAY = 1440;
const withMinute = (r) => {
  if (!r || r._min != null) return r;
  const m = rowOrder(r);
  return m == null ? r : { ...r, _min: (dayOfRow(r) - 1) * MINUTES_PER_DAY + m };
};

/** The run of show, counted once (3.8, audit batch 9): every moment is either done (on the row or the rosDone ledger) or
 *  still listed, so the count over the list and the rows under it agree as she ticks and unticks. */
export function dayMoments(event, ros) {
  const { rows, done } = dayRows(event, ros);
  const open = rows.filter((r) => !(r.done || done[r.id]));
  return { total: rows.length, done: rows.length - open.length, open };
}

/**
 * The doors: her start time when it parses (dayState's doorsOpen rule), else
 * the first timed row (the spine's anchor).
 */
export function dayAnchorMin(event, rows) {
  const start = parseMin(event && event.startTime);
  return start != null ? start : rosAnchorMin(rows);
}

// The rows, their anchor and the done ledger, read once for the path and the
// spine alike (one derivation; orchestrator, 12/2/2026).
function dayRows(event, ros) {
  const rows = (Array.isArray(ros) ? ros : []).filter(Boolean).map(withMinute);
  const done = (event && event.rosDone && typeof event.rosDone === 'object') ? event.rosDone : {};
  return { rows, done, anchor: dayAnchorMin(event, rows) };
}

/**
 * THE PHASE SPINE (The Day, preview): the same phases the path reads. Rows
 * carry a time, not _min, so the spine used to bucket by kind alone and the
 * host's own rows all landed in "The event". { phases, programme }.
 */
export function daySpine(event, ros) {
  const { rows, done, anchor } = dayRows(event, ros);
  return {
    phases: (() => { try { return dayPhases(rows, anchor, done); } catch { return []; } })(),
    programme: (() => { try { return programmeDays(rows, anchor, done); } catch { return []; } })(),
  };
}

/**
 * @param event   the event (rosDone, startTime)
 * @param ros     the effective run of show (rows carry `done`)
 * @param dayNow  dayState(event, ros, now): nowCue, doorsOpen
 * @param opts    { live, list: dayOfList(event) or null, solemn }
 */
export function dayPathState(event, ros, dayNow, { live = false, list = null, solemn = false } = {}) {
  const { rows, done, anchor } = dayRows(event, ros);
  const nowCue = live && dayNow && dayNow.nowCue ? rows.find((r) => r.id != null && r.id === dayNow.nowCue.id) || withMinute(dayNow.nowCue) : null;
  const at = nowCue ? phaseOfCue(rows, anchor, nowCue) : null;
  let phases; let dayLabel = '';
  if (isMultiDay(rows)) {
    const programme = (() => { try { return programmeDays(rows, anchor, done); } catch { return []; } })();
    const day = (at && programme.find((d) => d.day === at.day))
      || programme.find((d) => d.state === 'now') || programme[programme.length - 1] || null;
    phases = day ? day.phases : [];
    dayLabel = day ? day.label : '';
  } else {
    phases = (() => { try { return dayPhases(rows, anchor, done); } catch { return []; } })();
  }
  // The step is "Before guests arrive": only the jobs due before the start count toward it (3.7).
  const all = list && Array.isArray(list.items) ? list.items : [];
  const later = all.filter((i) => (i.slot || 'before') !== 'before');
  const early = all.length - later.length;
  const dayOf = early ? { total: early, done: Math.max(0, Math.min(early, (Number(list.done) || 0) - later.filter((i) => i.checked).length)) } : null;
  const listOpen = !!dayOf && dayOf.done < dayOf.total;
  const beforeLit = !!live && !!dayNow && !dayNow.doorsOpen && listOpen;
  const open = rows.filter((r) => !(r.done || done[r.id])).length;
  return {
    live: !!live, solemn: !!solemn, dayOf, beforeLit, dayLabel, open,
    phase: Object.fromEntries(phases.map((p) => [p.id, p])),
    nowPhase: at ? at.phase : null,
  };
}

const phaseStep = ({ k, label }) => ({
  k, label,
  when: (s) => !!s.phase[k],
  done: (s) => s.phase[k].done >= s.phase[k].total,
  now: (s) => !s.beforeLit && s.nowPhase === k,
  sub: (s) => s.dayLabel,
  value: (s) => { const left = s.phase[k].total - s.phase[k].done; return left > 0 ? left + ' to go' : 'Done'; },
});

export const DAY_PART = {
  key: 'day',
  questions: [],
  steps: [
    { k: 'before', label: DAY_OF_LIST_LABEL, when: (s) => !!s.dayOf,
      done: (s) => s.dayOf.done >= s.dayOf.total, now: (s) => s.beforeLit,
      // Settled, the count lives on the folded card; the step says Done, once.
      value: (s) => (s.dayOf.done >= s.dayOf.total ? 'Done' : s.dayOf.done + ' of ' + s.dayOf.total) },
    ...PHASE_STEPS.map(phaseStep),
  ],
  action: (s, current) => {
    if (!s.live || !current) return null;
    if (current === 'before') return { step: 'before', kind: 'day-of-list', label: 'Check the day-of list' };
    return { step: current, kind: 'cue-done', label: cueDoneLabel({ solemn: s.solemn, last: s.open === 1 }) };
  },
};

/**
 * THE START-TIME QUESTION (spec §4a; Q2, decided 12/1/2026). One question,
 * asked only while the start time is ours: none set but one to propose
 * (proposeStartTime), or one we derived awaiting her yes. Date & time owns the
 * fact (Wave 2 B1); The Day asks with Date & time's own button for its time
 * step, so the words are one source and the page writes through the same
 * writeStartTime. Null when there is nothing to ask (or no day yet: Date &
 * time asks for the day first). Never invents a time.
 * @param proposal  proposeStartTime(event, weather), or null
 */
export function dayStartQuestion(event, proposal) {
  const e = event || {};
  let s; let d;
  try { s = datePathState(e, { proposal }); d = partPath(DATE_PART, s); } catch { return null; }
  if (d.current !== 'time' || !d.action || (d.action.kind !== 'use-time' && d.action.kind !== 'confirm-time')) return null;
  const use = d.action.kind === 'use-time';
  return {
    k: 'start-time',
    ask: 'Is ' + (use ? s.proposal.label : s.time) + ' right?',
    label: use ? s.proposal.label : s.time,
    proposed: use,
    // A read hour ("at 5", stored 5:00 PM) says what she said and what we made
    // of it, the approved sentence (startTimeReading), not a silent guess.
    why: use ? s.proposal.why || '' : ((() => { try { const r = startTimeReading(e); return r ? r.line : ''; } catch { return ''; } })() || String(e.startTimeWhy || '')),
    action: d.action,
    hhmm: use ? s.proposal.hhmm : String(e.startTime || ''),
  };
}
