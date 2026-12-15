import { useState } from 'react';
import { stepDateText } from '@app/lib/checklistPhases';
import { BxPair, BxPane } from './NeuBx.jsx';

// YOUR CHECKLIST IN THE DEPTH LOOK (?neu=1; canvas CK1-CK6). The phases are keys, each with its light and its
// "N late · M more" count; the key you are on is lit, and the steps of that phase stand open under it as rows
// with a light each (green done, amber late, blue the one up next, a ring for the rest). The step up next is the
// lit one; the page's one bottom key is still "Check it off". Every number is the page's own: the phases, `late`
// and the path's states come from checklistModel, nothing here counts for itself.
const led = <i className="neu-led" aria-hidden="true" />;
const taskName = (t) => String(t.task || t.title || 'A step');

// THE LEFT PLATE (canvas BX-checklist, CK1): the one step up next with its lit key, then the three after it, each one tap from its own
// step. The right plate is the whole checklist (the phases). Checking a step off moves the next one into place; nothing opens over anything.
function UpNext({ next, rows, prog, check, open }) {
  const t = next.t;
  const when = [next.late ? 'Late' : null, next.due ? stepDateText(next.due) : null, t.owner ? t.owner + ' has it' : null].filter(Boolean).join(' · ');
  return (
    <BxPane eyebrow="Your checklist · checked off" figure={prog.done + ' of ' + prog.total} data-ck-pane="next">
      <div className="neu-bx-hero" data-up-next={t.id}>
        <span className="neu-bx-kick"><i className={'neu-light ' + (next.late ? 'is-needs' : 'is-now')} aria-hidden="true" />{'Up next' + (when ? ' · ' + when : '')}</span>
        <h2 className="neu-bx-ask">{taskName(t)}</h2>
        <button type="button" className="neu-af-cta" data-ck-check onClick={check}>{led}Check it off</button>
        <button type="button" className="neu-af-plain" data-ck-open onClick={open(t.id)}>Open the step</button>
      </div>
      {rows.length > 0 ? (
        <div className="neu-bx-rows" data-ck-then>
          {rows.map((r) => (
            <button key={r.t.id} type="button" className="neu-bx-row" data-step-row={r.t.id} onClick={open(r.t.id)}>
              <i className={'neu-light ' + (r.late ? 'is-needs' : 'is-open')} aria-hidden="true" />
              <span className="neu-bx-rown">{taskName(r.t)}</span>
              {r.due ? <span className="neu-bx-rowv">{stepDateText(r.due)}</span> : null}
            </button>
          ))}
        </div>
      ) : null}
    </BxPane>
  );
}

export default function NeuChecklist({ phases, path, next, isOpen, open, pair = false, prog = null, check = null }) {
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
          const light = done ? 'is-done' : p.late > 0 ? 'is-needs' : st.state === 'now' ? 'is-now' : 'is-open';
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
                    const l = isDone ? 'is-done' : r.late ? 'is-needs' : isNext ? 'is-now' : 'is-open';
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
                            <small>{['Done', r.due ? stepDateText(r.due) : null, t.owner ? t.owner + ' has it' : null].filter(Boolean).join(' · ')}</small>
                          </span>
                        </div>
                        ) : (
                        <button type="button" className={'neu-ck-step' + (isNext ? ' is-next' : '') + (isDone ? ' is-got' : '')}
                          data-step-row={t.id} data-late={r.late ? '' : undefined} data-up-next={isNext ? '' : undefined} onClick={open(t.id)}>
                          <i className={'neu-light ' + l} aria-hidden="true" />
                          <span className="neu-ck-nm">
                            <span className="neu-ck-t">{String(t.task || t.title || 'A step')}</span>
                            <small>{[isNext ? 'Up next' : null, r.late ? 'Late' : null, r.due ? stepDateText(r.due) : null, t.owner ? t.owner + ' has it' : null].filter(Boolean).join(' · ')}</small>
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
    const after = phases.flatMap((p) => p.rows).filter((r) => isOpen(r.t) && r.t.id !== nextId).slice(0, 3);
    return (
      <div className="neu-ck" data-neu-ck data-neu-ck-pair>
        <BxPair>
          <UpNext next={next} rows={after} prog={prog} check={check} open={open} />
          <BxPane eyebrow="Start to finish · checked off" figure={prog.done + ' of ' + prog.total} data-ck-pane="phases">{list}</BxPane>
        </BxPair>
      </div>
    );
  }
  return <div className="neu-ck" data-neu-ck>{list}</div>;
}
