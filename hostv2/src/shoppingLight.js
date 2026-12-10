// shoppingLight — the status light on a shopping row (canvas SH1, depth look).
// Bought is done (green). A line you still need to buy is needs-you (amber) once the event is close
// (SOON_DAYS or fewer days out) or past; a day-of line waits until the day itself. Skipped lines, lines
// someone else is bringing, and lines with no known event date are unlit: no invented urgency. PURE.
export const SOON_DAYS = 3;

/**
 * @param {object} it    the plan line
 * @param {boolean} got  the line is marked bought
 * @param {number|null} days  whole days until the event (negative once past), or null when unknown
 * @returns {'done'|'needs'|'idle'}
 */
export function shoppingLight(it, got, days) {
  if (!it || it.skipped) return 'idle';
  if (got) return 'done';
  if (it.broughtByCommunity) return 'idle';
  if (typeof days !== 'number' || !Number.isFinite(days)) return 'idle';
  const dayOf = it.buyAt === 'day-of' || it.buyAt === 'T0';
  return days <= (dayOf ? 0 : SOON_DAYS) ? 'needs' : 'idle';
}
