import { useState } from 'react';
import { STATUS } from './statusLegend.js';
import { questionFrom } from '@app/lib/askVoice';
import { isCall } from '@app/lib/partPaths';
import { lateWords } from '@app/lib/taskLead';
import { litPickFor, NOT_ANSWERED_YET } from '@app/lib/litPick';
import { PICK_ALL } from './pickAll.js';

// CALLS TO MAKE IN THE DEPTH LOOK (?neu=1; owner 12/17/2026, "Build option C"). The call in front of you is a card: its question large, its
// answers as keys with our pick already chosen, and the page's ONE lit key under them. Under it, every open call as a row with its whole
// name and one status line; tapping a row brings that call into the card and the list keeps its order. Two steps, as every other lit key
// in the app: tapping an answer only chooses it (nothing settles), the lit key settles the call (the page's own `a.decide`).
// Nothing here is its own data: the rows, the answers and our pick are the board's.

// "10 days late · costly to change": only what the row itself says, with lateness in the one wording (taskLead.lateWords) every screen uses.
export function callDueLine(r) {
  if (!r) return '';
  const parts = [];
  if (r.status === 'overdue' && typeof r.daysOut === 'number' && r.daysOut < 0) {
    parts.push(lateWords(-r.daysOut));
  }
  if (r.reversibility === 'costly' || r.reversibility === 'locked') parts.push('costly to change');
  const line = parts.join(' · ');
  return line.charAt(0).toUpperCase() + line.slice(1);
}

// A row's one status line, said once, in its row (the card says none): when it was due and how costly to change, else what it waits on.
export const callStatusLine = (r) => callDueLine(r) || String(r && r.because ? r.because : '').replace(/\.$/, '');

// The open list's order: the call the page leads with (CallsPartPage's leadRow, the one value that picks the card at load) first, then the rest in the
// board's own order. Matched by id. It is built from the lead, not from the tapped row, so tapping swaps the card and never reorders.
export function leadFirst(open, lead) {
  const at = lead ? open.findIndex((r) => r.id === lead.id) : -1;
  return at < 1 ? open : [open[at], ...open.slice(0, at), ...open.slice(at + 1)];
}

// One call as a card. `chosen` is the answer's value: ours until the host taps another.
function CallCard({ row, ndFor, a, openCall, mark, chosen, onChoose, onGo }) {
  const nd = (() => { try { return ndFor(row); } catch { return null; } })();
  const options = (nd && nd.options) || [];
  const pick = nd && nd.proposed ? options.find((o) => o.value === nd.proposed.value) || null : null;
  const ask = String(row.ask || questionFrom(row.label) || row.label);
  const has = chosen !== null && options.some((o) => o.value === chosen);
  const ours = !!(pick && has && chosen === pick.value);
  // A list (diets, allergies) shows every ticked answer; tapping a ticked one takes it back off.
  const multi = !!(nd && nd.multi);
  const picked = (nd && nd.picked) || [];
  const done = row.id === 'dietary' && picked.length > 0 && !has;
  const removing = has && picked.includes(chosen);
  // A call with no pick still has ONE lit key (lib/litPick): the plan for now, or "Not sure yet", until an answer is chosen.
  const lit = !pick && !has ? litPickFor(nd) : null;
  return (
    <div className="neu-calls-card" {...mark}>
      <h2 className="neu-calls-q">{ask}</h2>
      {options.length ? (
        <>
          {multi && <p className="neu-calls-why" data-pick-all>{PICK_ALL}</p>}
          <div className="neu-calls-answers" role={multi ? 'group' : 'radiogroup'} aria-label={ask}>
            {options.map((o) => {
              const ticked = picked.includes(o.value);
              const on = ticked || (has && o.value === chosen);
              const isPick = !!(pick && o.value === pick.value);
              return (
                <button key={o.label} type="button" role={multi ? 'checkbox' : 'radio'} aria-checked={on} data-pick-many={multi ? '' : undefined} className="neu-key neu-calls-ans"
                  data-choice={o.label} data-our-pick={isPick || undefined} onClick={() => onChoose(o.value)}>
                  <i className={'neu-light ' + (on ? 'is-now' : 'is-open')} aria-hidden="true" />
                  <span className="neu-calls-an"><b>{o.label}</b>{o.note && <small>{o.note}</small>}</span>
                  {isPick && <span className="neu-calls-ourpick">Our pick</span>}
                </button>
              );
            })}
          </div>
          {a.mealCounts && a.mealCounts(row.id)}
          {nd && nd.proposed && nd.proposed.why && <p className="neu-calls-why" data-engine-why>{nd.proposed.why}</p>}
          {lit && lit.why && <p className="neu-calls-why" data-engine-why>{lit.why}</p>}
          {lit ? (
            <button type="button" className="neu-af-cta neu-calls-go" data-calls-go data-pick-kind={lit.kind} onClick={() => a.hold(nd, lit)}>
              <i className="neu-light is-now" aria-hidden="true" />{lit.label}
            </button>
          ) : (
          /* A list with ticks and nothing newly chosen closes on "Done", once every ticked meal type has its count. */
          <button type="button" className="neu-af-cta neu-calls-go" data-calls-go disabled={done ? a.countsOpen : !has} onClick={done ? a.doneCounting : () => onGo(nd, chosen)}>
            <i className="neu-light is-now" aria-hidden="true" />{done ? 'Done' : removing ? 'Remove this one' : ours ? 'Go with our pick' : 'Go with this one'}
          </button>
          )}
        </>
      ) : (
        <button type="button" className="neu-af-cta neu-calls-go" data-calls-go onClick={openCall(row.id)}>
          <i className="neu-light is-now" aria-hidden="true" />Make the call
        </button>
      )}
    </div>
  );
}

// Every open call, the card's call at load first and then the board's order, each row with its whole name (it wraps, never an ellipsis) and one status line. The row of the call
// in the card wears the one selected recipe (aria-current). The order never moves when a row is tapped.
function OpenCalls({ open, rowId, onSel, held }) {
  if (!open.length) return null;
  return (
    <section className="neu-calls-open" aria-label="Open calls" data-calls-open>
      <h2 className="neu-calls-oh">Open calls</h2>
      <ul className="neu-calls-rows">
        {open.map((r) => {
          const on = r.id === rowId;
          const line = [r.status === 'overdue' ? null : STATUS.open.word, callStatusLine(r), held && held(r.id) ? NOT_ANSWERED_YET : ''].filter(Boolean).join(' · ');
          return (
            <li key={r.id}>
              <button type="button" className="neu-key neu-calls-row" data-neu-call={r.id} data-state={r.status === 'overdue' ? 'late' : 'open'}
                aria-current={on ? 'true' : undefined} onClick={() => onSel(r.id)}>
                <i className={'neu-light ' + (r.status === 'overdue' ? 'is-late' : 'is-open')} aria-hidden="true" />
                <span className="neu-calls-rn"><b>{r.label}</b>{line && <small data-call-due data-late={r.status === 'overdue' ? '' : undefined}>{line}</small>}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// `finish` is the page's Start to finish well and `then` its "Then, in order" block (CallsPartPage builds both). From 1280 the card and "Then, in
// order" stand in one column, the list and Start to finish in a 360 one beside it; under 1280 everything stacks (neu-calls-ck.css).
export default function NeuCalls({ list, settled, leadRow, selRow, onSel, engineLead, ndFor, a, openCall, finish = null, then = null }) {
  const row = selRow || leadRow;
  const open = leadFirst(list.filter(isCall), leadRow);
  const decided = (settled || []).filter(isCall);
  // The answer chosen in the card, for the call it was chosen on: another call in the card starts from our pick again.
  const [taken, setTaken] = useState({ id: null, value: null });
  const nd0 = row ? (() => { try { return ndFor(row); } catch { return null; } })() : null;
  const ourValue = nd0 && nd0.proposed ? nd0.proposed.value : null;
  const chosen = row && taken.id === row.id ? taken.value : ourValue;
  const go = (nd, v) => { onSel(null); setTaken({ id: null, value: null }); a.decide(nd, v); };
  return (
    <div className="neu-calls" data-neu-calls>
      <div className="neu-calls-main">
        {!row && engineLead ? (
          // The engine's own lead, a call that is not on this board (the food approach): said as the call in front
          // of you; the page's one bottom key takes our pick.
          <div className="neu-calls-card" data-engine-pick data-engine-step={engineLead.step}>
            <h2 className="neu-calls-q">{engineLead.ask || engineLead.title}</h2>
            {engineLead.pick && (
              <div className="neu-calls-ans is-picked" data-picked role="note">
                <i className="neu-light is-now" aria-hidden="true" />
                <span className="neu-calls-an"><b>{engineLead.pick}</b></span><span className="neu-calls-ourpick">Our pick</span>
              </div>
            )}
            {engineLead.pickWhy && <p className="neu-calls-why" data-engine-why>{engineLead.pickWhy}</p>}
            {engineLead.reason && <p className="neu-calls-why" data-engine-reason>{engineLead.reason}</p>}
          </div>
        ) : row ? (
          <CallCard row={row} ndFor={ndFor} a={a} openCall={openCall} mark={{ 'data-next-call': row.id }}
            chosen={chosen} onChoose={(v) => setTaken({ id: row.id, value: v })} onGo={go} />
        ) : !engineLead ? (
          <div className="neu-calls-done" data-neu-calls-done role="status">
            <span className="neu-calls-seal"><i className="neu-light is-done" aria-hidden="true" /></span>
            <h2 className="neu-calls-q">Every call is made.</h2>
            {decided.length > 0 && <p className="neu-calls-why">Open Settled below to change one.</p>}
          </div>
        ) : null}
        <div className="neu-calls-then">{then}</div>
      </div>
      <div className="neu-calls-side">
        <OpenCalls open={open} rowId={row ? row.id : null} onSel={onSel} held={a.isHeld} />
        {finish}
      </div>
    </div>
  );
}
