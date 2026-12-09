// ── A PLAN'S STATUS IN THE LIST (owner, 12/8/2026) ─────────────────────────
// The plan switcher showed names only, so a host with three events had to open
// each one to learn which needed her. Each row now carries the same count the
// plan itself shows ("N of M handled", lib/taskEngine checklistProgress) — one
// number everywhere, read from the decisions engine's checklist, never a second
// tally. No checklist yet → no status, rather than a made-up 0 of 0.
import { checklistProgress } from './taskEngine';

export function planStatus(event) {
  let p = null;
  try { p = checklistProgress(event); } catch { p = null; }
  if (!p || !(p.total > 0)) return null;
  const pct = Math.round((p.done / p.total) * 100);
  const line = p.open === 0 ? `All ${p.total} handled` : `${p.done} of ${p.total} handled`;
  return { done: p.done, total: p.total, open: p.open, pct, line };
}
