// ─── partOwners — whose part is it (concepts C10 and C11, owner 12/8/2026) ───
//
// A part of the plan (Food, Guests & invite, Space…) is not a record of its
// own: it is the checklist steps whose declared target lands on that part's
// door (lib/taskRoute.stepRoute → lib/routeResolver.resolveRoute — the same
// route a step's button follows). So "Jordan has Food" means every OPEN Food
// step names Jordan as its owner, and handing a part off is setting the owner
// on those open steps. Nothing new is stored; done steps keep who did them.
//
// An unowned step is the host's ("You"). A part with open steps owned by more
// than one person is "shared" and shows no single name.

import { stepRoute } from './taskRoute';
import { resolveRoute } from './routeResolver';

const kindOf = (event, row) => {
  try {
    const r = resolveRoute(stepRoute(event, row && row.id));
    if (!r || !r.kind) return null;
    return r.kind === 'stage:day' ? 'day' : r.kind;
  } catch { return null; }
};

const isDone = (row) => !!(row && (row.done || row.completed || row.status === 'done'));
const nameOf = (row) => String((row && row.owner) || '').trim();

/** The vendor avatar's letters, on Hiring and on the card: the first letter of the first two words. */
export const vendorInitials = (name) => String(name || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => [...w][0]).join('').toUpperCase();
export function initialsOf(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '';
  return (parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * partOwners(event) → { [kind]: { open, done, owner: name|''|null, shared: bool } }
 *   owner '' = the host's (no one named); null = no open steps; shared = several names.
 */
export function partOwners(event) {
  const rows = Array.isArray(event && event.timeline) ? event.timeline : [];
  const out = {};
  for (const row of rows) {
    const k = kindOf(event, row);
    if (!k) continue;
    const p = out[k] || (out[k] = { open: 0, done: 0, names: new Set() });
    if (isDone(row)) { p.done += 1; continue; }
    p.open += 1;
    p.names.add(nameOf(row));
  }
  const res = {};
  for (const [k, p] of Object.entries(out)) {
    const names = [...p.names];
    res[k] = { open: p.open, done: p.done, owner: p.open === 0 ? null : (names.length === 1 ? names[0] : null), shared: names.length > 1 };
  }
  return res;
}

/** Everyone named on any step, in the order they first appear. */
export function peopleOnPlan(event) {
  const seen = new Set(); const out = [];
  for (const row of (Array.isArray(event && event.timeline) ? event.timeline : [])) {
    const n = nameOf(row);
    if (n && !seen.has(n.toLowerCase())) { seen.add(n.toLowerCase()); out.push(n); }
  }
  return out;
}

/**
 * withOwner(row, name) → the row with a new owner. THE one writer of a step's owner: a guestId on the row names the PREVIOUS
 * person (it beats the name in lib/helperResponsibility), so changing the owner drops it. (review HP M1, 12/25/2026)
 */
export function withOwner(row, name) {
  const { guestId, ...rest } = row || {};
  return { ...rest, owner: String(name || '').trim() };
}

/**
 * handOffPart(event, kind, name) → { timeline, count } | null
 * Every OPEN step of that part gets `name` as its owner ('' gives it back to
 * the host). Done steps are untouched. null when the part has no open steps.
 */
export function handOffPart(event, kind, name) {
  const rows = Array.isArray(event && event.timeline) ? event.timeline : [];
  const who = String(name || '').trim();
  let count = 0;
  const timeline = rows.map((row) => {
    if (isDone(row) || kindOf(event, row) !== kind) return row;
    if (nameOf(row) === who) return row;
    count += 1;
    return withOwner(row, who);
  });
  const any = rows.some((row) => !isDone(row) && kindOf(event, row) === kind);
  return any ? { timeline, count } : null;
}

/** The text she sends from her own phone — nothing is sent by the app. */
export function handOffText(event, label, name, openCount) {
  const plan = String((event && event.name) || 'the plan').trim();
  const steps = openCount === 1 ? '1 step' : `${openCount} steps`;
  return `${name ? name + ' — ' : ''}${label} for ${plan} is yours now: ${steps}, each with what to do. Open the plan to see them.`;
}
