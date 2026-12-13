import { useState } from 'react';
import { stepDateText } from '@app/lib/checklistPhases';

// YOUR CHECKLIST IN THE DEPTH LOOK (?neu=1; canvas CK1-CK6). The phases are keys, each with its light and its
// "N late · M more" count; the key you are on is lit, and the steps of that phase stand open under it as rows
// with a light each (green done, amber late, blue the one up next, a ring for the rest). The step up next is the
// lit one; the page's one bottom key is still "Check it off". Every number is the page's own: the phases, `late`
// and the path's states come from checklistModel, nothing here counts for itself.
export default function NeuChecklist({ phases, path, next, isOpen, open }) {
  const nextId = next ? next.t.id : null;
  // The phase to open first: the one the step up next is in, else the first with steps left, else the first.
  const first = (phases.find((p) => nextId && p.rows.some((r) => r.t.id === nextId)) || phases.find((p) => p.left > 0) || phases[0] || {}).key;
  const [picked, setPicked] = useState(null);
  const at = phases.some((p) => p.key === picked) ? picked : first;
  const stepOf = Object.fromEntries((path.steps || []).map((s) => [s.k, s]));
  return (
    <div className="neu-ck" data-neu-ck>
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
                        <button type="button" className={'neu-ck-step' + (isNext ? ' is-next' : '') + (isDone ? ' is-got' : '')}
                          data-step-row={t.id} data-late={r.late ? '' : undefined} data-up-next={isNext ? '' : undefined} onClick={open(t.id)}>
                          <i className={'neu-light ' + l} aria-hidden="true" />
                          <span className="neu-ck-nm">
                            <span className="neu-ck-t">{String(t.task || t.title || 'A step')}</span>
                            <small>{[isNext ? 'Up next' : null, r.late ? 'Late' : null, r.due ? stepDateText(r.due) : null, t.owner ? t.owner + ' has it' : null].filter(Boolean).join(' · ')}</small>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
