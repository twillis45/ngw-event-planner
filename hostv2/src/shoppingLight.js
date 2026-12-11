// shoppingLight — the status light on a shopping row (canvas SH1, depth look).
// Bought is done (green). A line you still need to buy is needs-you (amber) from its own buy-by day on (the
// playbook's buyAt lead: T-3d lights three days out, T-14d two weeks out, T0 on the day), or once the event is past;
// a line with no lead uses SOON_DAYS. Skipped lines, lines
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
  return days <= buyLead(it) ? 'needs' : 'idle';
}

/**
 * How many days before the event this line should be bought: the line's own `buyAt` lead from the playbook
 * ('T-3d', 'T-1d', 'T-14d', 'T0' / 'day-of' is 0). Owner 12/10/2026: go by each line's own buy-by, not one number;
 * SOON_DAYS only for a line that carries none.
 */
export function buyLead(it) {
  const b = String((it && it.buyAt) || '').trim();
  if (b === 'T0' || b === 'day-of') return 0;
  const m = b.match(/^T-(\d+)([dw])$/);
  if (m) return Number(m[1]) * (m[2] === 'w' ? 7 : 1);
  return SOON_DAYS;
}
