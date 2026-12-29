// ─── TWO COPIES OF ONE PLAN (owner's iPad, 12/3/2026) ─────────────────────────
// Pure: when are two copies the same plan (lib/api/events, a refused write),
// and which parts of it differ (lib/conflictSummary, before she chooses).

// THE ONE LIST of what two copies may differ in and still be the same plan.
// Nothing else is ignored; key order is not a difference, array order is.
//   checklistCount  the checklist's count, which each device saves on open (HostShellV2)
//   calendarFeed    the dated items, rebuilt on every save (planCalendar.withCalendarFeed)
//   calendarDay     the day-of times, the same way
//   _cloudUpdatedAt, _cohostOf  this device's bookkeeping, never saved as plan data
export const RECOMPUTED = ['checklistCount', 'calendarFeed', 'calendarDay', '_cloudUpdatedAt', '_cohostOf'];
export const canon = (v) => {
  if (Array.isArray(v)) return v.map(canon);
  if (v && typeof v === 'object') return Object.keys(v).sort().reduce((o, k) => { if (v[k] !== undefined) o[k] = canon(v[k]); return o; }, {});
  return v;
};
/** True when two copies of a plan hold the same plan (key order and the recomputed fields aside). */
export function samePlan(a, b) {
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const strip = (x) => { const o = { ...x }; for (const k of RECOMPUTED) delete o[k]; return o; };
  try { return JSON.stringify(canon(strip(a))) === JSON.stringify(canon(strip(b))); } catch { return false; }
}
