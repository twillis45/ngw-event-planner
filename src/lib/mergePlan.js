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
//   - a map (foodGot, dietCounts, …) merges key by key;
//   - a list of objects merges row by row, field by field — a reply on one
//     device and a name change on the other both stay. A row with an id is
//     matched by its id (rows sharing a repeated id by their order among
//     them; a repeated id whose count differs between the copies is a
//     collision). A row without an id is matched to the base's rows without
//     ids by its whole content first, then by order when as many are left
//     unmatched on both. Matching more than one row by order, or one row both
//     sides changed, is a guess: the result is kept and the list is a
//     collision. Any other row is an addition (kept, once if both sides
//     added it) or a removal (applied only if the other side still has the
//     row as it was). One side's list is never taken whole;
//   - a named list of plain values (SET_LISTS) merges the same way, as a set;
//   - CHECKS: in a check map (CHECK_MAPS) or a checklist step's `done`, two
//     different yes/no answers, neither in the base, keep `true`. An uncheck
//     wins only when it is newer than the check: the check is in the base and
//     the other side left it. Every other yes/no is an ordinary value;
//   - STAMPS (FIRST_STAMPS): two times for one tap keep the earlier one;
//   - PAID AND ESTIMATE ARE ONE UNIT per food item (foodLocked + foodReal): a
//     Paid amount beats an estimate, an estimate never becomes Paid, and two
//     different Paid amounts are the one true conflict — both are kept in
//     `paidConflicts` (resolvePaidConflict answers it), the item counts at its
//     estimate meanwhile (never an older Paid figure), and `conflicts` lists it;
//   - any other value both sides really changed goes to the last writer — this
//     device, whose write is the one arriving now — and is listed in
//     `collisions` (its path) so it can be said, or asked about by a caller
//     whose edit is not known to be the later one. A deletion never beats an
//     edit (also a collision), and neither does a cleared Paid amount. A
//     GUEST'S REPLY (REPLY_FIELDS) both sides changed takes the account's
//     value — it may be the guest's own answer — and is listed in `replies`
//     with both values, so the host is told and can put hers back
//     (keepMyReplies). What each device recomputes (planCompare RECOMPUTED)
//     is never a collision.
// Throws on anything but three copies of one plan: the caller then asks the
// host as before, so a merge error never writes anything.

import { RECOMPUTED, canon } from './planCompare';
import { paidFromTyped } from './shoppingSpent';

/** Maps whose values are checks ("bought", "done"). */
export const CHECK_MAPS = ['foodGot', 'rosDone'];
/** Maps of "when it was tapped": two stamps for one moment keep the first tap. */
export const FIRST_STAMPS = ['rosDoneAt'];
/** Lists of plain values that are sets. */
export const SET_LISTS = ['helperLinkIds', 'briefSharedVendorIds', 'dateOptions'];
/** What a guest's reply writes on her row (lib/guestMerge). */
export const REPLY_FIELDS = ['rsvp', 'meal', 'needs', 'plusOne', 'plusOneMeal', 'plusOneNeeds', 'kids', 'note', 'mailingAddress', 'datePicks'];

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

const isCheck = (path) => (path.length === 2 && CHECK_MAPS.includes(path[0]))
  || (path.length === 3 && path[0] === 'timeline' && path[2] === 'done');
const isReply = (path) => path.length === 3 && path[0] === 'guests' && REPLY_FIELDS.includes(path[2]);
function collide(path, cx) {
  if (RECOMPUTED.includes(path[0])) return;
  const p = path.join('.');
  if (!cx.collisions.includes(p)) cx.collisions.push(p);
}

// ── Lists, row by row ────────────────────────────────────────────────────────
const idOf = (x) => (isObj(x) && x.id != null && x.id !== '' ? String(x.id) : null);
const contentOf = (x) => JSON.stringify(canon(x));
/** One copy's rows: those with an id keyed by id and order among that id; those without, apart. */
function splitRows(list) {
  const n = new Map(); const keyed = []; const loose = [];
  (Array.isArray(list) ? list : []).forEach((x, i) => {
    const id = idOf(x);
    if (id == null) { loose.push({ i, x }); return; }
    const k = n.get(id) || 0; n.set(id, k + 1);
    keyed.push({ i, x, key: '#' + id + '~' + k, seg: id });
  });
  return { keyed, loose, n };
}
/** A side's rows without ids, keyed in the base's frame ('n' + the base row's place among them); `guessed` when more than one was paired by order. */
function matchLoose(bl, sl) {
  const keys = sl.map(() => null);
  const free = bl.map((_, j) => j);
  const cb = bl.map((r) => contentOf(r.x));
  sl.forEach((r, i) => {
    const c = contentOf(r.x); const at = free.findIndex((j) => cb[j] === c);
    if (at >= 0) { keys[i] = 'n' + free[at]; free.splice(at, 1); }
  });
  // An edited row: as many left on both sides, all of them objects.
  const rest = sl.map((_, i) => i).filter((i) => keys[i] == null);
  let guessed = false; const byOrder = [];
  if (rest.length === free.length && rest.every((i) => isObj(sl[i].x)) && free.every((j) => isObj(bl[j].x))) {
    rest.forEach((i, k) => { keys[i] = 'n' + free[k]; byOrder.push(keys[i]); });
    guessed = rest.length > 1;
  }
  const seen = new Map();
  rest.forEach((i) => {
    if (keys[i] != null) return;
    const c = 'v:' + contentOf(sl[i].x); const n = seen.get(c) || 0; seen.set(c, n + 1);
    keys[i] = c + '~' + n;
  });
  return { keys, guessed, byOrder };
}
const listable = (path, lists) => lists.every((l) => l === ABSENT || Array.isArray(l))
  && (lists.every((l) => l === ABSENT || l.every(isObj)) || (path.length === 1 && SET_LISTS.includes(path[0])));

function mergeList(b, m, t, path, cx) {
  const B = splitRows(b); const M = splitRows(m); const T = splitRows(t);
  // A repeated id is matched by order, which is only a guess when the copies hold it a different number of times: said.
  // Rows sharing an id held as often on both sides are matched by order: a
  // guess too, once one of them changed, so the list is said.
  const rowsOf = (C, id) => C.keyed.filter((r) => r.seg === id).map((r) => contentOf(r.x)).join('\n');
  for (const id of new Set([...B.n.keys(), ...M.n.keys(), ...T.n.keys()])) {
    const ns = [B, M, T].map((c) => c.n.get(id) || 0);
    if (Math.max(...ns) > 1 && new Set(ns).size > 1) collide([...path, id], cx);
    else if (ns[0] > 1 && [M, T].some((C) => rowsOf(C, id) !== rowsOf(B, id))) collide(path, cx);
  }
  const segs = new Map();
  const frame = (C, keys) => {
    const rows = C.keyed.map((r) => { segs.set(r.key, r.seg); return [r.key, r.x, r.i]; });
    C.loose.forEach((r, k) => { segs.set(keys[k], keys[k][0] === 'n' ? keys[k].slice(1) : keys[k]); rows.push([keys[k], r.x, r.i]); });
    return rows.sort((x, y) => x[2] - y[2]).map(([k, x]) => [k, x]);
  };
  const kb = new Map(frame(B, B.loose.map((_, j) => 'n' + j)));
  const lm = matchLoose(B.loose, M.loose); const lt = matchLoose(B.loose, T.loose);
  if (lm.guessed || lt.guessed) collide(path, cx);
  const km = frame(M, lm.keys); const kt = frame(T, lt.keys);
  const mm = new Map(km); const tm = new Map(kt);
  // A lone row paired by order is silent only when one side alone changed it.
  for (const k of new Set([...lm.byOrder, ...lt.byOrder])) {
    if (mm.has(k) && tm.has(k) && !same(mm.get(k), kb.get(k)) && !same(tm.get(k), kb.get(k))) collide(path, cx);
  }
  const merged = new Map();
  for (const k of new Set([...mm.keys(), ...tm.keys()])) {
    const v = merge3(kb.has(k) ? kb.get(k) : ABSENT, mm.has(k) ? mm.get(k) : ABSENT, tm.has(k) ? tm.get(k) : ABSENT, [...path, segs.get(k)], cx);
    if (v !== ABSENT) merged.set(k, v);
  }
  // This device's order; a row only the other side has goes after the row it
  // follows there (first, when it leads), and after this device's own
  // additions that follow the same row.
  const order = [...mm.keys()].filter((k) => merged.has(k));
  let prev = null;
  for (const k of tm.keys()) {
    if (!mm.has(k) && merged.has(k)) {
      let i = prev == null ? -1 : order.indexOf(prev);
      while (i + 1 < order.length && !tm.has(order[i + 1]) && !kb.has(order[i + 1])) i++;
      order.splice(i + 1, 0, k);
    }
    if (merged.has(k)) prev = k;
  }
  return order.map((k) => merged.get(k));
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

function merge3(b, m, t, path, cx) {
  if (same(m, t)) return m;
  if (same(b, m)) return t;           // only theirs changed (or deleted)
  if (same(b, t)) return m;           // only mine changed (or deleted)
  // Both really changed it.
  if (isReply(path)) {                // a guest's reply: the account's, and said
    cx.replies.push({ guestId: path[1], field: path[2], mine: m === ABSENT ? null : m, theirs: t === ABSENT ? null : t });
    return t;
  }
  if (m === ABSENT || t === ABSENT) { collide(path, cx); return m === ABSENT ? t : m; }   // an edit beats a deletion
  if (isObj(m) && isObj(t)) return mergeMap(isObj(b) ? b : ABSENT, m, t, path, cx);
  if (listable(path, [b, m, t])) return mergeList(b === ABSENT || !Array.isArray(b) ? [] : b, m, t, path, cx);
  if (path.length === 2 && FIRST_STAMPS.includes(path[0])) return m < t ? m : t;
  if (isCheck(path) && typeof m === 'boolean' && typeof t === 'boolean') return true;   // a check is a check
  collide(path, cx);
  return m;                           // the last writer: this device
}

// ── Paid and estimate: one unit per food item ────────────────────────────────
const PAIR = ['foodLocked', 'foodReal'];
function unitOf(p, id) {
  const a = isObj(p.foodLocked) && has(p.foodLocked, id) ? p.foodLocked[id] : ABSENT;
  const r = isObj(p.foodReal) && has(p.foodReal, id) ? p.foodReal[id] : ABSENT;
  return a === ABSENT && r === ABSENT ? ABSENT : { a, r };
}
const isPaid = (u) => u !== ABSENT && u.r === true && typeof u.a === 'number';

function mergePaid(base, mine, theirs, plan, cx) {
  const conflicts = [];
  if (!PAIR.some((k) => has(mine, k) || has(theirs, k))) return conflicts;
  const ids = new Set();
  for (const p of [mine, theirs]) for (const k of PAIR) if (isObj(p[k])) Object.keys(p[k]).forEach((id) => ids.add(id));
  const locked = {}; const real = {}; const unpaid = [];
  for (const id of ids) {
    const b = unitOf(base, id); const m = unitOf(mine, id); const t = unitOf(theirs, id);
    let u;
    if (same(m, t) || same(b, t)) u = m;
    else if (same(b, m)) u = t;
    else if (isPaid(m) && isPaid(t)) {
      conflicts.push({ kind: 'paid', itemId: id, amounts: [m.a, t.a] });
      u = b !== ABSENT && b.r !== true ? b : ABSENT;   // the estimate, never an older Paid figure
    } else if (isPaid(m) || isPaid(t)) {   // Paid beats an estimate; a cleared or replaced Paid amount is said
      const [paid, other] = isPaid(m) ? [m, t] : [t, m];
      if (other === ABSENT || isPaid(b)) collide(['foodLocked', id], cx);
      u = paid;
    }
    else if (m === ABSENT || t === ABSENT) { collide(['foodLocked', id], cx); u = m === ABSENT ? t : m; }
    else { collide(['foodLocked', id], cx); u = m; }
    if (!isPaid(u) && (isPaid(m) || isPaid(t))) unpaid.push(id);
    if (u === ABSENT) continue;
    if (u.a !== ABSENT) locked[id] = u.a;
    if (u.r !== ABSENT) real[id] = u.r;
  }
  plan.foodLocked = locked;
  plan.foodReal = real;
  // An item back at its estimate keeps no receipt mark.
  if (unpaid.length && isObj(plan.foodPaidFrom)) {
    plan.foodPaidFrom = { ...plan.foodPaidFrom };
    for (const id of unpaid) delete plan.foodPaidFrom[id];
  }
  if (conflicts.length) {
    plan.paidConflicts = { ...(isObj(plan.paidConflicts) ? plan.paidConflicts : {}) };
    for (const c of conflicts) plan.paidConflicts[c.itemId] = { amounts: c.amounts };
  }
  return conflicts;
}

const withoutPair = (p) => { const o = { ...p }; for (const k of PAIR) delete o[k]; return o; };

/**
 * Three-way merge of one plan.
 * @returns {{ plan: object, conflicts: Array<{kind:'paid', itemId:string, amounts:[number, number]}>, collisions: string[], replies: Array<{guestId:string, name:?string, field:string, mine:*, theirs:*}> }}
 *   `amounts` is [this device's, the account's]; `collisions` are the paths
 *   both sides changed (this device's value kept, or an edit kept over a
 *   deletion); `replies` are the guest replies both changed (the account's
 *   value kept; `mine`/`theirs` are null where a side has none).
 */
export function mergePlan(base, mine, theirs) {
  if (!isObj(base) || !isObj(mine) || !isObj(theirs)) throw new Error('mergePlan: three copies of a plan are needed');
  if (mine.id != null && theirs.id != null && String(mine.id) !== String(theirs.id)) throw new Error('mergePlan: two different plans');
  const cx = { collisions: [], replies: [] };
  const merged = merge3(withoutPair(base), withoutPair(mine), withoutPair(theirs), [], cx);
  const plan = isObj(merged) ? { ...merged } : withoutPair(mine);
  const conflicts = mergePaid(base, mine, theirs, plan, cx);
  const guests = Array.isArray(plan.guests) ? plan.guests : [];
  const replies = cx.replies.map((r) => {
    const g = guests.find((x) => idOf(x) === r.guestId);
    return { guestId: r.guestId, name: (g && g.name) || null, field: r.field, mine: r.mine, theirs: r.theirs };
  });
  return { plan, conflicts, collisions: cx.collisions, replies };
}

/**
 * "Use mine" on the replies both devices changed: `patch` puts her values
 * back, except where the reply has changed again since (a newer answer is
 * never overwritten): those are `skipped`.
 */
export function keepMyReplies(event, replies) {
  const skipped = [];
  const guests = (Array.isArray(event && event.guests) ? event.guests : []).map((g) => {
    const mine = (replies || []).filter((r) => r && idOf(g) === r.guestId);
    if (!mine.length) return g;
    const out = { ...g };
    for (const r of mine) {
      if (!same(has(g, r.field) && g[r.field] != null ? g[r.field] : null, r.theirs)) { skipped.push(r); continue; }
      if (r.mine == null) delete out[r.field]; else out[r.field] = r.mine;
    }
    return out;
  });
  return { patch: { guests }, skipped };
}

/** Any price entered on an item settles its two-price ask: the patch, with `paidConflicts` cleared for each item whose price it changes. */
export function settlePaidConflicts(event, patch) {
  const asked = event && isObj(event.paidConflicts) ? event.paidConflicts : null;
  if (!asked || !isObj(patch) || !(has(patch, 'foodLocked') || has(patch, 'foodReal'))) return patch;
  const after = { foodLocked: has(patch, 'foodLocked') ? patch.foodLocked : event.foodLocked, foodReal: has(patch, 'foodReal') ? patch.foodReal : event.foodReal };
  const left = { ...asked };
  for (const id of Object.keys(asked)) if (!same(unitOf(event, id), unitOf(after, id))) delete left[id];
  return Object.keys(left).length === Object.keys(asked).length ? patch : { ...patch, paidConflicts: left };
}

/** "Keep $X" on an item with two Paid amounts: the patch that records it and clears the conflict. */
export function resolvePaidConflict(event, itemId, amount) {
  const ev = event || {};
  const left = { ...(isObj(ev.paidConflicts) ? ev.paidConflicts : {}) };
  delete left[itemId];
  return {
    foodLocked: { ...(ev.foodLocked || {}), [itemId]: amount },
    foodReal: { ...(ev.foodReal || {}), [itemId]: true },
    foodPaidFrom: paidFromTyped(ev, itemId),
    paidConflicts: left,
  };
}
