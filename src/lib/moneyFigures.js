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
 * committed, spent }. Actuals are rounded once, to the cent; a total with an
 * estimate in it is rounded once, to whole dollars (`estimate` says which):
 *   planned     — the budget (0 without one)
 *   expected    — everything the plan is expected to cost
 *   committed   — spent plus booked
 *   spent       — actually paid or bought
 *   booked      — a price agreed and not all paid (committed − spent)
 *   estimated   — nothing bought or booked yet (expected − committed)
 *   leftToSpend — expected − spent (what she still has to pay out), ≥ 0
 *   headroom    — budget − expected (null without a budget); < 0 is over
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
  return {
    planned: dol(planned), expected: dol(expected), committed: dol(committed), spent: dol(spent),
    booked: dol(committed - spent),
    estimated: dol(expected - committed),
    leftToSpend: dol(expected - spent),
    headroom: planned > 0 ? dol(planned - expected) : null,
    estimate: { expected: est, estimated: true, leftToSpend: est, headroom: est },
  };
}

/** One figure of moneyFigures, printed by its kind (lib/currency formatMoney). */
export function moneyText(mf, key) {
  return formatMoney(Math.abs((mf && mf[key]) || 0), { estimate: !!(mf && mf.estimate && mf.estimate[key]) });
}

/**
 * The words for each figure. Nothing is called "left to spend" (cohesion audit
 * #5, 11/24/2026, owner-approved) and nothing is "spoken for" (budget audit,
 * 12/5/2026): spent and booked are the only words for what is committed.
 */
export const MONEY_LABELS = Object.freeze({
  leftToSpend: 'Still to pay',
  headroomUnder: 'Room left in your budget',
  headroomOver: 'Expected over by',
  spent: 'spent',
  booked: 'booked',
  estimated: 'still estimated',
  left: 'left',
});
export function headroomLabel(figures) {
  return figures && figures.headroom != null && figures.headroom < 0 ? MONEY_LABELS.headroomOver : MONEY_LABELS.headroomUnder;
}

/** "Booked …, Estimated …" — the note under every money bar. */
export const MONEY_BAR_NOTE = 'Booked means you agreed a price and haven’t paid all of it. Estimated means nothing is bought or booked yet, so it can still change.';

/**
 * The one money bar (class A). null without a budget. Under budget the scale is
 * the budget, the parts are spent / booked / still estimated, and the rest is
 * left; over it, the scale is the expected cost and the budget is a line inside
 * it. `opts.estimated` marks the expected figure "(est.)" in the over key.
 * → { over, scale, left, linePct, segments: [{ key, amount, pct }], key, cap, parts }
 */
export function moneyBar(mf, opts = {}) {
  if (!mf || !(mf.planned > 0)) return null;
  const over = mf.headroom < 0;
  const scale = Math.max(mf.planned, mf.expected) || 1;
  const pct = (x) => (x / scale) * 100;
  // THE SMALL SLICE RULE (lib/sliceFloor): a part under 2% of the bar is drawn at 2%, taken from the bigger parts; the amount stays the real one.
  const keys = ['spent', 'booked', 'estimated'];
  const drawn = sliceExtents(keys.map((k) => mf[k]), scale, 100);
  const segments = keys.map((k, i) => ({ key: k, amount: mf[k], pct: drawn[i] }));
  const parts = over
    ? [{ key: 'expected', text: `${moneyText(mf, 'expected')} expected${opts.estimated ? ' (est.)' : ''}` }, { key: 'spent', text: `${moneyText(mf, 'spent')} spent` }]
    : segments.filter((s) => s.amount > 0 || s.key === 'spent').map((s) => ({ key: s.key, text: `${moneyText(mf, s.key)} ${MONEY_LABELS[s.key]}` }));
  const cap = over ? `your budget ${moneyText(mf, 'planned')} is the line` : `${moneyText(mf, 'headroom')} ${MONEY_LABELS.left}`;
  return { over, scale, left: mf.headroom, linePct: pct(mf.planned), segments, parts, cap, key: [...parts.map((p) => p.text), cap].join(' · ') };
}

/** "$510 expected: $141.50 spent, $150 booked and $219 still estimated. $369 still to pay." (class D) */
export function moneyPartsLine(mf) {
  if (!mf || !(mf.expected > 0)) return '';
  const bits = ['spent', 'booked', 'estimated'].filter((k) => mf[k] > 0).map((k) => `${moneyText(mf, k)} ${MONEY_LABELS[k]}`);
  const list = bits.length > 1 ? bits.slice(0, -1).join(', ') + ' and ' + bits[bits.length - 1] : bits[0];
  const toPay = mf.leftToSpend > 0 ? ` ${moneyText(mf, 'leftToSpend')} ${MONEY_LABELS.leftToSpend.toLowerCase()}.` : '';
  return `${moneyText(mf, 'expected')} expected: ${list}.${toPay}`;
}

/**
 * The mark after a plan total that is still partly ours (budget audit class F;
 * "planned" is our estimate, owner ruling 12/16/2026): " (planned)" when all of
 * it is, ", $50 of it planned" when part is, '' when none is. Whole dollars.
 */
export function estNote(total, estimated) {
  const t = cents(total); const e = Math.min(t, cents(estimated));
  if (!(e > 0)) return '';
  return e >= t ? ' (planned)' : `, ${formatMoney(dol(e), { estimate: true })} of it planned`;
}
