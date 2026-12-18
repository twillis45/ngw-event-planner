// ─── WHAT THE HOST IS WAITING ON (Space, seats & helpers, Option 2 "People and things") ──────────────────────────────
// One list, counted from data the app already holds and nothing else: a helper who has not confirmed (one row per PERSON, the
// owner's 12/16 rule), a borrowed item not back, and ONE row for the supplies still needed. "Confirmed" is the host's own word
// (event.helperConfirmed, written by the shell's one writer), so a confirmed helper is "done" here, never "they confirmed in-app".
// PURE. jobs = deriveHelperResponsibilities().responsibilities; borrowed = borrowedList(); supplies = [{ name, remaining }].
import { helperPeople } from './helperResponsibility';

const cap = (t) => { const x = String(t || ''); return x ? x[0].toUpperCase() + x.slice(1) : x; };
// "Plates", "Plates and forks", "Plates, coffee mugs and 3 more": the first two by name, the rest as a count.
const suppliesLine = (names) => (names.length <= 1 ? cap(names[0] || '')
  : names.length === 2 ? cap(names[0]) + ' and ' + names[1]
    : cap(names[0]) + ', ' + names[1] + ' and ' + (names.length - 2) + ' more');

export function spaceWaiting({ jobs, borrowed, supplies } = {}) {
  const people = helperPeople(jobs);
  const wait = people.filter((p) => p.open.length > 0);
  const helpers = wait.map((p) => ({ id: p.id, name: p.name, sub: p.open.map((i) => i.label).join(', '), ids: p.open.map((i) => i.itemId) }));
  // Done and undoable: only the jobs the host marked confirmed (a job that was brought is past undoing here).
  const done = people.map((p) => ({ id: p.id, name: p.name, ids: p.items.filter((i) => i.status === 'confirmed').map((i) => i.itemId), any: p.items.some((i) => i.status === 'confirmed' || i.status === 'handled') }))
    .filter((p) => p.any && !wait.some((w) => w.id === p.id));
  const rows = (borrowed && borrowed.rows) || [];
  const left = (supplies || []).filter((s) => s && s.remaining > 0);
  const open = helpers.length + rows.filter((r) => !r.returned).length + (left.length ? 1 : 0);
  return {
    helpers,
    borrowed: rows.filter((r) => !r.returned),
    supplies: left.length ? { count: left.length, sub: suppliesLine(left.map((s) => s.name)) } : null,
    done: { helpers: done.filter((p) => p.ids.length), borrowed: rows.filter((r) => r.returned) },
    open,
    tracked: people.length + rows.length + (supplies || []).length,
  };
}
