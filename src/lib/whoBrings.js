// ─── WHO BRINGS IT: ONE READER, ONE WRITER (owner, 12/30/2026) ──────────────
// "It needs to be systematic, these choices affect budget, money, helpers."
//
// Two records, both unchanged: `event.foodOwner[row id]` for the whole shopping
// list (food, dessert, drinks, ice, supplies) and `event.capacityHelpers[key]`
// for gear. THIS is the only file that saves a name to either (the guard is
// lib/__tests__/whoBringsIsTheOneWriter.test.js). Every writer returns a patch,
// so the screen keeps its own message and Undo.
import { foodOwnerMap, getPlaybook } from './playbooks';
import { settleClaim } from './statusBasis';

/** The caterer's line is a purchase, never something a guest brings. */
export const CATERING_LINE_ID = 'fa-catering';

/**
 * May someone be named for this shopping-list row? A part goes with its dish
 * (owner, 11/23/2026), so it is not asked for alone unless the table's diet
 * set its dish aside (`standsAlone`). A playbook marked
 * `noFoodHandOff` (work events, owner 12/30/2026) hides it for food and drinks.
 */
export function canBeNamed(event, row) {
  if (!row || row.skipped || (row.partOf && !row.standsAlone) || row.everyoneBrings || row.id === CATERING_LINE_ID) return false;
  if (row.group !== 'Supplies') {
    const pb = getPlaybook(event && event.type);
    if (pb && pb.noFoodHandOff) return false;
  }
  return true;
}

/** Her own rows that can be handed to someone. */
export function handOffRows(event, plan) {
  // A bought row is done: there is nothing left to hand off.
  const got = (event && event.foodGot) || {};
  return ((plan && plan.list) || []).filter((r) => canBeNamed(event, r) && !r.broughtByCommunity && !r.hostTakes && !got[r.id]);
}

/** Every row on the list and on What to bring that carries a name. */
export function namedRows(event, plan, capacity) {
  const out = [];
  for (const r of (plan && plan.list) || []) {
    if (r && !r.skipped && r.broughtBy) out.push({ id: r.id, kind: 'food', label: r.short || r.item, by: r.broughtBy });
  }
  const gear = (event && event.capacityHelpers && typeof event.capacityHelpers === 'object') ? event.capacityHelpers : {};
  for (const it of (capacity && capacity.items) || []) {
    const by = it && !it.skipped ? String(gear[it.key] || '').trim() : '';
    if (by) out.push({ id: it.key, kind: 'gear', label: it.short || it.item, by });
  }
  return out;
}

// ── THE WRITERS ──────────────────────────────────────────────────────────────
/** The whole record replaced (the load-time migration). */
export const ownersPatch = (map) => ({ foodOwner: map });

/** `value`: a name, `false` ("I'll make it myself"), or '' to clear. */
function setOwner(event, ids, value) {
  const next = { ...foodOwnerMap(event) };
  for (const id of ids) {
    if (value === false || value) next[id] = value; else delete next[id];
  }
  return ownersPatch(next);
}
export const nameFoodPatch = (event, id, name) => setOwner(event, [id], String(name || '').trim());
export const nameFoodsPatch = (event, ids, name) => setOwner(event, ids, String(name || '').trim());
export const takeMyselfPatch = (event, id) => setOwner(event, [id], false);
/** Back to the playbook's own answer. */
export const handBackPatch = (event, id) => setOwner(event, [id], '');
/** Off the menu: `false` beside the skip, so it never reads as "a friend brings it". */
export const notServingPatch = (event, id) => ({
  ...takeMyselfPatch(event, id),
  ...settleClaim(event, 'shopSkip:' + id, true, 'host_claim'),
});
export const nameGearPatch = (event, key, name) => ({
  capacityHelpers: { ...((event && event.capacityHelpers) || {}), [key]: name },
});
