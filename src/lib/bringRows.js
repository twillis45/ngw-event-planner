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
  const remaining = Math.max(0, need - have);
  const helper = String((ev.capacityHelpers && ev.capacityHelpers[key]) || '');
  return {
    key,
    label: String((it && (it.short || it.item)) || ''),
    verb: (it && it.verb) || '',
    need,
    have,
    remaining,
    helper,
    costLow: Number(it && it.costLow) || 0,
    costHigh: Number(it && it.costHigh) || 0,
    added: !!(it && it.added),
  };
}

/** Every item still on the list (skipped ones aside), in the playbook's order. */
export function bringRows(event, capacity) {
  return ((capacity && capacity.items) || []).filter((it) => it && !it.skipped).map((it) => bringRowFor(event, it));
}
