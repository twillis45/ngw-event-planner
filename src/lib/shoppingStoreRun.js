import { itemKind } from './itemKind';
// ─── The store header: "Costco 3 of 5" ───────────────────────────────────────
//
// When one store is picked ("I'm at Costco"), the list shows that store's run.
// The header counts that run: N bought of M lines.
//
// THE RULE, WRITTEN ONCE. A line is at a store when it is ASSIGNED there (the
// host's own pick, event.foodWhere, else the first real shop in its `where`),
// or when the store is any of the shops its `where` lists. That is the same
// test the rows use to decide what the run shows, so the header can never count
// a line the run does not list. It also means a line that lists two stores
// (Costco and Grocery) is at BOTH, and the stores' counts need not add up to
// the list total. The copied list groups by a different rule (doItForMe
// buildShoppingPlan puts each line at one store); the header is about the run
// on screen, so it follows the rows.
//
// M counts only lines the host buys (hostBuysLine): a dish a friend brings or
// the community carries is not her trip, so it is not counted toward M or N.
// Skipped lines are not counted either. PURE.
import { firstStoreIn } from './communitySource';
import { hostBuysLine } from './playbooks';

/** The store a line is assigned to: the host's pick, else its first real shop, else null. */
export function storeOfLine(it, foodWhere) {
  if (!it) return null;
  const pick = foodWhere && typeof foodWhere === 'object' ? foodWhere[it.id] : null;
  return pick || firstStoreIn(it.where) || null;
}

/** Is this line part of `store`'s run? (assigned there, or listed there) */
export function lineIsAtStore(it, store, foodWhere) {
  if (!it || !store) return false;
  return storeOfLine(it, foodWhere) === store || (Array.isArray(it.where) && it.where.includes(store));
}

/**
 * "N of M" for one store's run.
 * @param {object[]} lines  the plan's lines
 * @param {object} event    reads foodWhere and foodGot
 * @param {string} store    the picked store's name
 * @param {(it:object)=>boolean} [inRun]  the run's own membership test, when it is not a named store
 *   (the "store you priced" run); default is lineIsAtStore.
 * @returns {{ bought:number, total:number }}
 */
export function storeRunCount(lines, event, store, inRun) {
  const where = event && event.foodWhere;
  const got = (event && event.foodGot && typeof event.foodGot === 'object') ? event.foodGot : {};
  const mine = (Array.isArray(lines) ? lines : [])
    .filter((it) => it && !it.skipped && hostBuysLine(it) && (typeof inRun === 'function' ? inRun(it) : lineIsAtStore(it, store, where)));
  return { bought: mine.filter((it) => got[it.id]).length, total: mine.length };
}

// ─── A RUN FOR A HELPER (SH11): which lines, which stores, what to text ──────
//
// A run is one store's lines still to buy, by the same rule as the header
// (lineIsAtStore), hers to buy (hostBuysLine), not skipped, not yet bought.
// The text is a plain list a helper can read in a message; ticking off from the
// helper's own phone is not live, so nothing here promises it. PURE.

/** The lines still to buy at `store` (null = the whole list). */
export function runLines(lines, event, store) {
  const where = event && event.foodWhere;
  const got = (event && event.foodGot && typeof event.foodGot === 'object') ? event.foodGot : {};
  return (Array.isArray(lines) ? lines : [])
    .filter((it) => it && it.item && !it.skipped && hostBuysLine(it) && !got[it.id] && (store ? lineIsAtStore(it, store, where) : true));
}

/** The stores with lines still to buy, most lines first: [{ store, left }]. */
export function runStores(lines, event) {
  const all = runLines(lines, event, null);
  const names = [...new Set(all.map((it) => storeOfLine(it, event && event.foodWhere)).filter(Boolean))];
  return names
    .map((store) => ({ store, left: runLines(lines, event, store).length }))
    .sort((a, b) => b.left - a.left);
}

const lineText = (it) => {
  const q = Number(it.qty);
  const amount = q > 0 ? ' \u2014 ' + q + (it.unit ? ' ' + String(it.unit).trim() : '') : '';
  const kind = itemKind(it);
  return '[ ] ' + String(it.short || it.item).trim() + (kind ? ' (' + kind + ')' : '') + amount;
};

/**
 * The message for a helper. `store` null is the whole list, grouped by store.
 * `range` is the walk-in estimate [lo, hi] when the app has one, else null.
 */
export function shoppingRunText({ event, store, helperFirst, lines, range }) {
  const todo = runLines(lines, event, store);
  if (!todo.length) return '';
  const name = String((event && event.name) || '').trim() || 'the event';
  const head = store
    ? (helperFirst ? 'Hi ' + helperFirst + ', here is the ' + store + ' list for ' + name + '.' : 'The ' + store + ' list for ' + name + '.')
    : (helperFirst ? 'Hi ' + helperFirst + ', here is the shopping list for ' + name + '.' : 'The shopping list for ' + name + '.');
  const out = [head, ''];
  if (store) {
    todo.forEach((it) => out.push(lineText(it)));
  } else {
    const groups = [];
    for (const it of todo) {
      const k = storeOfLine(it, event && event.foodWhere) || 'Anywhere';
      let g = groups.find((x) => x.k === k);
      if (!g) { g = { k, rows: [] }; groups.push(g); }
      g.rows.push(it);
    }
    groups.forEach((g) => { out.push(g.k.toUpperCase()); g.rows.forEach((it) => out.push(lineText(it))); out.push(''); });
  }
  const lo = range ? Math.round(Number(range[0]) || 0) : 0;
  const hi = range ? Math.round(Number(range[1]) || 0) : 0;
  if (hi > 0) out.push('', 'About $' + lo + (hi > lo ? '\u2013$' + hi : '') + ' (an estimate, not live prices).');
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
