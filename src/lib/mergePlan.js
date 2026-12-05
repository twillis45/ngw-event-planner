// ─── TWO DEVICES, ONE PLAN: CHANGES COMBINE PER ITEM (owner decision 7, 12/5/2026) ─
// Pure. The ONE merge of two copies of a plan (docs/architecture/PER_ITEM_MERGE.md).
// A refused save used to ask "Keep mine" / "Use the newer version" for the
// whole plan, and foodGot is one map, so either choice dropped one person's
// checks. This merges three copies instead:
//   base    the account's version this device's edit was made on
//   mine    this device's copy (the write that was refused)
//   theirs  the account's copy now
// The rules, applied at every level of the plan:
//   - a part only one side changed takes that side's change (a deletion too);
//   - a map (foodGot, foodLocked, dietCounts, …) merges key by key;
//   - a list whose every entry has a unique `id` (guests, vendors, …) merges
//     entry by entry, each entry key by key: a reply on one device and a name
//     change on the other both stay; an entry removed on one side and edited
//     on the other is kept;
//   - a check is a check: two different yes/no answers inside a map, neither
//     in the base, keep `true`. An uncheck wins only when it is newer than the
//     check, which is when the check is in the base and the other side left it;
//   - any other part both sides really changed goes to the last writer — this
//     device, whose write is the one arriving now — and is listed in
//     `collisions` (its path), so a caller whose edit is NOT known to be the
//     later one (a queued offline edit) can ask instead. A deletion never beats
//     an edit. What each device recomputes for itself (planCompare RECOMPUTED)
//     is never a collision;
//   - two different Paid amounts on one item (foodLocked with foodReal true on
//     both sides) is the one true conflict: both amounts are kept in
//     `paidConflicts`, the item goes back to what it counted before either
//     (the estimate), and `conflicts` lists it for the per-item ask.
// Throws on anything but three copies of one plan: the caller then asks the
// host as before, so a merge error never writes anything.

import { RECOMPUTED } from './planCompare';

const ABSENT = Symbol('absent');
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const has = (o, k) => isObj(o) && Object.prototype.hasOwnProperty.call(o, k);
const at = (o, k) => (has(o, k) ? o[k] : ABSENT);

function same(a, b) {
  if (a === b) return true;
  if (a === ABSENT || b === ABSENT) return false;
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => same(x, b[i]));
  if (isObj(a)) {
    if (!isObj(b)) return false;
    const ka = Object.keys(a).filter((k) => a[k] !== undefined);
    const kb = Object.keys(b).filter((k) => b[k] !== undefined);
    return ka.length === kb.length && ka.every((k) => has(b, k) && same(a[k], b[k]));
  }
  return Number.isNaN(a) && Number.isNaN(b);
}

const idKey = (x) => (isObj(x) && x.id != null && x.id !== '' ? String(x.id) : null);
/** A list merged entry by entry: every entry has an id, and no id repeats. */
function byId(list) {
  if (!Array.isArray(list)) return null;
  const m = new Map();
  for (const x of list) {
    const k = idKey(x);
    if (k == null || m.has(k)) return null;
    m.set(k, x);
  }
  return m;
}

function mergeMap(b, m, t, path, cx) {
  const out = {};
  const keys = [...Object.keys(m), ...Object.keys(t).filter((k) => !has(m, k))];
  for (const k of keys) {
    const v = merge3(at(b, k), at(m, k), at(t, k), [...path, k], cx);
    if (v !== ABSENT) out[k] = v;
  }
  return out;
}

function mergeList(b, m, t, path, cx) {
  const bm = (b === ABSENT ? new Map() : byId(b)) || new Map();
  const mm = byId(m); const tm = byId(t);
  const merged = new Map();
  for (const k of new Set([...mm.keys(), ...tm.keys()])) {
    const v = merge3(bm.has(k) ? bm.get(k) : ABSENT, mm.has(k) ? mm.get(k) : ABSENT, tm.has(k) ? tm.get(k) : ABSENT, [...path, k], cx);
    if (v !== ABSENT) merged.set(k, v);
  }
  // This device's order; an entry only the other side has goes after the entry
  // it follows there (first, when it leads), and after this device's own
  // additions that follow the same entry.
  const order = [...mm.keys()].filter((k) => merged.has(k));
  let prev = null;
  for (const k of tm.keys()) {
    if (!mm.has(k) && merged.has(k)) {
      let i = prev == null ? -1 : order.indexOf(prev);
      while (i + 1 < order.length && !tm.has(order[i + 1]) && !bm.has(order[i + 1])) i++;
      order.splice(i + 1, 0, k);
    }
    if (merged.has(k)) prev = k;
  }
  return order.map((k) => merged.get(k));
}

function merge3(b, m, t, path, cx) {
  if (same(m, t)) return m;
  if (same(b, m)) return t;           // only theirs changed (or deleted)
  if (same(b, t)) return m;           // only mine changed (or deleted)
  // Both really changed it.
  if (m === ABSENT) return t;         // a deletion never beats an edit
  if (t === ABSENT) return m;
  if (isObj(m) && isObj(t)) return mergeMap(isObj(b) ? b : ABSENT, m, t, path, cx);
  if (byId(m) && byId(t) && (b === ABSENT || !Array.isArray(b) || byId(b))) return mergeList(b, m, t, path, cx);
  if (path.length > 0 && typeof m === 'boolean' && typeof t === 'boolean') return true;   // a check is a check
  if (!RECOMPUTED.includes(path[0])) cx.collisions.push(path.join('.'));
  return m;                           // the last writer: this device
}

// The one true conflict: two different Paid amounts on one item.
function paidConflicts(base, mine, theirs, out) {
  const conflicts = [];
  const amt = (p, id) => (isObj(p.foodLocked) ? p.foodLocked[id] : undefined);
  const real = (p, id) => isObj(p.foodReal) && p.foodReal[id] === true;
  const ids = new Set([...Object.keys(isObj(mine.foodLocked) ? mine.foodLocked : {}), ...Object.keys(isObj(theirs.foodLocked) ? theirs.foodLocked : {})]);
  for (const id of ids) {
    const a = amt(mine, id); const c = amt(theirs, id);
    if (!real(mine, id) || !real(theirs, id) || typeof a !== 'number' || typeof c !== 'number' || a === c) continue;
    const was = amt(base, id);
    if (real(base, id) && (was === a || was === c)) continue;   // only one side typed a new amount
    conflicts.push({ kind: 'paid', itemId: id, amounts: [a, c] });
    // Back to what it counted before either amount: the estimate.
    out.foodLocked = { ...(out.foodLocked || {}) };
    out.foodReal = { ...(out.foodReal || {}) };
    if (has(base.foodLocked, id)) out.foodLocked[id] = base.foodLocked[id]; else delete out.foodLocked[id];
    if (has(base.foodReal, id)) out.foodReal[id] = base.foodReal[id]; else delete out.foodReal[id];
    out.paidConflicts = { ...(isObj(out.paidConflicts) ? out.paidConflicts : {}), [id]: { amounts: [a, c] } };
  }
  return conflicts;
}

/**
 * Three-way merge of one plan.
 * @returns {{ plan: object, conflicts: Array<{kind:'paid', itemId:string, amounts:[number, number]}>, collisions: string[] }}
 *   `amounts` is [this device's, the account's]; `collisions` are the paths
 *   both sides changed that went to this device.
 */
export function mergePlan(base, mine, theirs) {
  if (!isObj(base) || !isObj(mine) || !isObj(theirs)) throw new Error('mergePlan: three copies of a plan are needed');
  if (mine.id != null && theirs.id != null && String(mine.id) !== String(theirs.id)) throw new Error('mergePlan: two different plans');
  const cx = { collisions: [] };
  const merged = merge3(base, mine, theirs, [], cx);
  const plan = isObj(merged) ? { ...merged } : { ...mine };
  const conflicts = paidConflicts(base, mine, theirs, plan);
  // A Paid conflict is kept as a conflict, not as this device's amount.
  const paid = new Set(conflicts.map((c) => 'foodLocked.' + c.itemId));
  return { plan, conflicts, collisions: cx.collisions.filter((p) => !paid.has(p)) };
}
