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
