// ─── WHAT AN OPENED SHOPPING ITEM SAYS, IN THE HOST'S WORDS ──────────────────
//
// Owner, 12/2/2026: "Make sure items has host speak." Opening Ice showed our
// research note verbatim: "Price directly sourced — Grounded to
// bar-provision-2026: ~1.5 lb ice/guest is the source-stated ice provisioning
// rate." Measured over every playbook's list at 12 guests: all 1,019 lines
// wore a research badge, 683 the note itself (median 208 characters).
//
// The approved rule (artifact EkmYWitsoeA3FpUtsRMP4W, UX_06):
//   - Under Amount, one sentence a host would say. No badge.
//   - Folded under "Where this number came from": the sum, what could change
//     it, and "Based on …" with a short plain name for the source.
//   - Price: one plain phrase, never a word twice.
// The research notes are NOT rewritten: they stay on the playbook as the
// internal record. This module is the one source of host text for an opened
// item, and lib/__tests__/anOpenedItemSpeaksPlainly ratchets it.
//
// PURE. `it` is one line of playbookFoodPlan(event).list.

import { HOST_SENTENCES } from './itemHostSentences';
import { SOURCE_NAMES } from './itemSourceNames';

// Words a host never reads on an opened item (the approved banned list).
export const BANNED_HOST_WORDS = [
  /directly sourced/i, /\bLIMITATION\b/, /\bCAVEAT\b/, /\bpublisher/i, /\bplaybook/i,
  /recommended with assumption/i, /source-stated/i, /grounded to/i, /planning baseline/i,
  /\b[a-z]+(?:-[a-z0-9]+)+-20\d\d\b/, // a source id: bar-provision-2026
  /\b[A-Z]{4,}\b/,                     // shouting
];

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : null);

// 1.5 → "1½", 0.5 → "½", 0.25 → "¼", 2 → "2", 0.15 → "0.15".
export function amountWords(n) {
  const v = num(n);
  if (v == null) return '';
  const whole = Math.floor(v);
  const frac = Math.round((v - whole) * 100) / 100;
  const glyph = { 0.25: '¼', 0.5: '½', 0.75: '¾' }[frac];
  if (glyph) return (whole ? String(whole) : '') + glyph;
  return String(Math.round(v * 100) / 100);
}

// "cans/bottles" reads "cans or bottles".
const slashOr = (w) => String(w || '').replace(/\s*\/\s*/g, ' or ');
// One or less of a thing is singular: "1 serving", "½ bottle", "1½ cans".
const singular = (w) => slashOr(w).split(' or ').map((x) => x.replace(/ies$/i, 'y').replace(/(ch|sh|x)es$/i, '$1').replace(/([^s])s$/i, '$1')).join(' or ');
const plural = (word, n) => {
  const w = slashOr(String(word || '').trim());
  if (!w) return '';
  if (Number(n) <= 1) return singular(w);
  return w.split(' or ').map((x) => {
    if (/s$/i.test(x)) return x;
    if (/[^aeiou]y$/i.test(x)) return x.slice(0, -1) + 'ies';
    if (/(ch|sh|x)$/i.test(x)) return x + 'es';
    return x + 's';
  }).join(' or ');
};
// The line's own unit, as a sum reads it: "cans/bottles" → "cans or bottles", "Ls" → "L".
const unitWords = (u) => slashOr(String(u || '').trim()).replace(/^Ls$/, 'L');
const NUM_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const countWord = (n) => (Number.isInteger(n) && n >= 0 && n <= 10 ? NUM_WORDS[n] : amountWords(n));
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

/**
 * The line's own rate, read from its `basis` ("1.5 lb/guest", "2/guest",
 * "1 cake per 15 guests"). Returns { kind: 'perGuest', n, what } or
 * { kind: 'perGroup', n, what, per } or null.
 */
export function rateOf(it) {
  const b = String((it && it.basis) || '').trim();
  let m = b.match(/^([\d.]+|½|¼|¾)\s*(.*?)\s*\/\s*guest$/i);
  if (m) {
    const n = m[1] === '½' ? 0.5 : m[1] === '¼' ? 0.25 : m[1] === '¾' ? 0.75 : Number(m[1]);
    return { kind: 'perGuest', n, what: m[2] || '' };
  }
  m = b.match(/^([\d.]+)\s+(.+?)\s+per\s+([\d.]+)\s+guests?$/i);
  if (m) return { kind: 'perGroup', n: Number(m[1]), what: m[2], per: Number(m[3]) };
  // No rate text, but a per-guest figure on the line (Birthday's paper plates:
  // 1.5 sets a guest): the line's unit, made singular, names it.
  const pg = num(it && it.perGuest) || num(it && it.qtyPerGuest);
  if (pg && pg > 0) return { kind: 'perGuest', n: pg, what: String((it && it.unit) || '').replace(/s$/i, '') };
  return null;
}

// "lb" reads as itself; a counted thing takes the line's unit when the basis
// names none ("2/guest" on a line counted in drinks → "2 drinks").
function rateWhat(r, it) {
  if (r.what) return r.what;
  const u = String((it && it.unit) || '').trim();
  return u;
}

/**
 * The line's rate as the Amount header reads it: "1½ lb a guest",
 * "1 cake for every 15 guests". Null for a flat line (one kit of trash bags).
 */
export function rateText(it) {
  const r = rateOf(it);
  if (!r) return null;
  const what = rateWhat(r, it);
  if (r.kind === 'perGuest') {
    const unitWord = /^(lb|lbs|oz|ounce|l)$/i.test(what) ? what.replace(/^lbs$/i, 'lb') : plural(what, r.n);
    return `${amountWords(r.n)}${unitWord ? ' ' + unitWord : ''} a guest`;
  }
  return `${amountWords(r.n)} ${plural(what, r.n)} for every ${r.per} guests`;
}

/** The Amount header: "1½ lb a guest · 13 guests", or "For the whole party". */
// A line sized for some guests, not the party (the pescatarian fish main),
// carries `forGuests`, and its amount reads for them.
const guestsOf = (it, guests) => num(it && it.forGuests) || num(guests);

export function amountHead(it, guests) {
  const rate = rateText(it);
  const g = guestsOf(it, guests);
  if (!rate) return num(it && it.qty) > 0 ? 'For the whole party' : (g ? `${g} ${g === 1 ? 'guest' : 'guests'}` : null);
  return g ? `${rate} · ${g} ${g === 1 ? 'guest' : 'guests'}` : rate;
}

/** The sum behind the amount: "1½ lb × 13 guests = 19½ lbs". */
// shoppingHint's "about 1 × 20 lb bag" reads "about one 20 lb bag".
const hintWords = (h) => String(h || '').replace(/\b(\d+) × /, (_m, n) => `${countWord(Number(n))} `);

export function amountSum(it, guests, hint) {
  hint = hint ? hintWords(hint) : hint;
  const r = rateOf(it);
  const qty = num(it && it.qty);
  if (!r || qty == null) return null;
  const unit = unitWords(it && it.unit);
  const g = guestsOf(it, guests);
  if (r.kind === 'perGuest') {
    if (!g) return null;
    const what = rateWhat(r, it);
    const w = /^(lb|lbs|oz|l)$/i.test(what) ? what.replace(/^lbs$/i, 'lb') : plural(what, r.n);
    return `${amountWords(r.n)}${w ? ' ' + w : ''} × ${g} ${g === 1 ? 'guest' : 'guests'} = ${amountWords(qty)} ${unit}`.trim()
      + (hint ? `, ${hint}` : '');
  }
  return g ? `${amountWords(qty)} ${unit} for ${g} ${g === 1 ? 'guest' : 'guests'}`.trim() : null;
}

/** "Based on …" for the AMOUNT: the quantity's own sources, named plainly. */
export function basedOn(it) {
  const p = (it && it.provenance && typeof it.provenance === 'object') ? it.provenance : null;
  const named = ((p && Array.isArray(p.sources)) ? p.sources : [])
    .map((id) => SOURCE_NAMES[id]).filter(Boolean);
  if (named.length) return 'Based on ' + [...new Set(named)].slice(0, 2).join(' and ');
  const tier = p && p.tier;
  if (['cultural-tradition', 'culture-bearer', 'matriarch', 'community'].includes(tier)) return 'Based on how this tradition is usually done';
  if (it && ['Food', 'Drinks', 'Dessert'].includes(it.group)) return 'Based on typical party portions';
  return 'A planning rule of thumb';
}

/**
 * Everything an opened item says about its amount, in host words:
 *   { head, say, sum, changes, basedOn }
 * `head` is the Amount header (the rate); `say` is a written line that adds
 * what the header cannot, or null (owner, 12/3/2026: "Feels wordy and takes
 * over a bit"). `changes` is one sentence, shown without a label.
 * `ctx` = { guests, hint } — foodPlan.guests and the line's shopping hint.
 */
export function itemHostVoice(it, ctx = {}) {
  if (!it) return { head: null, say: null, sum: null, changes: null, basedOn: null, diet: null };
  const written = HOST_SENTENCES[it.id];
  const r = rateOf(it);
  const vars = {
    rate: r ? (r.kind === 'perGuest' ? amountWords(r.n) : String(r.per)) : '',
    qty: amountWords(it.qty), qtyWord: countWord(num(it.qty)),
    guests: String(num(ctx.guests) || ''),
  };
  const fill = (s) => (typeof s === 'function' ? s({ it, ...vars, sources: ((it.provenance || {}).sources) || [] }) : s);
  const fits = !!(written && (!written.when || written.when(it)));
  const say = fits && written.say ? fill(written.say) : null;
  const changes = fits && written.changes ? fill(written.changes) : null;
  return {
    head: amountHead(it, ctx.guests),
    say: say || null,
    sum: amountSum(it, ctx.guests, ctx.hint),
    changes: changes || null,
    basedOn: (written && written.basedOn ? fill(written.basedOn) : null) || basedOn(it),
    diet: dietLine(it),
  };
}

// WHO A LINE IS FOR (owner OK, 12/2/2026, diet spec decision 1). A line the
// diet rules added (lib/dietAlternatives) says who it is for in its note; a
// line that stays may carry notes (nuts, halal, kosher). Shown on the opened
// item, under Amount. Null when no reply touches the line.
function dietLine(it) {
  const parts = [it.dietDerived ? it.note : null, ...(Array.isArray(it.dietNotes) ? it.dietNotes : [])]
    .map((x) => String(x || '').trim()).filter(Boolean);
  return parts.length ? [...new Set(parts)].join(' ') : null;
}

/**
 * The price card's lines in host words. `layer` is lib/priceLayers'
 * layerForLine result; `basisLabel` is playbooks priceBasis.label.
 */
export function priceLayerPhrase(layer) {
  if (!layer) return null;
  if (layer.layer === 'regional') return layer.scopeLabel === 'own BLS price' ? 'Average price for this item in your area' : 'Average price for your area';
  if (layer.layer === 'national') return 'National average price';
  return null;
}
export function priceBasisPhrase(label) {
  if (!label) return null;
  if (/^Estimate — no price source yet$/.test(label)) return 'A rough estimate, no store price yet';
  return label;
}

/** Every string an opened item shows a host, for the ratchet. */
export function openedItemHostText(it, ctx = {}, layer = null) {
  const v = itemHostVoice(it, ctx);
  return [v.head, v.diet, v.say, v.sum, v.changes, v.basedOn,
    priceLayerPhrase(layer), priceBasisPhrase(it && it.priceBasis && it.priceBasis.label)].filter(Boolean);
}
