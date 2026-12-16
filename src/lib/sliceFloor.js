// ─── THE SMALL SLICE RULE (owner 12/15/2026: "graph can't be represented with the slices this small") ───
// A proportional graphic (the money well's bands, the money bar's segments, the guest ring's arcs) draws each slice as its
// share of one extent. A slice that is 0.2% of the whole is half a pixel: drawn, but not seen. The rule, one place:
// every slice with something in it is drawn at least `floor` of the extent (2%); what the small slices gain is taken from the
// larger ones in proportion to their size, so the slices still add up to the same total extent and the graphic never says
// more or less than it holds. The amounts are never computed here: a caller passes the amounts it read from its one reader
// and gets back extents to draw; the legend and the label keep printing the real figure.
// docs/audits/2026-12-15_SMALL_SLICES.md states the rule and its largest distortion.
export const SLICE_FLOOR = 0.02;

/**
 * values: the amounts, one per slice (zero, negative and non-numbers are not slices and get 0).
 * scale: what the whole extent stands for (the budget, the expected cost, the guest count); at least the sum of values.
 * extent: the length being drawn (100 for a percent, 360 for degrees).
 * Returns one extent per value, in order. The extents add up to sum(values) / scale * extent, exactly as before the floor.
 */
export function sliceExtents(values, scale, extent, floor = SLICE_FLOOR) {
  const v = (values || []).map((x) => (Number(x) > 0 ? Number(x) : 0));
  const sum = v.reduce((n, x) => n + x, 0);
  const whole = Math.max(Number(scale) || 0, sum);
  if (!(whole > 0) || !(extent > 0)) return v.map(() => 0);
  const real = v.map((x) => (x / whole) * extent);
  const total = (sum / whole) * extent;
  const f = floor * extent;
  const live = real.filter((x) => x > 0).length;
  if (!live || total <= f * live) return real;   // the whole is too small to hold a floor for each: draw it true
  const lifted = new Set();
  for (let again = true; again;) {
    again = false;
    const left = total - f * lifted.size;
    const others = real.reduce((n, x, i) => n + (x > 0 && !lifted.has(i) ? x : 0), 0);
    real.forEach((x, i) => { if (x > 0 && !lifted.has(i) && (x * left) / others < f) { lifted.add(i); again = true; } });
  }
  const left = total - f * lifted.size;
  const others = real.reduce((n, x, i) => n + (x > 0 && !lifted.has(i) ? x : 0), 0);
  return real.map((x, i) => (!(x > 0) ? 0 : lifted.has(i) ? f : others > 0 ? (x * left) / others : 0));
}

/** The most the rule moves any slice, in the extent's own unit: a lifted slice gains at most this, a larger one loses at most the same in total. */
export const maxDistortion = (extent, floor = SLICE_FLOOR) => floor * extent;
