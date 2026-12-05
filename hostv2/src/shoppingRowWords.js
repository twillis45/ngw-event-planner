// shoppingRowWords — what a shopping row says about a line, in words (shopping
// package round 7, approved 12/4/2026).
//
// Tags left the name line for the amount line as plain words, no pills:
// "12 lbs · Not pescatarian", "13 servings · Essential". OWNER 12/4: Essential
// is NOT a warning and is never amber; `warn` marks only a real warning (a diet
// conflict). Skip carries its own amber on its own control, not here.
//
// The words a diet flag reads are dietTags' one map, so the row, the opened
// item and the Bringing row cannot drift. PURE.
import { dietTagText } from './dietTags.js';

/**
 * @param {object} it   the plan line
 * @param {object} ctx  { got, allEssential, decisionOpen }
 * @returns {{ key, text, warn }[]}
 */
export function rowWords(it, ctx) {
  const c = ctx || {};
  if (!it || it.skipped) return [];
  const out = [];
  // The allergen or diet conflict first: the one whose absence can hurt somebody.
  const diet = dietTagText(it.dietFlags);
  if (diet) out.push({ key: 'diet', text: diet, warn: true });
  // Who is carrying it outranks what is left to do.
  if (it.broughtByCommunity) out.push({ key: 'bring', text: it.broughtBy || it.broughtByLabel || 'The community', warn: false });
  else if (it.owner) out.push({ key: 'own', text: it.owner, warn: false });
  else if (it.added) out.push({ key: 'yours', text: 'Yours', warn: false });
  if (c.decisionOpen) out.push({ key: 'dec', text: 'Decision open', warn: false });
  // A tag on every line of a group says nothing; a bought line needs no nudge.
  if (it.essential && !c.got && !c.allEssential) out.push({ key: 'ess', text: 'Essential', warn: false });
  if (it.buyAt === 'day-of') out.push({ key: 'dof', text: 'Day-of', warn: false });
  if (it.swappedFrom) out.push({ key: 'swap', text: 'Swapped', warn: false });
  if (it.badge) {
    const b = String(it.badge);
    out.push({ key: 'badge', text: b.charAt(0).toUpperCase() + b.slice(1).toLowerCase(), warn: false });
  }
  return out;
}

/** The amount line's parts: the amount first ("12 lbs"), then the words. */
export function amountLine(it, words) {
  const qty = it && it.qty != null && it.unit ? { key: 'qty', text: `${it.qty} ${it.unit}`, warn: false, qty: true } : null;
  return [...(qty ? [qty] : []), ...(Array.isArray(words) ? words : [])];
}
