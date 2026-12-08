// ─── HOW MANY PARTS OF THE PLAN ARE HANDLED: ONE READER (six root causes, 3) ─
//
// Thanksgiving walkthrough P1-3 (11/23/2026): one screen said "6 of 7" on the
// strip, "4 handled" on the what's-counted line (the recommendation
// lifecycle's own count of a different unit) and listed six parts "handled".
// Every surface that says how much of the plan is handled now reads this: the
// strip, the hairline, the calm pole, the what's-counted panel, the tall
// iPad's ribbon (eventOrientation.planRibbon), the menu's readiness line.
//
// The ledger is phaseProgress (deriveEventPhaseProgress → phaseCues): its
// items are the parts, `handled` is each part's verdict.

// ─── ONE PLACE, ONE PART (owner, 12/6/2026: "two tabs for one place") ─────────
// The ledger asks about the place twice: `location` (the town, the venue named)
// and `venueaddress` (the street someone can find). To a host they are one
// thing, Where, and two chips for it cost a tab on the tall iPad's ribbon and
// padded the count. The ledger keeps both items (each has its own ask, route and
// priority, and the cue picker reads them); every COUNT and every ribbon reads
// the parts below, where the address folds into the place. A part is handled
// only when all of its items are, and when it is open it carries the first open
// item's ask, the place before the address.
export const PART_FOLDS = Object.freeze({ venueaddress: 'location' });
/** The part an id counts under: `venueaddress` is `location`; every other id is its own. */
export const partIdOf = (id) => PART_FOLDS[id] || id;
/** The ledger's items as parts: the same items with a folded id merged into the part that holds it. */
export function foldedParts(items) {
  const out = [];
  for (const it of (Array.isArray(items) ? items : []).filter(Boolean)) {
    const id = partIdOf(it.id);
    const at = out.findIndex((p) => p.id === id);
    if (at < 0) { out.push({ ...it, id }); continue; }
    if (out[at].handled && !it.handled) out[at] = { ...it, id };
  }
  return out;
}

/**
 * planPartsProgress(phaseCues) → { parts:[{ id, label, handled, route, cueLabel, why }],
 *   done, total, allHandled } — or null when there is no ledger.
 */
export function planPartsProgress(phaseCues) {
  const items = foldedParts(phaseCues && phaseCues.items);
  if (!items.length) return null;
  const parts = items.map((it) => ({
    id: it.id, label: it.label || it.id, handled: !!it.handled,
    route: it.route || null, cueLabel: it.cueLabel || null,
    // Why an open part is open (phaseProgress `why`); null when handled.
    why: it.handled ? null : (it.why || null),
  }));
  const done = parts.filter((p) => p.handled).length;
  return { parts, done, total: parts.length, allHandled: done === parts.length };
}

/** "6 of 7 parts of your plan handled" / "All 7 parts of your plan handled". */
export function planPartsLine(progress) {
  if (!progress || !progress.total) return null;
  const n = progress.total;
  return progress.allHandled
    ? `All ${n} part${n === 1 ? '' : 's'} of your plan handled`
    : `${progress.done} of ${n} part${n === 1 ? '' : 's'} of your plan handled`;
}

/**
 * The count, worded once (owner notes 12/5/2026, D11): "All 6 handled" when
 * every part is, else "3 of 6 handled". `noun` names the unit where the line
 * stands alone ("plan parts"). The ribbon, the strip and the hairline read it,
 * so no width says "6 of 6" while another says "All 6".
 */
export function planPartsCount(progress, noun = '') {
  if (!progress || !progress.total) return '';
  const n = noun ? ' ' + noun : '';
  return progress.done >= progress.total
    ? `All ${progress.total}${n} handled`
    : `${progress.done} of ${progress.total}${n} handled`;
}
