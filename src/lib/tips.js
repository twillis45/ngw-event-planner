// ─── ONE TIP RULE (W24; words owner-approved 1/1/2027) ─────────────────────
// A tip is named beside the total and is in it only once she types an amount.
// No percentage for people she hires (no source found): the line says to ask.
// A restaurant's percentages carry their publisher. The vendor record holds
// `tip` (her amount), `tipNone`, or `tipOnBill`.
import { vendorKind } from './vendorKinds';
import { vendorIsCommitted } from './vendorMoney';
import { vendorDisplayName } from './vendorDisplayName';
import { serviceStyle } from './serviceStyle';
import { formatMoney } from './currency';

// The hires the plans already name: caterer, bartender, driver (a hired ride, never a rideshare plan).
const HIRE_KINDS = ['caterer', 'bar', 'hired'];

export const TIP_NOT_IN = 'Not in your total';
export const TIP_CHECK_BILL = 'Check the bill first. A service charge may already be on it.';
export const TIP_ON_BILL = 'It’s already on the bill';
export const TIP_ADD = 'Add the tip';
export const TIP_NONE = 'No tip';
export const TIP_QUESTION = 'Is the tip included, or extra?';
export const TIP_MESSAGE_QUESTION = 'Is the tip included in your price, or extra?';
export const TIP_PLAN = 'Add what you plan to give';

/** 'hire', 'restaurant' or null. A friend helping out is never tipped by this rule. */
export function tipKind(v) {
  if (!v || v.isInformal) return null;
  const { key } = vendorKind(v);
  return key === 'restaurant' ? 'restaurant' : HIRE_KINDS.includes(key) ? 'hire' : null;
}

export const tipAmount = (v) => (v && Number(v.tip) > 0 ? Math.round(Number(v.tip) * 100) / 100 : 0);
export const tipState = (v) => (tipAmount(v) ? 'set' : v && v.tipOnBill ? 'onBill' : v && v.tipNone ? 'none' : 'open');

/** The booked hires and meals a tip may be given to. */
export const tippable = (event) => ((event && Array.isArray(event.vendors)) ? event.vendors : []).filter((v) => tipKind(v) && vendorIsCommitted(v));
export const openTips = (event) => tippable(event).filter((v) => tipState(v) === 'open');
export const tipsTotal = (event) => Math.round(tippable(event).reduce((s, v) => s + tipAmount(v), 0) * 100) / 100;

export const tipName = (v) => vendorDisplayName(v);
export const tipAskLine = (v) => `Ask ${tipName(v)} if a tip is expected or already included.`;
export const tipHowMuch = (v) => `How much will you tip ${tipName(v)}?`;
export const tipAddedLine = (n) => `${formatMoney(n)} tip added to your total.`;
export const tipNoneLine = (v) => `No tip for ${tipName(v)}.`;

/** The line under a meal's tip: what is common, by how it is served. */
export function restaurantTipLine(event, v) {
  const style = serviceStyle(event);
  if (style === 'seated') return '15% to 20% before tax is common (Emily Post).';
  if (style === 'buffet') return '10% before tax is common (Emily Post).';
  return `Ask ${tipName(v)} if a tip is already included.`;
}

/** What a tip row says once she has answered, and before. */
export function tipRowWords(v) {
  const s = tipState(v);
  if (s === 'set') return `${formatMoney(tipAmount(v))}, in your total`;
  if (s === 'onBill') return 'Already on the bill';
  if (s === 'none') return TIP_NONE;
  return TIP_NOT_IN;
}
/** The same, after the event. */
export const tipAfterWords = (v) => { const s = tipState(v); return s === 'set' ? formatMoney(tipAmount(v)) : s === 'onBill' ? 'Already on the bill' : s === 'none' ? TIP_NONE : 'Not added'; };
export const tipAfterLabel = (v, many) => (many ? `Tip for ${tipName(v)}` : 'Tip');

/** "Not in this total": one line for the tips still open, or null. */
export function openTipsLine(event) {
  const open = openTips(event);
  if (!open.length) return null;
  return open.length === 1 ? `Tip for ${tipName(open[0])}` : `Tips for ${open.length} vendors`;
}
