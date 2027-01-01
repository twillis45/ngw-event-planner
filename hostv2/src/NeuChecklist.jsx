import { useState } from 'react';
import { stepDateText } from '@app/lib/checklistPhases';
import { BxPair, BxPane } from './NeuBx.jsx';
import { STATUS } from './statusLegend.js';

// YOUR CHECKLIST IN THE DEPTH LOOK (?neu=1; canvas CK1-CK6). The phases are keys, each with its light and its
// "N late · M more" count; the key you are on is lit, and the steps of that phase stand open under it as rows
// with a light each (green done, amber late, blue the one up next, a ring for the rest). The step up next is the
// lit one; the page's one bottom key is still "Check it off". Every number is the page's own: the phases, `late`
// and the path's states come from checklistModel, nothing here counts for itself.
const led = <i className="neu-led" aria-hidden="true" />;
const taskName = (t) => String(t.task || t.title || 'A step');

// THE LEFT PLATE (canvas BX-checklist, CK1): the one step up next with its lit key. The right plate is the whole checklist (the phases), so
// the steps after this one are read there, once. ONE LIST, ONE COUNT (owner ruling 12/17/2026, "go with your recommendations", audit K1; the
// 12/1/2026 "one list" ruling): the left plate used to repeat the next three steps and the right plate repeated the count. Checking a step off
// moves the next one into place; nothing opens over anything.
function UpNext({ next, prog, check, open, note }) {
  const t = next.t;
  const when = [next.late ? 'Late' : next.dueNow ? 'Due now' : null, next.due ? stepDateText(next.due) : null, t.owner ? t.owner + ' has it' : null].filter(Boolean).join(' · ');
  return (
    <BxPane eyebrow="Your checklist · checked off" figure={prog.done + ' of ' + prog.total} data-ck-pane="next">
      <div className="neu-bx-hero" data-up-next={t.id}>
        <span className="neu-bx-kick"><i className={'neu-light ' + (next.late ? 'is-late' : 'is-now')} aria-hidden="true" />{'Up next' + (when ? ' · ' + when : '')}</span>
        <h2 className="neu-bx-ask">{taskName(t)}</h2>
        {note && note(t) && <p className="neu-bx-kick" data-step-note>{note(t)}</p>}
        <button type="button" className="neu-af-cta" data-ck-check onClick={check}>{led}Check it off</button>
        <button type="button" className="neu-af-plain" data-ck-open onClick={open(t.id)}>Open the step</button>
      </div>
    </BxPane>
  );
}

export default function NeuChecklist({ phases, path, next, isOpen, open, pair = false, prog = null, check = null, note = null }) {
  const nextId = next ? next.t.id : null;
  // The phase to open first: the one the step up next is in, else the first with steps left, else the first.
  const first = (phases.find((p) => nextId && p.rows.some((r) => r.t.id === nextId)) || phases.find((p) => p.left > 0) || phases[0] || {}).key;
  const [picked, setPicked] = useState(null);
  const at = phases.some((p) => p.key === picked) ? picked : first;
  const stepOf = Object.fromEntries((path.steps || []).map((s) => [s.k, s]));
  const list = (
      <div className="neu-ck-phases" role="group" aria-label="Your checklist, by when">
        {phases.map((p) => {
          const st = stepOf[p.key] || {};
          const done = p.left === 0;
          const light = done ? 'is-done' : p.late > 0 ? 'is-late' : st.state === 'now' ? 'is-now' : 'is-open';
          const on = p.key === at;
          return (
            <div className="neu-ck-group" key={p.key}>
              <button type="button" className={'neu-key neu-ck-phase' + (done ? ' is-pressed' : '')}
                data-neu-ck-phase={p.key} data-state={done ? 'done' : st.state || 'later'} data-late={p.late > 0 ? '' : undefined}
                aria-expanded={on} aria-current={on ? 'true' : undefined}
                onClick={() => setPicked(on ? '__none' : p.key)}>
                <i className={'neu-light ' + light} aria-hidden="true" />
                <span className="neu-ck-nm"><b>{st.label}</b>{st.sub && <small>{st.sub}</small>}</span>
                <span className="neu-ck-val">{st.val}</span>
              </button>
              {on && (
                <ul className="neu-ck-steps" data-neu-ck-steps={p.key}>
                  {[...p.rows.filter((r) => isOpen(r.t)), ...p.rows.filter((r) => !isOpen(r.t))].map((r) => {
                    const t = r.t;
                    const isDone = !isOpen(r.t);
                    const isNext = t.id === nextId;
                    const l = isDone ? 'is-done' : r.late ? 'is-late' : isNext ? 'is-now' : 'is-open';
                    return (
                      <li key={t.id}>
                        {/* A CHECKED-OFF STEP IS A RECORD, NOT A DOOR (dead-ends audit F3, 12/14/2026): its card has nothing left to do and a
                            docked card of a finished step closes at once, so pressing it did nothing. It is a plain row (no button, no pointer);
                            a step the plan only inferred is not checked off, and still opens to be confirmed. */}
                        {t.done ? (
                        <div className="neu-ck-step is-got is-record" data-step-row={t.id} data-step-record="">
                          <i className={'neu-light ' + l} aria-hidden="true" />
                          <span className="neu-ck-nm">
                            <span className="neu-ck-t">{String(t.task || t.title || 'A step')}</span>
                            {note && note(t) && <small data-step-note>{note(t)}</small>}
                            <small>{['Done', r.due ? stepDateText(r.due) : null, t.owner ? t.owner + ' has it' : null].filter(Boolean).join(' · ')}</small>
                          </span>
                        </div>
                        ) : (
                        <button type="button" className={'neu-ck-step' + (isNext ? ' is-next' : '') + (isDone ? ' is-got' : '')}
                          data-step-row={t.id} data-late={r.late ? '' : undefined} data-up-next={isNext ? '' : undefined} onClick={open(t.id)}>
                          <i className={'neu-light ' + l} aria-hidden="true" />
                          <span className="neu-ck-nm">
                            <span className="neu-ck-t">{String(t.task || t.title || 'A step')}</span>
                            {note && note(t) && <small data-step-note>{note(t)}</small>}
                            <small>{[isDone ? STATUS.done.word : isNext ? 'Up next' : null, r.late ? 'Late' : r.dueNow ? 'Due now' : isDone || isNext ? null : STATUS.open.word, r.due ? stepDateText(r.due) : null, t.owner ? t.owner + ' has it' : null].filter(Boolean).join(' · ')}</small>
                          </span>
                        </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>
  );
  if (pair && next && prog) {
    return (
      <div className="neu-ck" data-neu-ck data-neu-ck-pair>
        <BxPair>
          <UpNext note={note} next={next} prog={prog} check={check} open={open} />
          <BxPane eyebrow="Start to finish · checked off" data-ck-pane="phases">{list}</BxPane>
        </BxPair>
      </div>
    );
  }
  return <div className="neu-ck" data-neu-ck>{list}</div>;
}
