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
// ONE money model: the four base figures are rounded once, to whole dollars,
// here, and every part is derived from the rounded figures, so
//   spent + booked + still estimated = expected,   budget − expected = left.
// The engine (hostSpending) keeps its cents; receipts print theirs.
import { formatCurrency } from './currency';

const num = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
const whole = (x) => Math.round(num(x));
const usd = (n) => formatCurrency(Math.abs(n));

/**
 * moneyFigures(money) — money is lib/hostSpending's { planned, expected,
 * committed, spent }. Every figure is whole dollars:
 *   planned     — the budget (0 without one)
 *   expected    — everything the plan is expected to cost
 *   committed   — spent plus booked
 *   spent       — actually paid or bought
 *   booked      — a price agreed and not all paid (committed − spent)
 *   estimated   — nothing bought or booked yet (expected − committed)
 *   leftToSpend — expected − spent (what she still has to pay out), ≥ 0
 *   headroom    — budget − expected (null without a budget); < 0 is over
 */
export function moneyFigures(money) {
  const m = money || {};
  const planned = Math.max(0, whole(m.planned));
  const spent = Math.max(0, whole(m.spent));
  const expected = Math.max(spent, whole(m.expected));
  const committed = Math.min(expected, Math.max(spent, whole(m.committed)));
  return {
    planned, expected, committed, spent,
    booked: committed - spent,
    estimated: expected - committed,
    leftToSpend: expected - spent,
    headroom: planned > 0 ? planned - expected : null,
  };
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
  const segments = ['spent', 'booked', 'estimated'].map((k) => ({ key: k, amount: mf[k], pct: pct(mf[k]) }));
  const parts = over
    ? [{ key: 'expected', text: `${usd(mf.expected)} expected${opts.estimated ? ' (est.)' : ''}` }, { key: 'spent', text: `${usd(mf.spent)} spent` }]
    : segments.filter((s) => s.amount > 0 || s.key === 'spent').map((s) => ({ key: s.key, text: `${usd(s.amount)} ${MONEY_LABELS[s.key]}` }));
  const cap = over ? `your budget ${usd(mf.planned)} is the line` : `${usd(mf.headroom)} ${MONEY_LABELS.left}`;
  return { over, scale, left: mf.headroom, linePct: pct(mf.planned), segments, parts, cap, key: [...parts.map((p) => p.text), cap].join(' · ') };
}

/** "$510 expected: $142 spent, $150 booked and $218 still estimated. $368 still to pay." (class D) */
export function moneyPartsLine(mf) {
  if (!mf || !(mf.expected > 0)) return '';
  const bits = ['spent', 'booked', 'estimated'].filter((k) => mf[k] > 0).map((k) => `${usd(mf[k])} ${MONEY_LABELS[k]}`);
  const list = bits.length > 1 ? bits.slice(0, -1).join(', ') + ' and ' + bits[bits.length - 1] : bits[0];
  const toPay = mf.leftToSpend > 0 ? ` ${usd(mf.leftToSpend)} ${MONEY_LABELS.leftToSpend.toLowerCase()}.` : '';
  return `${usd(mf.expected)} expected: ${list}.${toPay}`;
}

/**
 * The one estimate mark, after the figure it marks (budget audit class F):
 * " (est.)" when all of it is an estimate, ", $50 of it est." when part is,
 * '' when none is. Whole dollars, as the figure is.
 */
export function estNote(total, estimated) {
  const t = whole(total); const e = Math.min(t, whole(estimated));
  if (!(e > 0)) return '';
  return e >= t ? ' (est.)' : `, ${usd(e)} of it est.`;
}
