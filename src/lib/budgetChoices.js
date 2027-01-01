// ─── ONE BUDGET QUESTION FOR BOTH SHELLS (owner, 11/26/2026: step 0 of bringing
// v4 into hostv2, "A with T2") ──────────────────────────────────────────────────
//
// hostv2 asked "Set your budget" from the estimator's band (Lean / Mid-range /
// All-out, the plan's own lines, the figure the ask lights); hostv4 asked the
// same question from cited shopping lines only. The same Thanksgiving for 14 got
// $200 / $300 / $400 in one and one choice of about $200 in the other. This is
// the one answer both read. It is hostv2's own composition, moved here unchanged:
//   · the band: estimateTotalRange, with the stay's comparable floor (through
//     the ladder's guard, budgetComparableTotal) when the host has a lodging basis;
//   · the tiers: low, the middle rounded to $100 ("Mid-range", never "Typical":
//     the host's 10/06/2026 ruling), high;
//   · the plan's own lines: hostSpending's expected, at the caller's regional
//     price factor (hostv2 resolves it; a shell without it passes none, neutral);
//   · the lit figure and the words: budgetProposalCta and budgetAskCopy;
//   · what it leaves out: notIncludedFor.
// `choices` is the list a choice screen shows: the tiers in amount order, each
// with its per-head, the lit one marked; when the lit figure is none of them
// (the plan costs more than the middle), it is a choice of its own, "Covers your
// plan", so the screen can offer exactly the figure its sentence names.
// PURE.
import { estimateTotalRange, notIncludedFor } from './budgetEstimator';
import { moneyDisclosure } from './budgetEstimator/moneyProvenance';
import { budgetAskCopy, budgetProposalCta } from './budgetCopy';
import { hostSpending } from './hostSpending';
import { timeOfDayFor } from './knownFacts';
import { spanNights } from './dates';
import { lodgingBasisFor, budgetComparableTotal } from './knowledge/lodgingBasisLadder';
import { perHeadRange, perHeadText } from './perHead';
import { formatCurrency } from './currency';
import { plannedHeads } from './planCosts';

/** The head count the budget is sized for: the count the plan is sized for, the one every per-head line divides by (lib/planCosts plannedHeads), never the roster's rows (owner, 12/6/2026). */
export const budgetGuests = (e) => (plannedHeads(e) || {}).heads || 0;

const LABELS = { low: 'Lean', mid: 'Mid‑range', high: 'All-out' };

/**
 * @param {object} event
 * @param {{priceFactor?: number, itemFactors?: object}} [prices] the regional factors hostv2 resolves
 * @returns {null | { guests, guestsLabel, est, mustMark, low, typical, high, expected, cta, ask, tiers, choices, notIncluded, stayFloor }}
 */
export function budgetChoices(event, prices) {
  const ev = event || {};
  const guests = budgetGuests(ev);
  // The words that name it, as the food sheet names it ("5–7", "7", "15").
  const guestsLabel = (plannedHeads(ev) || {}).label || '';
  let stayFloor = null;
  try { stayFloor = budgetComparableTotal(lodgingBasisFor(ev), spanNights(ev)); } catch (_e) { stayFloor = null; }
  let est = null;
  try {
    est = estimateTotalRange({ type: ev.type, guestCount: guests, date: ev.date, timeOfDay: timeOfDayFor(ev), isDestination: !!ev.isDestination, nights: spanNights(ev), lodgingFloor: stayFloor });
  } catch (_e) { est = null; }
  if (!est || !(est.highTotal > 0)) return null;
  let disclosure = null;
  try { disclosure = est.provenanceKeys ? moneyDisclosure(est.provenanceKeys) : null; } catch (_e) { disclosure = null; }
  const mustMark = !!(disclosure && disclosure.mustMark);
  const low = est.lowTotal;
  const high = est.highTotal;
  const typical = Math.round(((low + high) / 2) / 100) * 100;
  const p = prices || {};
  let expected = null; let notPriced = 0;
  try { const sp = hostSpending(ev, p.priceFactor == null ? 1 : p.priceFactor, p.itemFactors || {}); expected = sp.expected; notPriced = (sp.leftOut || []).length; } catch (_e) { expected = null; }
  const cta = budgetProposalCta(expected, typical, notPriced);
  const ask = budgetAskCopy({ expected, typical, guests, named: guestsLabel, type: ev.type, mustMark, notPriced });
  const per = (n) => (guests > 0 ? perHeadText(perHeadRange(n, n, guests), formatCurrency) : '');
  const seen = new Set();
  const tiers = [['low', low], ['mid', typical], ['high', high]]
    .filter(([, n]) => n > 0 && !seen.has(n) && seen.add(n))
    .map(([key, amount]) => ({ key, label: LABELS[key], amount, perHead: per(amount) }));
  const choices = tiers.some((t) => t.amount === cta.lit) ? tiers.slice() : [...tiers, { key: 'covers', label: notPriced ? 'Covers what’s priced so far' : 'Covers your plan', amount: cta.lit, perHead: per(cta.lit) }];
  choices.sort((a, b) => a.amount - b.amount);
  choices.forEach((c) => { c.lit = c.amount === cta.lit; });
  // HOW EACH SITS AGAINST THE PLAN (budget audit class K, owner-approved
  // 12/5/2026): Mid-range $200 sat under the plan's $268 with nothing said, and
  // "Covers your plan" rode on All-out. A tier under the plan's own cost says
  // so; the lit one that covers it says that, with the figure. The added
  // "covers" choice is named that already.
  const exp = Math.round(Number(expected) || 0);
  if (exp > 0) choices.forEach((c) => {
    // `under` picks the note's color: a shortfall wears the warning token, not green (owner 12/26/2026).
    if (c.amount < exp) { c.under = true; c.note = notPriced ? `Less than the ${formatCurrency(exp)} priced so far` : `Less than your plan’s ${formatCurrency(exp)}`; }
    else if (c.lit && c.key !== 'covers') c.note = notPriced ? `Covers the ${formatCurrency(exp)} priced so far` : `Covers your plan’s ${formatCurrency(exp)}`;
  });
  let notIncluded = [];
  try { notIncluded = notIncludedFor(ev.type, { isDestination: !!ev.isDestination }) || []; } catch (_e) { notIncluded = []; }
  return { guests, guestsLabel, est, mustMark, low, typical, high, expected, cta, ask, tiers, choices, notIncluded, stayFloor };
}

/**
 * The budget the app suggests before she sets one: the figure the budget
 * question lights (cta.lit), wherever it is shown (budget audit class C,
 * 12/5/2026: Where you stand said $200, the band's middle, while the question
 * lit $300, the plan's cost rounded up). null when there is no band.
 */
export function suggestedBudget(event, prices) {
  const bc = budgetChoices(event, prices);
  return bc && bc.cta && bc.cta.lit > 0 ? bc.cta.lit : null;
}
