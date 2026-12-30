// ─── THE JOBS NOBODY HAS YET (WHO-GOT-IT.md §3, owner approved 12/28/2026) ───────────────────────────────────────
// What "What they've got" offers, in its order: food nobody has, gear still to get, checklist steps that are still the host's, soonest first.
// Only things already in the plan; shopping-list lines stay out. PURE: the shell hands in the food plan and capacity it already holds.
// giveJobPatch writes each job where it already lives, so both sides read the same record.
import { bringingRows } from './foodBringing';
import { bringRows } from './bringRows';
import { foodOwnerMap } from './playbooks';
import { isHostName } from './hostNameFor';
import { stepIsDone } from './taskEngine';
import { withOwner } from './partOwners';

const dishName = (i) => String(i.short || i.item || '').replace(/\s+ingredients$/i, '');

export function openJobs(event, { foodPlan = null, capacity = null } = {}) {
  const ev = event || {};
  const food = bringingRows(foodPlan).filter((i) => !i.broughtBy).map((i) => ({ kind: 'food', id: i.id, label: dishName(i) }));
  const gear = bringRows(ev, capacity).filter((r) => r.remaining > 0 && !r.helper).map((r) => ({ kind: 'gear', id: r.key, label: r.label, count: r.remaining }));
  const steps = (Array.isArray(ev.timeline) ? ev.timeline : [])
    .filter((t) => t && t.id && t.task && !t.retired && !stepIsDone(ev, t) && (!String(t.owner || '').trim() || isHostName(t.owner, ev)))
    .slice().sort((a, b) => (Number(b.leadDays) || 0) - (Number(a.leadDays) || 0))
    .map((t) => ({ kind: 'step', id: t.id, label: t.task }));
  return { food, gear, steps };
}

/** The patch that puts `name` on the job (a picked guest's id rides on a step, so two guests with one name stay two people). */
export function giveJobPatch(event, job, name, guestId) {
  const ev = event || {};
  if (job.kind === 'food') return { foodOwner: { ...foodOwnerMap(ev), [job.id]: name } };
  if (job.kind === 'gear') return { capacityHelpers: { ...(ev.capacityHelpers || {}), [job.id]: name } };
  return { timeline: (ev.timeline || []).map((t) => (t && t.id === job.id ? { ...withOwner(t, name), ...(guestId ? { guestId } : {}) } : t)) };
}
