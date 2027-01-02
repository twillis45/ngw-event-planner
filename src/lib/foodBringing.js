// ─── WHO BRINGS EACH DISH: THE ONE RECORD, ITS MIGRATION, AND WHERE THE SPREAD OPENS ──
//
// Owner, live iPad, 11/21/2026, on a Thanksgiving where friends bring sides:
// "Items need place to assign helpers and linked to other places that reference
// the same in app. Bringing doesn't update when the other screens update the
// assigned bringing information. Single sources not duplicative sources."
//
// Measured before this file: the same dish read as "skipped — tap to restore"
// on Shop (a pre-#220 skip standing in for "a friend brings it"), as a "Your
// friends" chip beside "skip it" on Shop, and as "friends are bringing" on
// Bringing. A name went to `foodOwner` from Bringing, to `foodAdd[].owner` from
// the add-a-dish form, and the helper engine read only the second.
//
// THE RECORD is `event.foodOwner[dishId]` (see foodOwnerMap in ./playbooks):
// a name, `false` ("I'll make it myself"), or absent (the playbook default).
// `foodSkip` stays its own fact: the dish is not being served.
import { playbookFoodPlan, foodOwnerMap, isNamedBringer } from './playbooks';
import { ownersPatch } from './whoBrings';

/** The dishes someone else is carrying and that are being served. A part of a
 *  dish (`partOf`: the mash's butter) goes with its dish and is not asked for
 *  on its own (owner ruling 11/23/2026, split shopping lines). Nobody is asked
 *  for a row everyone brings their own of (owner, 12/30/2026). A part whose dish
 *  the table's diet set aside stands alone, so it is asked for by name. */
export function bringingRows(plan) {
  return ((plan && plan.list) || []).filter((i) => i && i.broughtByCommunity && !i.everyoneBrings && !i.skipped && (!i.partOf || i.standsAlone));
}

/** Bring back a skipped row. A part follows its dish, so a part of a dish SHE
 *  skipped clears her skip on the dish too. Only the row she tapped records her
 *  yes (false) where the table's diet would set it aside again: her cheese is
 *  never a yes to the charcuterie, so that dish stays aside. Returns the patch
 *  and the row the message names: one that is back. */
export function restoreLine(event, plan, row) {
  const foodSkip = { ...((event && event.foodSkip) || {}) };
  const dish = row.partOf && foodSkip[row.partOf] ? ((plan && plan.list) || []).find((x) => x && x.id === row.partOf) : null;
  if (dish) delete foodSkip[dish.id];
  delete foodSkip[row.id];
  if (row.addBack) foodSkip[row.id] = false;
  return { patch: { foodSkip }, line: dish && !dish.addBack ? dish : row };
}

/** The rows nobody is named for because each guest brings their own, in one line. */
export function everyoneBringsLine(plan) {
  const names = ((plan && plan.list) || []).filter((i) => i && i.everyoneBrings && !i.skipped && (!i.partOf || i.standsAlone))
    .map((i) => i.short || i.item);
  return names.length ? `Everyone brings their own: ${names.join(', ')}.` : '';
}

/** "N of M named" for the Bringing bar and the Plan row. */
export function bringingTally(plan) {
  const rows = bringingRows(plan);
  return { named: rows.filter((r) => r.broughtBy).length, total: rows.length };
}

// ── THE MIGRATION (on load; idempotent; returns a patch or null) ─────────────
//  1. A host-added dish's `owner` moves into `foodOwner` (the add-a-dish form
//     writes there now). A record already in foodOwner wins.
//  2. A skip on a dish the playbook already has guests bringing meant
//     "brought": before #220 a skip was the only way to take a friend's side
//     off the host's list. It is removed, so the dish reads as brought.
//     A skip with an explicit foodOwner entry is the host's own later choice
//     ("Not serving it" writes `false` beside the skip) and is left alone.
// No version flag is needed: after one pass neither condition holds, and
// every write made since this shipped leaves a foodOwner entry beside a skip.
export function migrateBringing(event) {
  if (!event || typeof event !== 'object') return null;
  const owner0 = foodOwnerMap(event);
  const owner = { ...owner0 };
  const patch = {};

  const adds = Array.isArray(event.foodAdd) ? event.foodAdd : null;
  if (adds && adds.some((a) => a && typeof a === 'object' && 'owner' in a)) {
    patch.foodAdd = adds.map((a) => {
      if (!a || typeof a !== 'object' || !('owner' in a)) return a;
      const { owner: name, ...rest } = a;
      if (a.id && !(a.id in owner) && isNamedBringer(name)) owner[a.id] = String(name).trim();
      return rest;
    });
  }

  const skip = (event.foodSkip && typeof event.foodSkip === 'object') ? event.foodSkip : {};
  const candidates = Object.keys(skip).filter((k) => skip[k] && !(k in owner));
  if (candidates.length) {
    let plan = null;
    try { plan = playbookFoodPlan({ ...event, foodSkip: {}, ...ownersPatch(owner) }); } catch { plan = null; }
    const byDefault = new Set(((plan && plan.list) || [])
      .filter((i) => i && i.broughtByCommunity && !i.added).map((i) => i.id));
    const meantBrought = candidates.filter((k) => byDefault.has(k));
    if (meantBrought.length) {
      const next = { ...skip };
      for (const k of meantBrought) delete next[k];
      patch.foodSkip = next;
    }
  }

  if (Object.keys(owner).length !== Object.keys(owner0).length) Object.assign(patch, ownersPatch(owner));
  return Object.keys(patch).length ? patch : null;
}

// ── WHICH SECTION THE SPREAD OPENS ON: retired here (ruling 12/2/2026). The
// door now follows the food path's lit step, one reader with the food page:
// lib/partPaths foodDoorKind (who brings what before shopping).
