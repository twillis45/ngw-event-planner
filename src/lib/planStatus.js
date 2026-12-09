// ── A PLAN'S STATUS IN THE LIST (owner, 12/8/2026) ─────────────────────────
// The plan switcher showed names only, so a host with three events had to open
// each one to learn which needed her. Each row now carries the count the plan
// itself shows — the ONE PROGRESS READER (lib/planProgress over phaseProgress),
// worded by planPartsCount, so the list can never say "5 of 7" while the open
// plan says "6 of 7". No ledger yet → no status, rather than a made-up 0 of 0.
import { deriveEventPhaseProgress } from './phaseProgress';
import { planPartsProgress, planPartsCount } from './planProgress';

export function planStatus(event, now, prices) {
  if (!event || typeof event !== 'object') return null;
  let p = null;
  try { p = planPartsProgress(deriveEventPhaseProgress(event, now || new Date(), prices || null)); } catch { p = null; }
  if (!p || !(p.total > 0)) return null;
  const pct = Math.round((p.done / p.total) * 100);
  return { done: p.done, total: p.total, open: p.total - p.done, pct, line: planPartsCount(p) };
}
