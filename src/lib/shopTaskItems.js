// ─── WHICH SHOPPING ITEMS A TICKED "BUY" STEP BUYS (11/16/2026) ──────────────
//
// Ticking a checklist step that says buy/shop writes the shopping list's
// "bought" marks, so the list, totals and the day-before brief agree. It used to
// mark the WHOLE list for any such step, so "Buy the turkey" bought the ice and
// the dish labels too (50-host run, round 2). Now:
//   · a step that names list items buys those items;
//   · a general step ("Do the shopping", "Buy everything") buys the whole list;
//   · anything else buys nothing.
// Only the step's lead clause is read: "Buy the turkey: about a pound…" names
// the turkey, not every word in its advice. PURE.
// Only lines she buys (hostBuysLine, the rule "Still to get" counts by): a
// dish a friend or the guests bring is never marked bought by her tick
// (live check, 11/26/2026: Still to get 28, the tick said 40).
import { hostBuysLine, playbookFoodPlan } from './playbooks';

const IS_BUY = /\b(buy|shop|shopping|groceries|grocery)\b/i;
const GENERAL = /\b(shopping|groceries|grocery|everything|the list|all of it)\b|\bdo the (?:big )?shop\b/i;
// Words that appear in item names but say nothing about WHICH item.
const FILLER = new Set(['the', 'and', 'for', 'with', 'from', 'your', 'host', 'covers', 'makings', 'spare', 'whole', 'small', 'table', 'what', 'made', 'send', 'home', 'kit', 'option', 'one']);

const leadOf = (task) => String(task || '').split(/[:.;—]/)[0];
const words = (s) => String(s || '').toLowerCase().match(/[a-z]+/g) || [];
const singular = (w) => w.replace(/(?:es|s)$/, '');

/** @returns {{ scope: 'items'|'all'|'none', ids: string[] }} */
export function itemsBoughtByTask(task, list) {
  const lead = leadOf(task);
  const items = (Array.isArray(list) ? list : []).filter((it) => it && it.id && !it.skipped && hostBuysLine(it));
  if (!IS_BUY.test(lead)) return { scope: 'none', ids: [] };
  const said = new Set(words(lead).map(singular));
  const named = items.filter((it) => words(String(it.item || '').split('(')[0])
    .some((w) => w.length >= 3 && !FILLER.has(w) && said.has(singular(w))));
  if (named.length) return { scope: 'items', ids: named.map((it) => it.id) };
  if (GENERAL.test(lead)) return { scope: 'all', ids: items.map((it) => it.id) };
  return { scope: 'none', ids: [] };
}

// ─── WHAT A SHOP STEP COVERS, STILL UNBOUGHT, AND ABOUT WHAT IT COSTS (12/10/2026) ───
// For the "Today, just one thing" card (canvas WM2: "Ribs, chicken and patties · about $60"). It reads the
// SAME two things the list does: which lines the step buys (itemsBoughtByTask, what ticking it marks) and each
// line's figure (shoppingSpent.shoppingLineCost, the "est." the list prints). Nothing is recomputed here.
// Only a step that declares itself a shop run (target 'list' + shopClock) gets one; otherwise null.
import { shoppingLineCost } from './shoppingSpent';
import { declaredStepFor } from './stepTarget';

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
  const covers = itemsBoughtByTask(task.task || task.label, plan.list);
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
// WHICH LINES A STEP COVERS has one answer, shared by the tick (stepToggle marks them) and this check: the lines it names, the whole
// list for a general step, and, for a step that DECLARES itself a shop run (`shopClock`, any target) yet names none ("Decor, favors,
// games"), the whole list too: a run that names nothing is the run. A step that is neither covers nothing.
/** shopCoverage(event, task, list) → { scope: 'items'|'all'|'none', ids } */
export function shopCoverage(event, task, list) {
  const base = itemsBoughtByTask(task && (task.task || task.label), list);
  if (base.scope !== 'none') return base;
  let st = null;
  try { st = declaredStepFor(event, task); } catch { st = null; }
  if (!(task && task.shopClock === true) && !(st && st.shopClock === true)) return base;
  const ids = (Array.isArray(list) ? list : []).filter((it) => it && it.id && !it.skipped && hostBuysLine(it)).map((it) => it.id);
  return ids.length ? { scope: 'all', ids } : base;
}

const _lists = new WeakMap();
const _listOf = (event) => {
  if (_lists.has(event)) return _lists.get(event);
  let list = null;
  try { const fp = playbookFoodPlan(event); list = fp && Array.isArray(fp.list) ? fp.list : null; } catch { list = null; }
  _lists.set(event, list);
  return list;
};
const _declaredShop = (event, task) => {
  if (task && task.shopClock === true) return true;
  let st = null;
  try { st = declaredStepFor(event, task); } catch { st = null; }
  return !!(st && st.shopClock === true);
};

/** shopTickContradicted(event, task) → true when the step is ticked but a line its tick buys is still unbought. */
export function shopTickContradicted(event, task) {
  if (!task || !task.done || task.retired || !event || typeof event !== 'object') return false;
  // Cheap gate first (this runs for every ticked row on every read): only a buy/shop-worded or declared shop step can cover lines.
  if (!IS_BUY.test(leadOf(task.task || task.label)) && !_declaredShop(event, task)) return false;
  const list = _listOf(event);
  if (!list || !list.length) return false;
  const covers = shopCoverage(event, task, list);
  if (covers.scope === 'none') return false;
  const got = (event.foodGot && typeof event.foodGot === 'object') ? event.foodGot : {};
  return covers.ids.some((id) => !got[id]);
}

// THE SHELL'S READ OF AN EVENT (one place, taskEngine stepIsDone's twin for the surfaces that read `row.done` themselves): a contradicted
// tick reads open, and the row carries `_tickKept` so a write puts the host's stored tick back (restoreTicks) rather than saving the read.
// What a surface reads for a tick the list contradicts. A read, never a write: restoreTicks drops it before anything is saved.
const READS_OPEN = Object.freeze({ done: false });
/** withDerivedDone(event) → the same event when no tick is contradicted, else a copy whose contradicted rows read done:false. */
export function withDerivedDone(event) {
  const tl = event && Array.isArray(event.timeline) ? event.timeline : null;
  if (!tl || !tl.some((t) => t && t.done)) return event;
  let any = false;
  const rows = tl.map((t) => { if (shopTickContradicted(event, t)) { any = true; return { ...t, ...READS_OPEN, _tickKept: t }; } return t; });
  return any ? { ...event, timeline: rows } : event;
}
/** restoreTicks(timeline) → the timeline with every `_tickKept` row back to its stored tick (the write side of withDerivedDone). */
export function restoreTicks(timeline) {
  if (!Array.isArray(timeline) || !timeline.some((t) => t && t._tickKept)) return timeline;
  // The kept row IS the stored row (it carries the tick), so nothing is written here: the read is simply dropped.
  return timeline.map((t) => (t && t._tickKept ? { ...t._tickKept, ...Object.fromEntries(Object.entries(t).filter(([k]) => k !== 'done' && k !== '_tickKept')) } : t));
}
