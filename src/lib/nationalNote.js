// ─── SAY WHEN A PRICE IS A NATIONAL ONE (4.14; words owner-approved 1/1/2027) ──
// Shown only when nothing in the figure used prices for her area. One sentence,
// one test of "her area", read by every screen that prints an estimate.
export const NATIONAL_NOTE = 'A national estimate, not adjusted for your area.';
export const NATIONAL_SHORT = 'National estimate';
export const NATIONAL_AREA_ROW = 'National prices · Pick your area';

/** True when any factor behind a figure moved it off the national price. */
export const usesAreaPrices = ({ priceFactor, itemFactors, metroFactor } = {}) =>
  [priceFactor, metroFactor, ...Object.values(itemFactors || {})].some((f) => Number(f) > 0 && Number(f) !== 1);
