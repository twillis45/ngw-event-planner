// ─── THE MONEY NUMBERS AND WHAT EACH IS CALLED (six root causes, cause 3) ────
//
// Thanksgiving walkthrough P1-6 (11/23/2026): Your money's star read
// "Expected left to spend $77" on a $400 budget with $323 expected and $0
// spent. $77 is the ROOM in her budget (budget − expected); what she still has
// to spend is $323 (expected − spent). The bar's "$400 of $400 left" was a
// third figure (budget − spoken for). Each number now has one formula and one
// name, here; every money surface reads them.
//
// Budget audit (12/5/2026, owner-approved classes A, B, E): the bar still had a
// left of its own, budget − committed ("$308 of $600 not yet spent or booked"
// under "$90.50" room left), "spoken for" was a third total, and figures were
// rounded at each screen ($141.50 on one, $142 on the next). This is now the
// ONE money model, and every part is derived from it, so
//   spent + booked + still estimated = expected,   budget − expected = left.
// Cents (owner ruling, 12/5/2026): money paid, spent or agreed keeps its cents
// (the 11/05 ruling, moneyKeepsCents); an estimate is whole dollars. So a
// total with an estimate in it is an estimate, rounded once here to whole
// dollars, and left is measured on that figure. Each figure carries its kind
// (`estimate`), and moneyText prints it through lib/currency formatMoney, the
// one place the rule lives.
import { formatMoney } from './currency';
import { sliceExtents } from './sliceFloor';

const num = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
// Whole cents, so the parts add up exactly; figures come back in dollars.
const cents = (x) => Math.round((num(x) + Math.sign(num(x)) * Number.EPSILON) * 100);
const dol = (c) => c / 100;

/**
 * moneyFigures(money) — money is lib/hostSpending's { planned, expected,
 * committed, spent, booked, notBooked }. Actuals are rounded once, to the cent; a total with an
 * estimate in it is rounded once, to whole dollars (`estimate` says which):
 *   planned     — the budget (0 without one)
 *   expected    — everything the plan is expected to cost
 *   committed   — spent plus booked
 *   spent       — actually paid or bought
 *   booked      — a price agreed and not all paid (hostSpending's, else committed − spent)
 *   notBooked   — her own price, nothing agreed: a chosen stay, a crab order, a budget line
 *   estimated   — our guess: what is left of expected
 *   leftToSpend — expected − spent (what she still has to pay out), ≥ 0
 *   headroom    — budget − expected (null without a budget); < 0 is over
 *   beforeMeal  — true while that room does not yet hold the restaurant meal (money.mealToPrice)
 *   estimate    — { key: true } for each figure that is an estimate
 */
export function moneyFigures(money) {
  const m = money || {};
  const planned = Math.max(0, cents(m.planned));
  const spent = Math.max(0, cents(m.spent));
  let expected = Math.max(spent, cents(m.expected));
  const committed = Math.min(expected, Math.max(spent, cents(m.committed)));
  // Some of it still an estimate: the total is one, whole dollars, never below
  // what is already committed.
  if (expected > committed) expected = Math.max(committed, Math.round(expected / 100) * 100);
  const est = expected > committed;
  // A chosen stay is committed but not booked (hostSpending `notBooked`), so booked is never read off committed where the engine says.
  const booked = Math.min(expected - spent, Math.max(0, m.booked != null ? cents(m.booked) : committed - spent));
  let notBooked = Math.min(expected - spent - booked, Math.max(0, cents(m.notBooked)));
  let estimated = expected - spent - booked - notBooked;
  if (notBooked > 0 && estimated < 100) { notBooked += estimated; estimated = 0; }   // the whole-dollar rounding is not a guess of its own
  // With a booking unpriced, "under" is not known (owner ruling 12/29/2026): no room is stated. Over still is.
  const notPriced = Array.isArray(m.leftOut) ? m.leftOut.length : 0;
  const room = planned > 0 && !(notPriced && planned >= expected) ? dol(planned - expected) : null;
  // A restaurant meal with no price yet (words approved 1/2/2027): the room left is room before it. Over still says over.
  const beforeMeal = !!m.mealToPrice && room != null && room >= 0;
  return {
    ...(notPriced ? { notPriced, listOnly: !!m.listOnly } : {}),
    ...(beforeMeal ? { beforeMeal } : {}),
    planned: dol(planned), expected: dol(expected), committed: dol(committed), spent: dol(spent),
    booked: dol(booked),
    notBooked: dol(notBooked),
    estimated: dol(estimated),
    leftToSpend: dol(expected - spent),
    headroom: room,
    estimate: { expected: est, estimated: true, leftToSpend: est, headroom: est },
  };
}

/** One figure of moneyFigures, printed by its kind (lib/currency formatMoney). */
export function moneyText(mf, key) {
  if (key === 'headroom' && mf && mf.headroom == null && mf.notPriced) return bookingsText(mf.notPriced);
  return formatMoney(Math.abs((mf && mf[key]) || 0), { estimate: !!(mf && mf.estimate && mf.estimate[key]) });
}

/**
 * The words for each figure. Nothing is called "left to spend" (cohesion audit
 * #5, 11/24/2026, owner-approved) and nothing is "spoken for" (budget audit,
 * 12/5/2026): the parts of the plan's figure are paid, booked but not paid, not booked
 * yet and still estimated (words 12/29/2026).
 */
export const MONEY_LABELS = Object.freeze({
  leftToSpend: 'Still to pay',
  headroomUnder: 'Room left in your budget',
  headroomOver: 'Expected over by',
  spent: 'paid',
  booked: 'booked but not paid',
  notBooked: 'not booked yet',
  estimated: 'still estimated',
  estimatedAll: 'estimated',   // when none of it is paid
  left: 'left',
  leftBeforeMeal: 'left before the meal',
  notPriced: 'Not priced yet',
  listsOnly: 'Food, drinks, rentals and supplies',
  pricedSoFar: 'Priced so far',
});
const bookingsText = (n) => `${n} booking${n === 1 ? '' : 's'}`;
/** "13 bookings not priced yet" */
export const notPricedText = (n) => `${bookingsText(n)} not priced yet`;
const count = (n, one, many) => (n === 1 ? one : many);
/** "13 bookings have no price" */
export const noPriceText = (n) => `${bookingsText(n)} ${count(n, 'has', 'have')} no price`;
/** "13 bookings are not priced yet." */
export const bookingsOutText = (n) => `${bookingsText(n)} ${count(n, 'is', 'are')} not priced yet.`;
export const NOTHING_PRICED = 'Nothing is priced yet.';
// WHILE BOOKINGS ARE OUT, THE TOTAL IS NEVER BARE (owner ruling 12/29/2026; review 12/30/2026): no "expected", no "for
// the rest". Each sentence below says what the total holds.
const outLists = (mf) => !!(mf && mf.notPriced && mf.listOnly);
/** After the figure: "$X for food, drinks, rentals and supplies", "$X priced so far", else "$X expected". */
export const expectedPhrase = (mf) => (outLists(mf) ? `for ${MONEY_LABELS.listsOnly.toLowerCase()}` : mf && mf.notPriced ? MONEY_LABELS.pricedSoFar.toLowerCase() : 'expected');
/** The line under "Expected costs". */
export const costsSubline = (mf) => (outLists(mf) ? 'Our estimates for food, drinks, rentals and supplies. Bookings are listed below.'
  : mf && mf.notPriced ? 'What you’ve priced, plus our estimates. Bookings with no price are listed below.'
    : 'What’s booked, plus estimates for the rest.');
/** The money well's legend: what it has filled to. */
export const wellFillsText = (mf, expected) => (outLists(mf) ? `Filled so far: ${MONEY_LABELS.listsOnly.toLowerCase()}, ${expected}`
  : mf && mf.notPriced ? `Filled so far: ${expected} priced` : `The well fills to what it should cost: ${expected}`);
/** "of …" beside a band's share. */
export const shareOfText = (mf) => (outLists(mf) ? `of ${MONEY_LABELS.listsOnly.toLowerCase()}`
  : mf && mf.notPriced ? 'of what’s priced so far' : 'of what it should cost');
/** Under the headline: what "left" or "over" is measured on. */
export const overBasis = (mf) => (!(mf && mf.notPriced) ? 'Based on what everything should cost, not what you’ve paid yet.'
  : `Based on ${mf.listOnly ? MONEY_LABELS.listsOnly.toLowerCase() : 'what’s priced so far'}. ${bookingsOutText(mf.notPriced)}`);
/** A caterer or a rental company still to price: the food and rentals estimates stand in the total until then. */
export const listedRolesNote = (leftOut) => ((leftOut || []).some((r) => /cater|rental/i.test(r))
  ? 'Food and rentals above are our estimates until you add a caterer’s or rental company’s price.' : '');
/** The total's name: `plain` when nothing is missing, else what it does hold. */
export function expectedLabel(figures, plain) {
  if (!(figures && figures.notPriced)) return plain;
  return figures.listOnly ? MONEY_LABELS.listsOnly : MONEY_LABELS.pricedSoFar;
}
export function headroomLabel(figures) {
  if (figures && figures.headroom == null && figures.notPriced) return MONEY_LABELS.notPriced;
  return figures && figures.headroom != null && figures.headroom < 0 ? MONEY_LABELS.headroomOver : MONEY_LABELS.headroomUnder;
}

/** The words after the room-left figure: "left", or "left before the meal" while the meal has no price. Every surface reads these. */
export const leftWords = (mf) => (mf && mf.beforeMeal ? MONEY_LABELS.leftBeforeMeal : MONEY_LABELS.left);
/** "$795 left before the meal" */
export const beforeMealText = (mf) => `${moneyText(mf, 'headroom')} ${MONEY_LABELS.leftBeforeMeal}`;

/** "Booked …, Estimated …" — the note under every money bar. */
export const MONEY_BAR_NOTE = 'Booked means you agreed a price and haven’t paid all of it. Estimated means we don’t have a price you paid or agreed yet, so it can still change.';

/**
 * The one money bar (class A). null without a budget. Under budget the scale is
 * the budget, the parts are spent / booked / still estimated, and the rest is
 * left; over it, the scale is the expected cost and the budget is a line inside
 * it. `opts.estimated` marks the expected figure "(est.)" in the over key.
 * → { over, scale, left, linePct, segments: [{ key, amount, pct }], key, cap, parts }
 */
export function moneyBar(mf, opts = {}) {
  if (!mf || !(mf.planned > 0)) return null;
  const over = mf.headroom != null && mf.headroom < 0;
  const scale = Math.max(mf.planned, mf.expected) || 1;
  const pct = (x) => (x / scale) * 100;
  // THE SMALL SLICE RULE (lib/sliceFloor): a part under 2% of the bar is drawn at 2%, taken from the bigger parts; the amount stays the real one.
  const keys = ['spent', 'booked', ...(mf.notBooked > 0 ? ['notBooked'] : []), 'estimated'];
  const drawn = sliceExtents(keys.map((k) => mf[k]), scale, 100);
  const segments = keys.map((k, i) => ({ key: k, amount: mf[k], pct: drawn[i] }));
  const parts = over
    ? [{ key: 'expected', text: `${moneyText(mf, 'expected')} ${expectedPhrase(mf)}${opts.estimated ? ' (est.)' : ''}` }, { key: 'spent', text: `${moneyText(mf, 'spent')} ${MONEY_LABELS.spent}` }]
    : segments.filter((s) => s.amount > 0 || s.key === 'spent').map((s) => ({ key: s.key, text: `${moneyText(mf, s.key)} ${MONEY_LABELS[s.key]}` }));
  const cap = over ? `your budget ${moneyText(mf, 'planned')} is the line`
    : mf.headroom == null ? notPricedText(mf.notPriced) : `${moneyText(mf, 'headroom')} ${leftWords(mf)}`;
  return { over, scale, left: mf.headroom, linePct: pct(mf.planned), segments, parts, cap, key: [...parts.map((p) => p.text), cap].join(' · ') };
}

/** "$510 expected: $141.50 paid, $150 booked but not paid and $219 still estimated. $369 still to pay." (class D) */
export function moneyPartsLine(mf) {
  if (!mf || !(mf.expected > 0)) return '';
  const bits = ['spent', 'booked', 'notBooked', 'estimated'].filter((k) => mf[k] > 0).map((k) => `${moneyText(mf, k)} ${MONEY_LABELS[k]}`);
  const list = bits.length > 1 ? bits.slice(0, -1).join(', ') + ' and ' + bits[bits.length - 1] : bits[0];
  const toPay = mf.leftToSpend > 0 && !mf.notPriced ? ` ${moneyText(mf, 'leftToSpend')} ${MONEY_LABELS.leftToSpend.toLowerCase()}.` : '';
  return `${moneyText(mf, 'expected')} ${expectedPhrase(mf)}: ${list}.${toPay}`;
}

/**
 * The one estimate mark, after the figure it marks (budget audit class F):
 * " (est.)" when all of it is an estimate, ", $50 of it est." when part is,
 * '' when none is. The estimate is whole dollars (formatMoney).
 */
export function estNote(total, estimated) {
  const t = cents(total); const e = Math.min(t, cents(estimated));
  if (!(e > 0)) return '';
  return e >= t ? ' (est.)' : `, ${formatMoney(dol(e), { estimate: true })} of it est.`;
}
