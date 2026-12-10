/**
 * WHAT KIND (owner 12/10/2026, "Chicken — what kind?"; "make sure all is systematic").
 * The playbook names the kind in the item ("Chicken (legs/thighs/quarters)") and the
 * short name drops it. One reader, so the row, the item and the text to a helper all
 * say it the same way: "legs, thighs or quarters". Only what the playbook wrote.
 */
export function itemKind(it) {
  const full = String((it && it.item) || ''), shown = String((it && (it.short || it.name)) || '');
  const m = full.match(/\(([^)]{2,40})\)\s*$/);
  if (!m || shown.includes('(') || shown.toLowerCase().includes(m[1].toLowerCase())) return '';
  const bits = m[1].split('/').map((x) => x.trim()).filter(Boolean);
  return bits.length > 1 ? bits.slice(0, -1).join(', ') + ' or ' + bits[bits.length - 1] : bits[0] || '';
}
