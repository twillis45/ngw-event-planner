// ─── WAVE 2 GROUP C1: YOUR CHECKLIST AS A PART PAGE (?parts=new) ─────────────
// Spec §5 C1 (frozen 11/30/2026); owner approved the renders 12/1/2026.
// The hybrid shape: the headline count, the old sheet's own sentence under it,
// then Start to finish standing open, where the steps ARE the phases (lib/
// checklistPhases: one per month, the last week, on the day, after). Owner,
// 12/1/2026: "I thought we wanted to use start to finish for host workflows":
// the checklist keeps the same Start to finish as every part page, one list,
// never a second copy. Each phase reads as its name with its dates under it
// ("February / Through Feb 28"), so nothing wraps in the list column at 1024.
//
// Every step's own controls (check it off, give it to someone, its route) stay
// on the old sheet, one tap down: a phase opens its first open step there; from
// 1024 beside the sidebar the step up next docks beside the list (the lead item).
import { isCalledOff } from '@app/lib/offState';
import { useEffect } from 'react';
import PartPage from '@app/guestsKit/PartPage.jsx';
import NeuChecklist from './NeuChecklist.jsx';
import { neuIsOn } from './DoneCard.jsx';
import { partPath } from '@app/lib/partPath';
import { checklistPhases, keepDinnerTogether, stepDateText } from '@app/lib/checklistPhases';
import { checklistProgress, timelineStepResolved } from '@app/lib/taskEngine';
import { planningStepAfterTheDay, taskWasReachable } from '@app/lib/taskLead';
import { tasksEmptyHeadline } from '@app/lib/sectionHeadlines';
import { getPlaybook } from '@app/lib/playbooks';
import { stepHead } from '@app/lib/playbooks/hostSteps';

export const CHECKLIST_TITLE = 'Your checklist';

// "By the end of February" reads as its month with its last day under it; the
// others split at their dot: "Early March · Mar 1–13" → Early March / Mar 1–13.
export function phaseName(p) {
  const m = /^By the end of (\w+)( \d{4})?$/.exec(p.label);
  if (m && p.start) {
    const [y, mo] = p.start.split('-').map(Number);
    const end = new Date(y, mo, 0);
    return [m[1] + (m[2] || ''), 'Through ' + end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })];
  }
  const [name, when] = String(p.label).split(' · ');
  return [name, when || ''];
}

/** The checklist's path: one step per phase; the lit one is the first with steps left. */
export function checklistPart(phases, next) {
  return {
    key: 'checklist',
    questions: [],
    steps: phases.map((p) => {
      const [name, when] = phaseName(p);
      // A PAST PHASE WITH OPEN STEPS IS LATE, AND SAYS SO (owner 12/10, "systematic": a light
      // always says why, amber is needs-you). November with two open steps on Dec 10 read as
      // the blue "now" with "2 left"; it reads "2 late" with the amber light.
      return { k: p.key, label: name, sub: () => when, value: () => (p.late ? p.late + ' late' + (p.left > p.late ? ' · ' + (p.left - p.late) + ' more' : '') : p.left ? p.left + ' left' : 'Done'), done: () => p.left === 0, late: () => p.late > 0 };
    }),
    action: () => (!phases.length ? { kind: 'draft', label: 'Draft my checklist from the playbook' }
      : next ? { kind: 'check', label: 'Check it off' } : null),
  };
}

// The page's phases, its step up next and its path, in one place: the page and
// the shell's sidebar status (partPathFor) read the same model.
export function checklistModel(event, dinnerIds = null, now = new Date()) {
  const live = (Array.isArray(event.timeline) ? event.timeline : []).map((t, i) => ({ t, i })).filter((x) => x.t && !x.t.retired);
  const isOpen = (t) => !t.done && !timelineStepResolved(event, t);
  const phases = keepDinnerTogether(checklistPhases(event, live, now), dinnerIds)
    .map((p) => {
      // Late by the runway's own rule (taskWasReachable), so the list and the runway agree.
      const isLate = (r) => !isCalledOff(event) && isOpen(r.t) && typeof r.dueIn === 'number' && r.dueIn < 0 && taskWasReachable(r.t, event) && !planningStepAfterTheDay(r.t, event, now);
      // DUE NOW: past its window but never reachable (the plan was made too late), so not late, and still said (the Next step hero's word).
      const rows = p.rows.map((r) => { const late = isLate(r); return { ...r, late, dueNow: !late && !isCalledOff(event) && isOpen(r.t) && typeof r.dueIn === 'number' && r.dueIn < 0 && !planningStepAfterTheDay(r.t, event, now) }; });
      return { ...p, rows, left: rows.filter((r) => isOpen(r.t)).length, late: rows.filter((r) => r.late).length };
    });
  // The step up next is the old sheet's (upNextStep): never one the plan already
  // handled, nor, once the day has passed, one whose job was to get it ready.
  const next = phases.flatMap((p) => p.rows).find((r) => isOpen(r.t) && !planningStepAfterTheDay(r.t, event, now)) || null;
  return { live, isOpen, phases, next, path: partPath(checklistPart(phases, next), {}) };
}

export default function ChecklistPartPage({ event, dinnerIds = null, a, common, auto = false, split = false }) {
  const { live, isOpen, phases, next, path } = checklistModel(event, dinnerIds);
  const prog = checklistProgress(event);
  const inferred = live.filter((x) => !x.t.done && timelineStepResolved(event, x.t)).length;
  const retired = (Array.isArray(event.timeline) ? event.timeline : []).filter((t) => t && t.retired).length;
  const open = (id) => () => a.openTask(id);
  // From 1024 beside the sidebar the step up next opens beside the list.
  const nextId = next ? next.t.id : null;
  useEffect(() => { if (auto && nextId) a.openTask(nextId, { lead: true }); }, [auto, nextId]); // eslint-disable-line react-hooks/exhaustive-deps
  const tap = Object.fromEntries(phases.map((p) => {
    // A PHASE WITH NOTHING LEFT TO DO OPENS THE WHOLE LIST (dead-ends audit F3, 12/14/2026; round 2 item 6, 12/15/2026): the only step it could open is
    // a checked-off one, whose card has nothing to act on (beside the list it closes at once). So the row opens the whole checklist instead, where
    // "Show the list" says what was finished: a real place to go, and one that stays up.
    const first = p.rows.find((r) => isOpen(r.t)) || p.rows.find((r) => !r.t.done);
    return [p.key, first ? open(first.t.id) : a.tasks];
  }));
  // The old sheet's own sentence under the count (HostShellV2's SheetHero sub).
  const guide = !prog.total ? 'Draft your checklist from the playbook.'
    : prog.open === 0 ? 'Every step is handled — the plan has them.'
      : prog.done === 0 ? 'Nothing checked yet — check things off and your plan keeps up.'
        : inferred ? `${prog.open - inferred} still open · ${inferred} already handled by your plan — tap to confirm.`
          : `${prog.open} still open — check things off and your plan keeps up.`;
  // A BORROWED PLAYBOOK SAYS SO (audit item 2, 2026-08-21; partFeatureMap
  // checklist-borrowed): for a type with no playbook of its own the steps come
  // from a near one, and the host is told which and why, in the old sheet's own
  // words. Authored types never see it: isDefault is only set on a borrow.
  const pb = (() => { try { return getPlaybook(event.type); } catch { return null; } })();
  const borrowed = pb && pb.isDefault ? (
    <p className="fine borrowed-note" data-borrowed-playbook>
      We have no playbook written for {pb.appliedTo} yet, so these steps come
      from the {pb.type} one — {pb.because}. Edit or add anything that does not fit.
    </p>
  ) : null;
  // On one column the step up next is a card above the path; beside the list it is the card.
  const upNext = next && !split ? (
    <div className="gk-card" data-up-next={next.t.id}>
      <p className="lbl">Up next{next.due ? ' · ' + stepDateText(next.due) : ''}</p>
      <h3 className="gk-q sec">{stepHead(next.t).head || 'The next step'}</h3>
      {stepHead(next.t).under && <p className="fine">{stepHead(next.t).under}</p>}
      {next.t.owner && <p className="fine">{next.t.owner} has it</p>}
      <button className="link" onClick={open(next.t.id)}>Open the step</button>
    </div>
  ) : null;
  // THE DEPTH LOOK (?neu=1; canvas CK1-CK6): the phases are keys with their lights, the open phase's
  // steps are rows with lights, the step up next is the lit one. The path's own list steps aside.
  const neu = neuIsOn() && phases.length > 0;
  // TWO PLATES (canvas BX-checklist): PartsKitV2 sets common.pair from 1024 with nothing docked beside; the count and the lit key move onto the plates.
  const pair = !!(neu && common && common.pair && next && prog.total);
  const after = neu ? <>{borrowed}<NeuChecklist phases={phases} path={path} next={next} isOpen={isOpen} open={open} pair={pair} prog={prog} check={next ? () => a.checkTask(next.t.id) : null} /></>
    : borrowed || upNext ? <>{borrowed}{upNext}</> : null;
  return (
    <PartPage {...common} pathAside={false} pathInline={!neu} hideEmptyPath={neu} part="checklist" sub="" question={null}
      hero={pair ? null : prog.total ? { label: 'Checked off', figure: prog.done + ' of ' + prog.total } : (({ label, figure }) => ({ label, figure }))(tasksEmptyHeadline())}
      guide={pair ? null : guide} heading="Your checklist, start to finish" path={neu ? { ...path, steps: [] } : path} tap={tap}
      go={{ check: next && !pair ? () => a.checkTask(next.t.id) : null, draft: a.draftTasks }}
      after={after} moreTitle={CHECKLIST_TITLE}
      more={[[{ key: 'all', label: 'Every step on one page', go: a.tasks },
        retired ? { key: 'retired', label: 'Steps no longer needed', val: String(retired), go: a.tasks } : null]]} />
  );
}
