// ─── THE NEXT STEP CARD, IN A FRIEND'S WORDS (owner YES 12/10/2026, WM5) ─────
//
// The wording rules (canvas Light-WM5 / Light-WM2): say it like a friend who has
// done this before; names before numbers; late is never a failure; keep the plain
// word where it moves someone to act (money owed); every line is built from the
// plan's own facts. Three small pure readers, so the shell only renders them:
//
//   heroLateSubject(hero)        what the hero itself is about, and how many of
//                                it slid: { noun, count } or null. The line under
//                                the headline says THIS, never a different kind
//                                of thing ("a few decisions" under a payments hero).
//   heroOwedRows(hero, event)    for a hero that groups vendor payments: the
//                                vendors by name with what each is still owed
//                                (vendorMoney.vendorBalance), largest first.
//   slidWords(n)                 "One thing slid." / "Five things slid."
//
// Nothing here invents a fact: a noun comes from the item's own askKind (or its
// taskId for a checklist step); an amount comes from the vendor record; with no
// such fact the readers return null and the card says nothing extra.

import { vendorBalance } from './vendorMoney';
import { actionIsLate } from './actionReason';

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
export const numberWord = (n) => (Number.isInteger(n) && n >= 0 && n <= 10 ? WORDS[n] : String(n));
export const capFirst = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

// What each declared ask is made of. A kind not listed here is not guessed at.
const NOUN_BY_ASK_KIND = {
  'vendor-pay': ['payment', 'payments'],
  decisions: ['decision', 'decisions'],
};

function nounFor(item) {
  if (!item) return null;
  if (item.askKind && NOUN_BY_ASK_KIND[item.askKind]) return NOUN_BY_ASK_KIND[item.askKind];
  if (item.taskId) return ['step', 'steps'];
  return null;
}

/**
 * The hero's own subject and how many of it are late (a negative dueInDays).
 * A bundle counts its late children; a single item counts itself.
 */
export function heroLateSubject(hero, event) {
  if (!hero) return null;
  const isBundle = hero.kind === 'bundle' && Array.isArray(hero.items);
  const items = isBundle ? hero.items : [hero];
  const names = nounFor(hero) || nounFor(items[0]);
  if (!names) return null;
  const count = items.filter((i) => actionIsLate(i, event)).length;
  if (!count) return null;
  return { noun: names[0], nouns: names[1], count };
}

/** "One payment slid past its due date." / "Four payments slid past their due date." */
export function lateSubjectLine(subject) {
  if (!subject || !subject.count) return null;
  const { noun, nouns, count } = subject;
  const when = noun === 'payment' ? 'due date' : noun === 'step' ? 'window' : 'date';
  return count === 1
    ? `One ${noun} slid past its ${when}`
    : `${capFirst(numberWord(count))} ${nouns} slid past their ${when === 'due date' ? 'due dates' : when === 'window' ? 'windows' : 'dates'}`;
}

/**
 * For a hero that groups vendor payments: the vendors by name, with what each is
 * still owed, largest first. { rows: [{ id, name, owed }], more } — `more` is how
 * many payments are not listed. null when the hero is not a payments bundle or
 * no vendor on the plan can back a row.
 */
export function heroOwedRows(hero, event, { max = 3 } = {}) {
  if (!hero || hero.kind !== 'bundle' || hero.askKind !== 'vendor-pay' || !Array.isArray(hero.items)) return null;
  const vendors = Array.isArray(event && event.vendors) ? event.vendors : [];
  const byId = new Map(vendors.filter((v) => v && v.id != null).map((v) => [String(v.id), v]));
  const rows = [];
  for (const it of hero.items) {
    const id = it && (it.key != null ? it.key : it.route && it.route.vendorId);
    const v = id != null ? byId.get(String(id)) : null;
    if (!v || !String(v.name || '').trim()) continue;
    const owed = vendorBalance(v);
    if (!(owed > 0)) continue;
    rows.push({ id: String(v.id), name: String(v.name).trim(), owed });
  }
  if (!rows.length) return null;
  rows.sort((a, b) => b.owed - a.owed || a.name.localeCompare(b.name));
  const shown = rows.slice(0, max);
  return { rows: shown, more: Math.max(0, hero.items.length - shown.length) };
}

/** "Five things slid." / "One thing slid." (the plain count, said kindly) */
export function slidWords(n) {
  return n === 1 ? 'One thing slid.' : `${capFirst(numberWord(n))} things slid.`;
}
