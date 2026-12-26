// A run-of-show moment is done when the day's ledger (event.rosDone) or the row's own flag says so. The one reading of it,
// for both shells and the engines that name what is next. Its own file: dayAlerts cannot import dayOfEdits (which imports it).
export const doneOf = (r, done) => !!(r && ((r.id && done && done[r.id]) || r.done));
