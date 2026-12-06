/** Keep recorded dollars at cent precision, including derived balances. */
export function roundCurrency(value) {
  const n = Number(value) || 0;
  return Math.sign(n) * Math.round((Math.abs(n) + Number.EPSILON) * 100) / 100;
}

/**
 * THE MONEY FORMATTER (owner ruling on cents, 12/5/2026). Money already paid,
 * spent, or agreed keeps its cents ($50.25 shows as $50.25, the 11/05 ruling);
 * an estimate, and each end of a range, is whole dollars. The one place that
 * rule lives: callers say which kind a figure is, never how to round it.
 */
export function formatMoney(value, { estimate = false } = {}) {
  return formatCurrency(estimate ? Math.round(Number(value) || 0) : value);
}

/**
 * THE MONEY RANGE (owner, iPad, 12/6/2026: the Food page read "$385–$385").
 * A range is an estimate, so each end is whole dollars (the ruling above), and
 * a range whose ends print the same is one number. Every "low–high" money
 * figure goes through here; none is joined by hand.
 */
export function formatMoneyRange(low, high) {
  const lo = formatMoney(low, { estimate: true });
  const hi = formatMoney(high, { estimate: true });
  return lo === hi ? lo : lo + '–' + hi;
}

export function formatCurrency(value) {
  const n = roundCurrency(value);
  return n.toLocaleString('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}
