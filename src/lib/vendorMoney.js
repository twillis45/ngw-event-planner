// ─── vendorMoney — the ONE vendor money model ────────────────────────────────
//
// Extracted from App.js (2241-2243), where it was defined inside the component
// module and therefore unreachable from any lib. That is precisely why
// hostSpending() — the host-facing "budget single source" — contains ZERO vendor
// terms: the helpers it needed were locked in a file it cannot import. The
// PLANNER budget views used them; no HOST surface could.
//
// Two bugs are fixed by moving them here:
//
// 1. VOCABULARY DRIFT THAT LOSES MONEY. App.js's committed check was
//      STAGES.indexOf(v.status) >= 2, STAGES = [Considering, Quoted, Contracted,
//      Deposit Paid, Confirmed]
//    — which has no 'Booked' and no 'Paid', both of which workstreams.js
//    documents as live legacy synonyms and V2 explicitly writes. A vendor stored
//    as 'Booked' or 'Paid' returned indexOf === -1 → NOT committed → their cost
//    silently dropped out of Total Committed, Balance Due, and every payment
//    alert. Money vanished from the ledger because two files disagreed on a word.
//    This module reads the SAME canonical status sets as workstreams.js.
//
// 2. The host budget being blind to vendor money at all (see hostSpending).
//
// The math itself is unchanged from App.js and is deliberately conservative:
// an unpaid deposit means you still owe the FULL cost.

import { isVendorBooked } from './workstreams';
import { roundCurrency } from './currency';
import { normalizeCategory } from './vendorAccountability/playbooks.js';
import { roleNounFor } from './heroAsk';
import { formatCurrency } from './currency';

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

/** Parse dollars without stripping the sign or decimal point. Empty clears the field. */
export function parseVendorCost(value) {
  const typed = String(value ?? '').trim();
  if (!typed) return '';
  // HOW PEOPLE TYPE MONEY (run 2, R2-20): "$650" and "1,000" were refused while
  // "650" passed. One leading "$" and correctly grouped thousands commas are
  // read; anything else (a sign, "1,00", "12.345", words) is still refused.
  const noSign = typed.replace(/^\$\s*/, '');
  if (noSign.includes(',') && !/^\d{1,3}(?:,\d{3})+(?:\.\d{0,2})?$/.test(noSign)) {
    throw new Error('Enter a nonnegative amount with up to two decimal places.');
  }
  const raw = noSign.replace(/,/g, '');
  const cents = Math.round(Number(raw) * 100);
  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(raw) || !Number.isSafeInteger(cents)) {
    throw new Error('Enter a nonnegative amount with up to two decimal places.');
  }
  return cents / 100;
}

/**
 * Is this vendor's money real yet? Committed = the host is on the hook for it.
 * Booked (Contracted / Deposit Paid / Confirmed / Booked / Paid) means the cost
 * is owed. A price explicitly agreed through the host's amount field is also
 * committed. A raw 'Considering'/'Quoted' price alone is still shopping.
 */
export function vendorIsCommitted(vendor) {
  return isVendorBooked(vendor) || !!(vendor && vendor.costAgreed === true);
}

/** What the vendor's own record says was paid. */
function savedPaid(vendor) {
  if (!vendor) return 0;
  if (vendor.balancePaid) return num(vendor.cost);
  // An unpaid deposit is not a partial payment — nothing has left the account.
  return vendor.depositPaid ? num(vendor.depositAmt) : 0;
}

/**
 * Money she logged that she has said is part of this vendor's price
 * (owner, 12/31/2026). Read from the budget rows on every call, never copied
 * onto the vendor, so Undo or a changed answer takes it straight back.
 */
function loggedTowardPrice(vendor, event) {
  if (!vendor || vendor.loggedPart !== 'part' || !event) return 0;
  const c = moneyCategories(event).find(x => x.ask && x.ask.vendorId === vendor.id);
  return c && c.ask.answer === 'part' ? Math.min(c.ask.logged, num(vendor.cost)) : 0;
}

/**
 * What the host has paid this vendor so far. Pass the event wherever she reads
 * it, so money she logged toward the price counts.
 */
export function vendorPaid(vendor, event) {
  return Math.max(savedPaid(vendor), loggedTowardPrice(vendor, event));
}

/** What the host still owes this vendor. Never negative. */
export function vendorBalance(vendor, event) {
  if (!vendor) return 0;
  return Math.max(0, num(vendor.cost) - vendorPaid(vendor, event));
}

/**
 * The vendor as the money now stands, for READING only, never for saving: the
 * record itself unless logged money counts toward it. A short deposit keeps
 * what is left of it.
 */
export function vendorAsPaid(vendor, event) {
  if (!vendor || vendor.asPaid || vendor.balancePaid || !loggedTowardPrice(vendor, event)) return vendor;
  const paid = vendorPaid(vendor, event);
  const deposit = num(vendor.depositAmt);
  if (paid >= num(vendor.cost)) return { ...vendor, asPaid: true, depositPaid: true, balancePaid: true };
  if (paid >= deposit) return { ...vendor, asPaid: true, depositPaid: true, depositAmt: paid };
  return { ...vendor, asPaid: true, depositPaid: false, depositAmt: roundCurrency(deposit - paid) };
}

/**
 * Total still owed across every COMMITTED vendor on the event.
 * This is the number the host budget was missing entirely.
 */
export function vendorOutstanding(event) {
  const vendors = (event && Array.isArray(event.vendors)) ? event.vendors : [];
  return vendors
    .filter(v => v && vendorIsCommitted(v))
    .reduce((sum, v) => sum + vendorBalance(v, event), 0);
}

/** Total committed vendor cost (paid + still owed). */
export function vendorCommittedCost(event) {
  const vendors = (event && Array.isArray(event.vendors)) ? event.vendors : [];
  return vendors
    .filter(v => v && vendorIsCommitted(v))
    .reduce((sum, v) => sum + num(v.cost), 0);
}

const categoryLabel = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');

/** The host's word for an estimated part (budgetOverPanel moneyPartLabel reads these). */
export const ESTIMATE_PART_NAMES = { Catering: 'Food', 'Bar / Beverage': 'Drinks' };

/** Explicit budget links win. An alias is a match only when it identifies one row category. */
export function vendorBudgetCategory(vendor, rows = []) {
  const label = vendor.budgetCategory || vendor.category || vendor.name || vendor.id;
  const exact = rows.find(r => categoryLabel(r.category) === categoryLabel(label));
  if (exact || vendor.budgetCategory) return exact ? exact.category : label;
  const key = normalizeCategory(label);
  const matches = [...new Set(rows.filter(r => key !== 'other' && normalizeCategory(r.category) === key).map(r => r.category))];
  return matches.length === 1 ? matches[0] : key !== 'other' && matches.length === 0 ? key : label;
}

// ── IS HER LOGGED MONEY PART OF THE VENDOR'S PRICE? (owner, 12/31/2026) ─────
// She logged money in a category and one vendor there is booked at a price.
// The app cannot know whether it is the same money, so it asks, and keeps the
// answer on the vendor beside (never over) the amounts.
export const MONEY_PART_ANSWERS = [['part', "Yes, it's part of it"], ['extra', "No, it's extra"]];

const paidRowIds = (rows) => rows.filter(r => num(r.actual) > 0).map(r => r.id);
const answerOf = (v) => (MONEY_PART_ANSWERS.some(([key]) => key === v.loggedPart) ? v.loggedPart : null);

// The approved words name one vendor's price and fit money up to it. Two priced
// vendors, or more logged than the price, are not asked a NEW question; an answer
// she already gave keeps counting when another vendor is booked.
function moneyPartAsk(vendors, logged) {
  const priced = vendors.filter(v => vendorIsCommitted(v) && num(v.cost) > 0);
  const v = priced.find(answerOf) || (priced.length === 1 ? priced[0] : null);
  if (!v || !(logged > 0)) return null;
  const answer = answerOf(v);
  if (!answer && roundCurrency(logged) > num(v.cost)) return null;
  // "Food truck" and "Photo booth" are filed as catering and rentals.
  const filed = normalizeCategory(v.category);
  const role = filed === 'catering' ? 'caterer' : filed === 'rentals' ? 'rentals' : roleNounFor(v.category);
  return { vendorId: v.id, logged: roundCurrency(logged), price: num(v.cost), role, answer };
}

export function moneyPartQuestion(ask) {
  const whose = ask.role.endsWith('s') ? `${ask.role}'` : `${ask.role}'s`;
  return `Is your ${formatCurrency(ask.logged)} part of the ${whose} ${formatCurrency(ask.price)}?`;
}

/** A vendor-priced part's label: after "No", her money is named beside the price. */
export function bookedPriceLabel(c) {
  const ask = c && c.ask;
  return ask && ask.answer === 'extra' ? `Booked price + your ${formatCurrency(ask.logged)}` : 'Booked price';
}

/** The answer, as an event edit for patchEvent. No amount changes. It keeps which
 *  entries the question named: the answer covers those and no others. */
export function moneyPartPatch(event, vendorId, answer) {
  const c = moneyCategories(event).find(x => x.ask && x.ask.vendorId === vendorId);
  const loggedRows = c ? c.ask.rows : [];
  return { vendors: (event.vendors || []).map(v => (v && v.id === vendorId ? { ...v, loggedPart: answer, loggedRows } : v)) };
}

/** One owner per category, derived on read. Forecasts never become commitments. */
export function moneyCategories(event, estimates = []) {
  const rows = (Array.isArray(event.budget) ? event.budget : []).filter(Boolean);
  const groups = new Map();
  const group = (label) => {
    const key = categoryLabel(label);
    if (!groups.has(key)) groups.set(key, { label, rows: [], vendors: [], estimates: [] });
    return groups.get(key);
  };
  rows.forEach((r, i) => group(r.category || `Budget entry ${i + 1}`).rows.push(r));
  (Array.isArray(event.vendors) ? event.vendors : []).filter(v => v && (vendorIsCommitted(v) || savedPaid(v) > 0)).forEach(v => {
    group(vendorBudgetCategory(v, rows)).vendors.push(v);
  });
  estimates.forEach(e => {
    const exact = groups.get(categoryLabel(e.label));
    const matches = [...groups.values()].filter(g => normalizeCategory(e.label) !== 'other'
      && normalizeCategory(g.label) === normalizeCategory(e.label));
    // The app saves "Drinks" as a line's name (Log a payment), so the bar estimate takes a line or
    // vendor named exactly that, unless a bar line or a bar vendor with money already holds it. Only
    // the estimate looks: the matcher above also files vendors and longer names, and must not.
    const named = e.label === 'Bar / Beverage' ? groups.get(categoryLabel(ESTIMATE_PART_NAMES[e.label])) : null;
    const held = matches.some(g => g.rows.length || g.vendors.some(v => vendorPaid(v) > 0 || (vendorIsCommitted(v) && num(v.cost) > 0)));
    ((named && !held && named) || exact || (matches.length > 0 ? matches[0] : group(e.label))).estimates.push(e);
  });
  // Log a payment saves the host's word for a part ("Drinks"), which files no
  // vendor. That line and the booked bartender are asked about together; the two
  // lines become one only once she answers.
  Object.entries(ESTIMATE_PART_NAMES).forEach(([key, word]) => {
    const named = groups.get(categoryLabel(word));
    if (!named || named.vendors.length || !named.rows.length) return;
    const booked = [...groups.values()].find(g => g !== named
      && g.vendors.some(v => normalizeCategory(vendorBudgetCategory(v, rows)) === normalizeCategory(key)));
    if (!booked) return;
    const said = booked.vendors.find(answerOf);
    if (said) {
      // Only the lines her question named (owner's review, 12/31/2026).
      const covered = named.rows.filter(r => (said.loggedRows || []).includes(r.id));
      if (!covered.length) return;
      booked.adopted = covered;
      named.rows = named.rows.filter(r => !covered.includes(r));
      if (named.rows.length) return;
      booked.estimates.push(...named.estimates);
      groups.delete(categoryLabel(word));
      return;
    }
    const both = [...booked.rows, ...named.rows];
    const ask = moneyPartAsk(booked.vendors, both.reduce((s, r) => s + num(r.actual), 0));
    if (ask) booked.askAlone = { ...ask, rows: paidRowIds(both) };
  });
  return [...groups.values()].map(g => {
    // Lines taken in by an answer count here; the part keeps its own name.
    const lines = g.adopted ? [...g.rows, ...g.adopted] : g.rows;
    const allocated = lines.reduce((s, r) => s + num(r.budgeted), 0);
    const actual = lines.reduce((s, r) => s + num(r.actual), 0);
    const contract = g.vendors.filter(vendorIsCommitted).reduce((s, v) => s + num(v.cost), 0);
    const paid = g.vendors.reduce((s, v) => s + savedPaid(v), 0);
    const bought = g.estimates.reduce((s, e) => s + num(e.spent), 0);
    const estimate = g.estimates.reduce((s, e) => s + num(e.expected), 0);
    // A booked vendor with NO price does not make the plan's estimate a vendor
    // record (owner's demo, 11/15/2026: "catering $3,300 vendor record" while the
    // caterer card read "agreed to pay $0" — the $3,300 was the food plan's
    // estimate). With an estimate in the group, the figure is that estimate and
    // is labeled one; the vendor still rides on `vendorIds`.
    const source = contract > 0 || (!lines.length && g.vendors.length && !g.estimates.length) ? 'vendor' : lines.length ? 'budget' : 'estimate';
    // The group's key is a normalized category ("catering") when a vendor opened
    // it; an estimate's display label ("Catering") is the one a host reads.
    // With no estimate, the first vendor's own category ("DJ", never "dj_entertainment").
    const keyed = !g.rows.length && (g.label === normalizeCategory(g.label)
      || (g.estimates.length > 0 && categoryLabel(g.label) === categoryLabel(ESTIMATE_PART_NAMES[g.estimates[0].label])));
    const label = keyed && g.estimates.length ? g.estimates[0].label
      : keyed && g.vendors.length ? (g.vendors[0].category || g.vendors[0].name || g.label) : g.label;
    // An allocation owns the forecast, not the shopping receipt. Unpriced
    // bookings cannot replace known payments with an invented zero.
    const own = g.askAlone ? null : moneyPartAsk(g.vendors, actual);
    const ask = g.askAlone || (own && { ...own, rows: paidRowIds(lines) });
    const answer = ask && ask.answer;
    const mine = answer ? savedPaid(g.vendors.find(v => v.id === ask.vendorId)) : 0;
    // Her word on the logged money: inside the price, or on top of it.
    const byHand = answer === 'extra' ? paid + actual : answer === 'part' ? paid - mine + Math.max(mine, actual) : null;
    const owed = answer === 'extra' ? contract + actual : contract;
    const vendorMoneyOut = byHand != null ? byHand : source === 'vendor' && contract > 0 ? paid : actual;
    const spent = Math.max(0, vendorMoneyOut, bought, paid);
    const committed = Math.max(owed, spent);
    // A row that only RECORDS PAYMENTS (nothing budgeted) does not replace the
    // plan's estimate (owner acceptance run 11/5/2026, issue #100 D-9): filing a
    // $62.48 grocery payment under Food set expected to $62.48 and the rest of
    // the food estimate vanished. Allocation owns expected only when one was set.
    const expected = Math.max(committed, contract > 0 ? owed : allocated > 0 ? allocated : lines.length && !g.estimates.length ? allocated : estimate);
    return { label, source, expected: roundCurrency(expected), committed: roundCurrency(committed), spent: roundCurrency(spent),
      spentEstimated: bought > Math.max(contract > 0 ? paid : actual, paid)
        ? Math.min(spent, Math.max(0, g.estimates.reduce((s, e) => s + num(e.spentEstimated), 0))) : 0,
      budgetRowIds: lines.map(r => r.id), vendorIds: g.vendors.map(v => v.id),
      ...(ask ? { ask } : {}),
      discrepancy: (contract > 0 && lines.length > 0 && actual !== paid && !answer) || (bought > 0 && ((contract > 0 && bought !== paid) || (actual > 0 && bought !== actual)))
        ? { budgetActual: actual, vendorPaid: paid, shoppingPaid: bought } : null };
  });
}

/**
 * The figure a payment is larger than, when it is larger than the whole plan —
 * so the form can ask once before recording it (gold run, 11/5/2026: $9,999,999
 * was recorded silently). Never a refusal: the host's record is hers. With no
 * budget and no estimate there is nothing to compare against, so a sanity
 * ceiling stands in for one.
 */
export const NO_PLAN_PAYMENT_CEILING = 50000;
export function paymentAboveWholePlan(amount, money) {
  const n = Number(amount);
  if (!Number.isFinite(n) || n <= 0) return null;
  const whole = Math.max(num(money && money.planned), num(money && money.expected));
  const ref = whole > 0 ? whole : NO_PLAN_PAYMENT_CEILING;
  return n > ref ? { ref, basis: whole > 0 ? 'plan' : 'ceiling' } : null;
}

/** Build a payment edit for patchEvent; contracted payments belong to vendor records. */
export function budgetPaymentPatch(event, rowId, amount, newCategory) {
  const n = Number(amount);
  if (!Number.isFinite(n) || n <= 0) throw new Error('Enter a payment greater than $0.');
  const existing = (event.budget || []).find(r => r.id === rowId);
  const label = String(newCategory || '').trim();
  if (!existing && (!rowId || !label)) throw new Error('Choose a budget entry or enter a category.');
  const rows = existing ? event.budget : [...(event.budget || []), { id: rowId, category: label, budgeted: 0, actual: 0 }];
  const category = moneyCategories({ ...event, budget: rows }).find(c => c.budgetRowIds.includes(rowId));
  if (category && category.source === 'vendor') throw new Error('Record this payment on the vendor.');
  return { budget: rows.map(r => r.id === rowId
    ? { ...r, actual: roundCurrency(num(r.actual) + n) } : r) };
}
