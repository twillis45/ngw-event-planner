// calendarLate — how late a calendar row is, said once (owner, 12/8/2026).
//
// Today's Late group, Week's and Month's Past due list, a day's list rows and a
// step's sheet all say "N days late" from THIS file: the real due date against
// today, nothing typed in. The order (most overdue first) and how many rows
// Today shows before "N more late" are here too, so no view has its own rule.
const DAY = (iso) => new Date(String(iso).slice(0, 10) + 'T00:00:00');

/** Whole days from a due date to today; 0 when it is not past (never negative, never guessed). */
export function daysLate(due, today) {
  if (!due || !today) return 0;
  const n = Math.round((DAY(today) - DAY(due)) / 864e5);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/** "4 days late", "1 day late". A row flagged late whose date is not past (0 days) keeps the plain word "Overdue". */
export const lateWords = (n) => (n >= 1 ? `${n} ${n === 1 ? 'day' : 'days'} late` : 'Overdue');

/** Most overdue first (oldest due date), the plan's own order within a day. Returns a new array. */
export function sortMostLate(items) {
  return (Array.isArray(items) ? items : []).map((it, i) => [it, i])
    .sort((a, b) => (a[0].date < b[0].date ? -1 : a[0].date > b[0].date ? 1 : a[1] - b[1]))
    .map(([it]) => it);
}

/** Today shows this many late rows, then a "N more late" row. */
export const LATE_SHOWN = 2;

/** The rows to draw for a late list (already sorted) and how many wait behind "N more late". */
export function lateView(sorted, open) {
  const list = Array.isArray(sorted) ? sorted : [];
  const fold = list.length > LATE_SHOWN;
  const hidden = fold && !open ? list.length - LATE_SHOWN : 0;
  return { shown: hidden ? list.slice(0, LATE_SHOWN) : list, hidden, fold };
}

export const moreLateWords = (n) => `${n} more late`;
