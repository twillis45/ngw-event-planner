// ─── WHAT THE HOST IS WAITING ON (Space & seats, Option 2 "People and things"; helpers moved to their own screen, 12/19/2026) ──────────────────────────────
// One list, counted from data the app already holds and nothing else: a borrowed item not back and ONE row for the supplies still needed.
// Who is helping, and whether they confirmed, is the Helpers screen's (lib/helperResponsibility helperStandings), not this list's.
// PURE. borrowed = borrowedList(); supplies = [{ name, remaining }].

const cap = (t) => { const x = String(t || ''); return x ? x[0].toUpperCase() + x.slice(1) : x; };
// "Plates", "Plates and forks", "Plates, coffee mugs and 3 more": the first two by name, the rest as a count.
const suppliesLine = (names) => (names.length <= 1 ? cap(names[0] || '')
  : names.length === 2 ? cap(names[0]) + ' and ' + names[1]
    : cap(names[0]) + ', ' + names[1] + ' and ' + (names.length - 2) + ' more');

export function spaceWaiting({ borrowed, supplies } = {}) {
  const rows = (borrowed && borrowed.rows) || [];
  const left = (supplies || []).filter((s) => s && s.remaining > 0);
  const open = rows.filter((r) => !r.returned).length + (left.length ? 1 : 0);
  return {
    borrowed: rows.filter((r) => !r.returned),
    supplies: left.length ? { count: left.length, sub: suppliesLine(left.map((s) => s.name)) } : null,
    done: { borrowed: rows.filter((r) => r.returned) },
    open,
    tracked: rows.length + (supplies || []).length,
  };
}
