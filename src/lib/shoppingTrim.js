// ─── TRIM MODE ON THE SHOPPING LIST (shopping package slice 6, owner-approved
// 12/4/2026) ─────────────────────────────────────────────────────────────────
//
// The budget panel's lit "Trim the shopping list" opens the list in trim mode:
// a pinned line says the gap, the lines sort biggest first, and each skip says
// what it took off. PURE.
//
// THE GAP READS THE PANEL'S OWN FIGURES. `money` is the shell's
// { planned, expected } from lib/hostSpending, and the gap is
// budgetCopy.expectedHeadroom, so the trim line and the panel cannot disagree.
//
// THE ORDER READS THE LIST'S OWN PRICE RULE (lib/shoppingPriceRule lineFigure):
// a computable store total where there is one, else the estimate. Essential
// lines stay in the list but never lead it: trimming starts where a cut costs
// the party least.
import { expectedHeadroom } from './budgetCopy';
import { lineFigure, countsOnList } from './shoppingPriceRule';
import { formatCurrency } from './currency';
import { notPricedText } from './moneyFigures';

const fmt = formatCurrency;

/** The pinned line: over (amber) or inside (green), or null with no budget. */
export function trimGap(money) {
  const room = expectedHeadroom(money);
  const out = (money && money.leftOut && money.leftOut.length) || 0;
  // Inside budget with bookings out: the room is not known, but her list is inside, and the bar holds her way back.
  if (room == null && !(out && Number(money.planned) > 0)) return null;
  const expected = Number((money && money.expected) || 0);
  const budget = Number((money && money.planned) || 0);
  if (room == null) return { state: 'inside', over: 0, expected, budget, head: 'Your list is inside your budget', sub: notPricedText(out) };
  if (room < 0) {
    const over = Math.round(-room * 100) / 100;
    return { state: 'over', over, expected, budget,
      head: `${fmt(over)} over, expected`,
      sub: `Expected ${fmt(expected)} · budget ${fmt(budget)}. Skip or downsize lines to bring it in.` };
  }
  return { state: 'inside', over: 0, expected, budget,
    head: 'Inside your budget',
    sub: `Expected ${fmt(expected)} · budget ${fmt(budget)}` };
}

/** The lines hers to cut, biggest first by the figure that counts; Essential after the rest. */
export function trimOrder(list, storeTotals) {
  const rows = (Array.isArray(list) ? list : []).filter(countsOnList)
    .map((it, i) => ({ it, i, f: lineFigure(it, storeTotals).count, ess: !!it.essential }));
  rows.sort((a, b) => (a.ess - b.ess) || (b.f - a.f) || (a.i - b.i));
  return rows.map((r) => r.it);
}

/** The skip toast: "<item> skipped · $X off". */
export function trimSkipNote(it, storeTotals) {
  const name = (it && (it.short || it.item)) || 'It';
  return `${name} skipped · ${fmt(lineFigure(it, storeTotals).count)} off`;
}
