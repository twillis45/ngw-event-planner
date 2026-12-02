// ─── THE DAY, START TO FINISH (Wave 3 spec §4a, frozen 12/1/2026; ?parts=new) ─
// The owner: "Build The Day". The Day reads like every part page: its steps
// with their state and what is left, one lit. The steps are the day's own
// phases (lib/dayPath over lib/dayPhases), or one per day on a trip, with the
// day-of list leading when the type has one.
//
// This block adds no button. The page's one lit button stays where it was:
// the now card's "Done — what's next" on the day, and the walk-through's or
// the start-time offer's on a preview (oneLitButtonOnTheDay). The lit step is
// the phase that button acts on, so the step and the button cannot disagree.
// Without ?parts=new the stage is unchanged.
import { dayPath, dayAnchorMin } from '@app/lib/dayPath';
import { isMultiDay } from '@app/lib/dayPhases';

export const DAY_PATH_HEADING = 'Start to finish';

/** The path for the stage's own reads: its rows, the ledger, the live clock's cue, the day-of list. */
export function dayPathFor({ ros, rosDone, live, nowCue, dayOf }) {
  const rows = Array.isArray(ros) ? ros : [];
  return dayPath({
    ros: rows,
    anchorMin: dayAnchorMin(rows),
    done: rosDone || {},
    live: !!live,
    nowCue: nowCue || null,
    dayOf: dayOf && Array.isArray(dayOf.items) ? { done: dayOf.done, total: dayOf.items.length } : null,
    multiDay: isMultiDay(rows),
  });
}

export default function DayPath({ path }) {
  if (!path || !path.steps.length) return null;
  const doneN = path.steps.filter((s) => s.state === 'done').length;
  return (
    <section className="daypath" data-day-path aria-label="The day, start to finish">
      <div className="sect"><h2>{DAY_PATH_HEADING}</h2><div className="rule" /><span className="when">{doneN} of {path.steps.length} done</span></div>
      <ol className="daypath-steps">
        {path.steps.map((s) => (
          <li key={s.k} className={'daypath-step s-' + s.state} data-step={s.k} data-state={s.state}
            aria-current={s.state === 'now' ? 'step' : undefined}>
            <span className="mark" aria-hidden="true">{s.state === 'done' ? '✓' : ''}</span>
            <span className="nm">{s.label}</span>
            <span className="val">{s.state === 'now' ? 'Now · ' + s.val : s.val}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
