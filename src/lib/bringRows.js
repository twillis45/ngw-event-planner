// ─── WHAT TO BRING, ONE ROW AT A TIME (Wave 2 group B, spec §4 B2) ──────────
// The Space sheet's "What to bring" rows worked out each item's need, what the
// host already has and what is still to get inline. The Space part page reads
// the same numbers, so both now come from here (one formula, UX_11 rule 12).
//
// `capacity` is playbookCapacity(event), the shell's own memo. The need is the
// item's quantity; once the host said how many she has, capacityQty holds the
// remainder, so the true need is that remainder plus what she has.

/** One What-to-bring item as the sheet shows it. */
export function bringRowFor(event, it) {
  const ev = event || {};
  const key = it && it.key;
  const ov = ev.capacityQty && ev.capacityQty[key];
  const had = ev.capacityHave && ev.capacityHave[key];
  const raw = (had != null && ov != null) ? ov + (had || 0) : it && it.qty;
  const need = Math.ceil(Number(raw) || 0);
  const have = Math.min(need, had || 0);
  const left = Math.max(0, need - have);
  const helper = String((ev.capacityHelpers && ev.capacityHelpers[key]) || '').trim();
  // A named helper's line is covered only once she confirms (owner ruling on
  // D7, 12/5/2026): playbookCapacity reads her answer through the one seam.
  // Covered, nothing is left to get; named but not confirmed, it still is.
  const covered = !!(it && it.covered);
  return {
    key,
    label: String((it && (it.short || it.item)) || ''),
    verb: (it && it.verb) || '',
    need,
    have,
    remaining: covered ? 0 : left,
    helper,
    // What the named helper brings: what's left after what she has.
    helperBrings: it && it.helperStatus ? left : 0,
    covered,
    costLow: Number(it && it.costLow) || 0,
    costHigh: Number(it && it.costHigh) || 0,
  };
}

/** Every item still on the list (skipped ones aside), in the playbook's order. */
export function bringRows(event, capacity) {
  return ((capacity && capacity.items) || []).filter((it) => it && !it.skipped).map((it) => bringRowFor(event, it));
}

// ── SKIP A RENTAL, AND BRING IT BACK (owner live check D8, 12/5/2026) ───────
// A skipped line leaves every total (playbookCapacity) but stays listed, in
// gray, with a tap to bring it back: the part page and the Space sheet read
// the same list here, and the one writer below is the only way either writes.

/** The skipped items, in the playbook's order, as the rows show them. */
export function skippedBringRows(event, capacity) {
  return ((capacity && capacity.items) || []).filter((it) => it && it.skipped).map((it) => bringRowFor(event, it));
}

/** The patch that skips (`skip` true) or brings back one What-to-bring line. */
export function bringSkipPatch(event, key, skip) {
  const cur = (event && event.capacitySkip && typeof event.capacitySkip === 'object') ? event.capacitySkip : {};
  const next = { ...cur };
  if (skip) next[key] = true; else delete next[key];
  return { capacitySkip: next };
}
