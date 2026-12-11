// ONE RANGE, ONE RULE (owner's phone 12/11/2026 6:09, Food: "$205–$205"). A money range whose two
// ends round to the same figure is one figure. Every screen that joins a low and a high with a
// dash reads this, so none of them can print the same number twice.
export function moneyRange(lo, hi, fmt) {
  const f = typeof fmt === 'function' ? fmt : (n) => '$' + Math.round(Number(n) || 0).toLocaleString('en-US');
  const a = Math.round(Number(lo) || 0), b = Math.round(Number(hi) || 0);
  if (a === b || !b) return f(a || b);
  if (!a) return f(b);
  return f(Math.min(a, b)) + '–' + f(Math.max(a, b));
}
