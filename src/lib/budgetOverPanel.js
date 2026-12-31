// ─── THE OVER-BUDGET PANEL (owner-approved renders, 12/4/2026) ──────────────
//
// Live bug: the hero said "Bring the plan inside your budget." with only a
// "Change the number" button, and Where you stand read "$0 spoken for · $77
// spent (est.) · $24 over, expected" — it never printed the expected total the
// overrun is measured against, so $77 of $200 read as under budget.
//
// This is the panel's one reader. It shows only when expectedHeadroom < 0 (the
// app's one over/under reader), and every figure comes from hostSpending:
//   · the sentence: what the plan is expected to cost, and the budget;
//   · the head ("$24 over, expected") and the two figures beside it;
//   · one bar on one scale: bought so far, still expected, the budget line;
//   · the expected total by part — hostSpending's categories with expected > 0,
//     in host words, biggest first. Never a part the engine did not price.
//   · whether trimming the shopping list is the main action (only when a list
//     part carries expected cost).
// est. marks follow the app's one vocabulary (UX_08): "(est.)" when the whole
// figure is an estimate, "($N est.)" when part of it is.
import { unpricedText } from './shoppingSpent';
import { expectedHeadroom } from './budgetCopy';
import { ESTIMATE_PART_NAMES } from './vendorMoney';
import { stillEstimated } from './hostSpending';
import { moneyFigures, moneyText, MONEY_LABELS, bookingsOutText } from './moneyFigures';
import { formatCurrency, formatMoney, roundCurrency } from './currency';
import { sliceExtents } from './sliceFloor';

const fmt = (n) => formatCurrency(Math.abs(Number(n) || 0));
const num = (n) => Number(n) || 0;

// The shopping list's parts as hostSpending names them (its LIST_ROWS less
// Rentals, which the Space sheet sizes, not the list).
const LIST_PARTS = ['Catering', 'Bar / Beverage', 'Supplies'];

/** The host's word for a hostSpending category. */
export function moneyPartLabel(c) {
  const label = String((c && c.label) || '');
  if (c && c.source === 'estimate') {
    return ESTIMATE_PART_NAMES[label] || label;
  }
  return label;
}

/** Whether a category's expected cost is the shopping list's. */
export function moneyPartOnList(c) {
  return !!c && c.source === 'estimate' && LIST_PARTS.includes(c.label);
}

/** Which surface a category opens (the Your money rows' own routing keys). */
export function moneyPartKind(c) {
  if (!c) return null;
  if (c.source === 'vendor') return 'vendors';
  if (c.source === 'budget') return 'budget';
  switch (c.label) {
    case 'Supplies': return 'supplies';
    case 'Rentals': return 'space';
    case 'Crab order': return 'crabs';
    case 'Lodging': return 'lodging';
    case 'Bar / Beverage': return 'drinks';
    default: return 'food';
  }
}

// " (est.)" / " ($150 est.)" / "" — the mark for a figure, put after its phrase.
const estMark = (total, estimated) => {
  const t = num(total); const e = num(estimated);
  if (!(e > 0)) return '';
  return e >= t ? ' (est.)' : ` (${fmt(e)} est.)`;
};

// "$52 paid, $900 booked but not paid, $301 still estimated, $3,400 not booked yet": the plan's total by what each part is
// (owner 12/26/2026; words 12/29/2026), read and printed as the money line's own parts (lib/moneyFigures moneyText),
// so they add to the total beside them. A zero part is left out.
const planParts = (mf) => {
  if (!mf.spent && !mf.booked && !mf.notBooked) return `, all of it ${MONEY_LABELS.estimatedAll}`;
  return ': ' + ['spent', 'booked', 'estimated', 'notBooked']
    .filter((k) => mf[k] > 0).map((k) => `${moneyText(mf, k)} ${MONEY_LABELS[k]}`).join(', ');
};

/**
 * → null when the plan is not expected over a set budget; otherwise
 * { over, expected, budget, spent, sentence, head, figures, legend,
 *   bar: { boughtPct, stillPct, budgetPct }, parts: [{ key, label, amount,
 *   onList, kind, vendorIds, budgetRowIds }], trimMain }.
 * `planned` is the host's budget (money.planned); `spend` is hostSpending's result.
 */
export function budgetOverPanel({ planned, spend } = {}) {
  if (!spend) return null;
  const budget = num(planned);
  const expected = roundCurrency(num(spend.expected));
  const left = expectedHeadroom({ planned: budget, expected });
  if (left == null || !(left < 0)) return null;
  const spent = Math.max(0, roundCurrency(num(spend.spent)));
  const scale = Math.max(expected, budget, spent) || 1;
  const pct = (n) => Math.max(0, Math.min(100, (n / scale) * 100));
  const mf = moneyFigures({ ...spend, planned: budget });
  const total = moneyText(mf, 'expected');
  const out = mf.notPriced ? ` ${bookingsOutText(mf.notPriced)}` : '';
  const parts = (Array.isArray(spend.categories) ? spend.categories : [])
    .filter((c) => c && num(c.expected) > 0)
    .map((c) => ({
      key: String(c.label), label: moneyPartLabel(c), amount: roundCurrency(num(c.expected)),
      onList: moneyPartOnList(c), kind: moneyPartKind(c),
      // Some of the part's figure is still the app's estimate (hostSpending's own reading; a part paid in full is not).
      estimated: stillEstimated(c) > 0,
      // The row's words (approved 12/29/2026): how much is still ours to guess, when she has paid part of it.
      tag: ((e) => (!(e > 0) ? '' : e < roundCurrency(num(c.expected)) ? `${formatMoney(e, { estimate: true })} ${MONEY_LABELS.estimated}` : MONEY_LABELS.estimatedAll))(roundCurrency(stillEstimated(c))),
      vendorIds: Array.isArray(c.vendorIds) ? c.vendorIds : [],
      budgetRowIds: Array.isArray(c.budgetRowIds) ? c.budgetRowIds : [],
    }))
    .sort((a, b) => b.amount - a.amount);
  return {
    over: -left, expected, budget, spent,
    sentence: `The plan is expected to cost ${total}${estMark(expected, spend.expectedEstimated)}. Your budget is ${fmt(budget)}.${out}`,
    // Plain words (owner 12/11: "unclear — $ not shown"; the paid / booked words approved 12/26/2026).
    plain: `Your plan adds up to ${total}${planParts(mf)}.${num(spend.unpricedItems) > 0 ? ` ${unpricedText(spend.unpricedItems)}.` : ''} Your budget is ${fmt(budget)}.${out}`,
    head: `${moneyText(mf, 'headroom')} over, expected`,
    figures: `Expected ${total} / Budget ${fmt(budget)}`,
    legend: `${fmt(spent)} ${MONEY_LABELS.spent} so far`,
    // The tick is the budget, said as hers (budget audit class G, 12/5/2026):
    // "budget line" also named a row she entered on Your money.
    tick: 'your budget',
    bar: { ...(([bought, still]) => ({ boughtPct: bought, stillPct: still }))(sliceExtents([spent, Math.max(0, expected - spent)], scale, 100)), budgetPct: pct(budget) },   // the small slice rule (lib/sliceFloor): a part under 2% of the bar is drawn at 2%, taken from the other
    parts,
    trimMain: parts.some((p) => p.onList),
  };
}

/**
 * The open steps, named: "Shopping and Budget need you". Replaces "dated work
 * needs you now", which named no step (owner, 12/4/2026; UX_06: say what).
 */
export function openStepsNeedYou(labels) {
  const l = (Array.isArray(labels) ? labels : []).map((s) => String(s || '').trim()).filter(Boolean);
  if (!l.length) return null;
  if (l.length === 1) return `${l[0]} needs you`;
  return `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]} need you`;
}
