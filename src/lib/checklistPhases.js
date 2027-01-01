// ─── THE CHECKLIST, GROUPED BY WHEN (cohesion batch D, 11/24/2026) ───────────
//
// Audit 11/24/2026 #10 (P1): 41 steps in one unlabeled list. Owner D1 (11/24):
// group by when, in phases with their dates said once. This reads only the
// one due-date reader (taskLead: taskDueInDays / taskLeadDays, against
// event.date); it never reads a step's words.
//
// Phases, in date order:
//   • one per calendar month before the last week: "By the end of February",
//     and for the event's own month "Early March · Mar 1–13";
//   • "The last week · Mar 14–19" (6 to 1 days before);
//   • "On the day · Sat, Mar 20" (lead 0);
//   • "After the party" (owed after the day);
//   • "No date set" last: a row whose lead nothing can read (a step she wrote,
//     a sample row whose timing is prose). It keeps its own `week` words.
// Each phase carries `start` (ISO, '' for no date) so callers and tests can
// check the order without reading labels.
import { isCalledOff } from './offState';
import { taskDueInDays, taskLeadDays, taskWasReachable, planningStepAfterTheDay } from './taskLead';
import { isSolemnEvent } from './solemn';
import { stepIsDone, timelineStepResolved } from './taskEngine';
import { getToday, daysUntil, SHORT_NOTICE_DAYS, spanEnd } from './dates';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const short = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
// A step in another year says its year (batch 3: a June 2026 date read as the June 2027 wedding).
export const stepDateText = (d, now = new Date()) => d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', ...(d.getFullYear() !== getToday(now).getFullYear() ? { year: 'numeric' } : {}) });
const range = (a, b) => (a.getMonth() === b.getMonth() ? `${short(a)}–${b.getDate()}` : `${short(a)}–${short(b)}`);

const eventDay = (event) => {
  const s = String((event && event.date) || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T00:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** When one step is due: { due: Date|null, dueIn: number|null, key }. */
export function stepWhen(task, event, now) {
  const E = eventDay(event);
  const dueIn = taskDueInDays(task, event, now);
  const lead = taskLeadDays(task);
  if (!E || dueIn == null || lead == null) return { due: null, dueIn: null, key: 'nodate' };
  // DUE NOW IS DATED TODAY: a step whose day passed before the plan was made (the calendar's same rule).
  const dueNow = dueIn < 0 && !isCalledOff(event) && !stepIsDone(event, task) && !taskWasReachable(task, event) && !planningStepAfterTheDay(task, event, now);
  const due = addDays(getToday(now), dueNow ? 0 : dueIn);
  // A step inside a plan of several days sits on its own day, not "Afterward" (audit 2.1, shiva).
  if (lead > 0) return { due, dueIn, key: task.provenance && task.provenance.fromFirstDay && iso(due) <= String(spanEnd(event) || '') ? `d-${iso(due)}` : 'after' };
  if (lead === 0) return { due, dueIn, key: 'day' };
  if (lead >= -6) return { due, dueIn, key: 'week' };
  return { due, dueIn, key: `m-${due.getFullYear()}-${String(due.getMonth() + 1).padStart(2, '0')}` };
}

/**
 * checklistPhases(event, rows, now) → [{ key, label, start, rows }]
 *   rows: [{ t, i }] (the open steps, any order). Each phase's rows are in due
 *   order, then their place in the list. Empty phases are left out.
 */
export function checklistPhases(event, rows, now = new Date()) {
  const E = eventDay(event);
  const buckets = new Map();
  // ON SHORT NOTICE the past-window steps are two groups: still possible, and too late (with what to do instead).
  const left = E ? daysUntil(event.date, now) : null;
  const short = left != null && left >= 0 && left < SHORT_NOTICE_DAYS;
  for (const r of rows || []) {
    const w = stepWhen(r.t, event, now);
    // Done and handled steps keep their normal group.
    const key = !short || !r.t || stepIsDone(event, r.t) || timelineStepResolved(event, r.t) ? w.key
      : r.t.provenance && r.t.provenance.tooLate ? 'too-late'
        : w.dueIn != null && w.dueIn < 0 ? 'still' : w.key;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push({ ...r, due: w.due, dueIn: w.dueIn });
  }
  const phases = [];
  for (const [key, list] of buckets) {
    list.sort((a, b) => (a.dueIn == null ? 0 : a.dueIn) - (b.dueIn == null ? 0 : b.dueIn) || a.i - b.i);
    let label; let start;
    if (key === 'still') { label = 'Still possible · do now'; start = iso(getToday(now)); }
    else if (key === 'too-late') { label = 'Too late · do this instead'; start = iso(getToday(now)); }
    else if (key === 'nodate') { label = 'No date set'; start = ''; }
    else if (key === 'after') { label = isSolemnEvent(event) ? 'Afterward' : 'After the party'; start = iso(addDays(E, 1)); }
    else if (key.startsWith('d-')) { start = key.slice(2); label = `On the day · ${new Date(`${start}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}`; }
    else if (key === 'day') { label = `On the day · ${E.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}`; start = iso(E); }
    else if (key === 'week') { label = `The last week · ${range(addDays(E, -6), addDays(E, -1))}`; start = iso(addDays(E, -6)); }
    else {
      const [, y, m] = key.split('-').map(Number);
      const first = new Date(y, m - 1, 1);
      const sameMonth = E && y === E.getFullYear() && m - 1 === E.getMonth();
      const yearNote = E && y !== E.getFullYear() ? ` ${y}` : '';
      label = sameMonth
        ? `Early ${MONTHS[m - 1]} · ${range(first, addDays(E, -7))}`
        : `By the end of ${MONTHS[m - 1]}${yearNote}`;
      start = iso(first);
    }
    phases.push({ key, label, start, rows: list });
  }
  const rank = (p) => (p.key === 'still' ? 0 : p.key === 'too-late' ? 1 : 2);
  phases.sort((a, b) => rank(a) - rank(b) || (a.start === '' ? 1 : 0) - (b.start === '' ? 1 : 0) || a.start.localeCompare(b.start));
  return phases;
}

/** The one step to light: the first open step, in phase order, that the plan
 *  has not already handled. null when there is none. */
export function upNextStep(phases, isHandled = () => false) {
  for (const p of phases || []) for (const r of p.rows) if (!isHandled(r.t)) return { phase: p.key, ...r };
  return null;
}

/** The dinner's steps stay ONE group (owner, 11/24/2026: "one group under the
 *  dinner"): the whole group sits in the phase of its earliest OPEN step, and a
 *  phase left empty drops out. One source for the old sheet and the part page
 *  (owner, 12/1/2026), so their phase counts always match. */
export function keepDinnerTogether(phases, dinnerIds) {
  const ids = dinnerIds instanceof Set ? dinnerIds : new Set(dinnerIds || []);
  if (!ids.size) return phases;
  const isDinner = (r) => r && r.t && ids.has(r.t.id);
  const home = phases.find((p) => p.rows.some((r) => isDinner(r) && !r.t.done)) || phases.find((p) => p.rows.some(isDinner));
  if (!home) return phases;
  const out = phases.map((p) => ({ ...p, rows: [...p.rows] }));
  const at = phases.indexOf(home);
  const moved = [];
  out.forEach((p, k) => { if (k !== at) { moved.push(...p.rows.filter(isDinner)); p.rows = p.rows.filter((r) => !isDinner(r)); } });
  out[at].rows = [...out[at].rows, ...moved];
  return out.filter((p) => p.rows.length);
}
