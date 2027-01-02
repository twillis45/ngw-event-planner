// ─── WHICH SHOPPING ITEMS A TICKED "BUY" STEP BUYS (11/16/2026) ──────────────
//
// Ticking a checklist step that says buy/shop writes the shopping list's
// "bought" marks, so the list, totals and the day-before brief agree. It used to
// mark the WHOLE list for any such step, so "Buy the turkey" bought the ice and
// the dish labels too (50-host run, round 2).
// A PLAYBOOK STEP SAYS WHAT IT BUYS BY LINE ID (`buys`, 'all' for a whole shop; `buysByAnswer` beside `copyByAnswer`). Its words are never
// matched to lines: "Set up a repeatable shopping list" bought the whole list off one word (1/2/2027). Words are read only for a step the
// host wrote, which declares nothing:
//   · a step that names list items buys those items;
//   · a general step ("Do the shopping", "Buy everything") buys the whole list;
//   · anything else buys nothing.
// Only the step's lead clause is read: "Buy the turkey: about a pound…" names
// the turkey, not every word in its advice. PURE.
// Only lines she buys (hostBuysLine, the rule "Still to get" counts by): a
// dish a friend or the guests bring is never marked bought by her tick
// (live check, 11/26/2026: Still to get 28, the tick said 40).
import { hostBuysLine, playbookFoodPlan, resolveAnsweredCopy } from './playbooks';
import { shoppingLineCost } from './shoppingSpent';
import { declaredStepFor } from './stepTarget';

const IS_BUY = /\b(buy|shop|shopping|groceries|grocery)\b/i;
const GENERAL = /\b(shopping|groceries|grocery|everything|the list|all of it)\b|\bdo the (?:big )?shop\b/i;
// Words that appear in item names but say nothing about WHICH item.
const FILLER = new Set(['the', 'and', 'for', 'with', 'from', 'your', 'host', 'covers', 'makings', 'spare', 'whole', 'small', 'table', 'what', 'made', 'send', 'home', 'kit', 'option', 'one']);

const leadOf = (task) => String(task || '').split(/[:.;—]/)[0];
const words = (s) => String(s || '').toLowerCase().match(/[a-z]+/g) || [];
const singular = (w) => w.replace(/(?:es|s)$/, '');

/** buysFor(event, row) → the declared step's `buys` for this event ([] when it names none), or undefined for a step the host wrote. */
export function buysFor(event, row) {
  const st = declaredStepFor(event, row);
  return st ? resolveAnsweredCopy(st.buys || [], st.buysByAnswer, event) : undefined;
}

/** @returns {{ scope: 'items'|'all'|'none', ids: string[] }} `buys` is buysFor's answer; undefined reads the words. */
export function itemsBoughtByTask(task, list, buys) {
  const lead = leadOf(task);
  const items = (Array.isArray(list) ? list : []).filter((it) => it && it.id && !it.skipped && hostBuysLine(it));
  if (!IS_BUY.test(lead)) return { scope: 'none', ids: [] };
  if (buys !== undefined) {
    const ids = items.filter((it) => buys === 'all' || buys.includes(it.id)).map((it) => it.id);
    return { scope: !ids.length ? 'none' : buys === 'all' ? 'all' : 'items', ids };
  }
  const said = new Set(words(lead).map(singular));
  // A general step ("the list", "groceries", ...) covers the whole current list unless it names a line the PLAYBOOK wrote (Cookout "Grill master
  // buys ribs, chicken ... + the spread groceries"): that is the base's reading and it is kept. A line the HOST added later ("Soft drinks") that
  // shares a word cannot shrink a general step to that one line and read it done over 21 unbought (12/25/2026).
  const named = items.filter((it) => words(String(it.item || '').split('(')[0])
    .some((w) => w.length >= 3 && !FILLER.has(w) && said.has(singular(w))));
  if (GENERAL.test(lead) && !named.some((it) => !it.added)) return { scope: 'all', ids: items.map((it) => it.id) };
  if (named.length) return { scope: 'items', ids: named.map((it) => it.id) };
  return { scope: 'none', ids: [] };
}

// ─── WHAT A SHOP STEP COVERS, STILL UNBOUGHT, AND ABOUT WHAT IT COSTS (12/10/2026) ───
// For the "Today, just one thing" card (canvas WM2: "Ribs, chicken and patties · about $60"). It reads the
// SAME two things the list does: which lines the step buys (itemsBoughtByTask, what ticking it marks) and each
// line's figure (shoppingSpent.shoppingLineCost, the "est." the list prints). Nothing is recomputed here.
// Only a step that declares itself a shop run (target 'list' + shopClock) gets one; otherwise null.

/**
 * shopRunFor(event, task, plan, { max }) → null, or { names: [..first few], more, estimate | null }
 *   `plan` is the same food plan the shopping list renders (plan.list). Lines already ticked are left out.
 */
export function shopRunFor(event, task, plan, { max = 3 } = {}) {
  if (!task || !plan || !Array.isArray(plan.list)) return null;
  let st = null;
  try { st = declaredStepFor(event, task); } catch { st = null; }
  const isShop = (task.target === 'list' && task.shopClock === true) || (st && st.target === 'list' && st.shopClock === true);
  if (!isShop) return null;
  const got = (event && event.foodGot && typeof event.foodGot === 'object') ? event.foodGot : {};
  const covers = itemsBoughtByTask(task.task || task.label, plan.list, buysFor(event, task));
  if (covers.scope === 'none') return null;
  const byId = new Map(plan.list.map((it) => [it && it.id, it]));
  const lines = covers.ids.map((id) => byId.get(id)).filter((it) => it && !got[it.id]);
  if (!lines.length) return null;
  const nameOf = (it) => String(it.short || it.item || '').split('(')[0].trim();
  const names = lines.map(nameOf).filter(Boolean);
  if (!names.length) return null;
  const total = lines.reduce((t, it) => t + shoppingLineCost(it), 0);
  return { names: names.slice(0, max), more: Math.max(0, names.length - max), estimate: total > 0 ? Math.round(total) : null };
}

// ─── A TICKED STEP IS DONE ONLY WHILE THE LINES ITS TICK BOUGHT ARE BOUGHT (12/25/2026) ──────────────────────────
// A live brunch timeline showed "Shop the groceries and drinks on your list" green, "Done · Mon, Dec 28", over a shopping page saying
// "21 left" (owner report). `done` is a stored tick and the list was never asked again. Nothing is written: the ONE reader below
// answers it, and taskEngine.stepIsDone (which every "is it done" reader asks) calls it.
// WHICH LINES A STEP COVERS has one answer, shared by the tick (stepToggle marks them) and this check: itemsBoughtByTask, the lines it
// names, or the whole list for a general step. A step that names none (e.g. "Decor, favors, games") covers nothing: the host's tick is
// the only word on it, it buys nothing and is never read open for unbought lines, until the step declares which list groups it buys.
const _lists = new WeakMap();
const _listOf = (event) => {
  if (_lists.has(event)) return _lists.get(event);
  let list = null;
  try { const fp = playbookFoodPlan(event); list = fp && Array.isArray(fp.list) ? fp.list : null; } catch { list = null; }
  _lists.set(event, list);
  return list;
};
/** shopTickContradicted(event, task) → true when the step is ticked but a line its tick buys is still unbought. */
export function shopTickContradicted(event, task) {
  if (!task || !task.done || task.retired || !event || typeof event !== 'object') return false;
  // Cheap gate first (this runs for every ticked row on every read): only a buy/shop-worded or declared shop step can cover lines.
  if (!IS_BUY.test(leadOf(task.task || task.label))) return false;
  const list = _listOf(event);
  if (!list || !list.length) return false;
  const covers = itemsBoughtByTask(task.task || task.label, list, buysFor(event, task));
  if (covers.scope === 'none') return false;
  const got = (event.foodGot && typeof event.foodGot === 'object') ? event.foodGot : {};
  return covers.ids.some((id) => !got[id]);
}

// The write side of taskEngine.withDerivedDone, the shell's read of a contradicted tick (`_tickKept`).
/** restoreTicks(timeline) → the timeline with every `_tickKept` row back to its stored tick (the write side of withDerivedDone). */
export function restoreTicks(timeline) {
  if (!Array.isArray(timeline) || !timeline.some((t) => t && t._tickKept)) return timeline;
  // ONLY `done` comes back from the stored row. Every other field is the edit's: spreading the stored row under it would put back what the
  // edit removed (a guestId that withOwner dropped sent a handed-off step's link to the previous person; review R3, 12/25/2026).
  return timeline.map((t) => {
    if (!(t && t._tickKept)) return t;
    // Putting the host's stored tick back is not a new claim: its basis lives in the statusBasis sidecar, which this does not touch.
    const { _tickKept: kept, ...edited } = t;
    edited.done = kept.done;
    return edited;
  });
}
