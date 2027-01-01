// ─── SAY WHEN A PRICE IS A NATIONAL ONE (4.14; words owner-approved 1/1/2027) ──
// Shown only when nothing in the figure used prices for her area. One sentence,
// one test of "her area", read by every screen that prints an estimate.
import { METRO_MARKETS } from './vendorEstimator';

export const NATIONAL_NOTE = 'A national estimate, not adjusted for your area.';
export const NATIONAL_SHORT = 'National estimate';
export const NATIONAL_AREA_ROW = 'National prices · Pick your area';

// Whether the market she picked names an area. "Other / International" names none: its prices are the national ones.
const NO_AREA = METRO_MARKETS.find((m) => m.id === 'other').label;

/** True when a figure was priced for her area. A chosen market or food region counts even where it prices at exactly 1.00. */
export const usesAreaPrices = ({ priceFactor, itemFactors, foodRegional, metroFactor, metroLabel } = {}) =>
  !!foodRegional || (!!metroLabel && metroLabel !== NO_AREA)
  || [priceFactor, metroFactor, ...Object.values(itemFactors || {})].some((f) => Number(f) > 0 && Number(f) !== 1);
