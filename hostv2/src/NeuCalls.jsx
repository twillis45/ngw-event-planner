import { questionFrom } from '@app/lib/askVoice';
import { BxPair, BxPane } from './NeuBx.jsx';

// CALLS TO MAKE IN THE DEPTH LOOK (?neu=1; canvas CL0-CL5). One call at a time: a row of keys, one per call
// (the lit one is the call in front of you, a decided one is pressed in with its green light, an overdue one wears
// the amber light), and under it the call itself, its answers as keys with our pick lit. Tapping an answer
// settles the call (the page's own `a.decide`); tapping a decided call's key reopens it where it already
// reopens. Nothing here is its own data: the rows, the answers and our pick are the board's.
const isCall = (r) => r && !/^f-/.test(String(r.id || ''));

// "Was due 10 days ago. · costly to change": only what the row itself says.
export function callDueLine(r) {
  if (!r) return '';
  const parts = [];
  if (r.status === 'overdue' && typeof r.daysOut === 'number' && r.daysOut < 0) {
    const n = -r.daysOut;
    parts.push('Was due ' + n + (n === 1 ? ' day' : ' days') + ' ago.');
  }
  if (r.reversibility === 'costly' || r.reversibility === 'locked') parts.push('costly to change');
  const line = parts.join(' · ');
  return line.charAt(0).toUpperCase() + line.slice(1);
}

// The row of keys, one per call: decided ones pressed in with their green light, the one in front of you lit.
function Chips({ keys, rowId, onSel, openCall }) {
  if (!keys.length) return null;
  return (
    <div className="neu-calls-chips" role="group" aria-label="Your calls">
      {keys.map(({ r, decided: d }) => {
        const on = !d && r.id === rowId;
        const light = d ? 'is-done' : r.status === 'overdue' ? 'is-needs' : null;
        return (
          <button key={r.id} type="button" className={'neu-key neu-calls-chip' + (on ? ' is-lit' : '') + (d ? ' is-pressed' : '')}
            data-neu-call={r.id} data-state={d ? 'done' : on ? 'now' : 'open'} aria-current={on ? 'true' : undefined}
            onClick={d ? openCall(r.id) : () => onSel(r.id)}>
            {light && <i className={'neu-light ' + light} aria-hidden="true" />}
            <span>{r.label}</span>
          </button>
        );
      })}
    </div>
  );
}

// One call as a card: when it was due, the question, its answers as keys with our pick lit, why. Tapping an answer settles it.
function CallCard({ row, ndFor, a, openCall, mark }) {
  const nd = (() => { try { return ndFor(row); } catch { return null; } })();
  const pick = nd && nd.proposed ? (nd.options || []).find((o) => o.value === nd.proposed.value) || null : null;
  const ask = String(row.ask || questionFrom(row.label) || row.label);
  const due = callDueLine(row);
  return (
    <>
      <div className="neu-calls-card" {...mark}>
        {due && <p className="neu-calls-due" data-call-due data-late={row.status === 'overdue' ? '' : undefined}>{due}</p>}
        <h2 className="neu-calls-q">{ask}</h2>
        {nd && (nd.options || []).length ? (
          <div className="neu-calls-answers">
            {nd.options.map((o) => {
              const lit = !!(pick && o.value === pick.value);
              return (
                <button key={o.label} type="button" className={'neu-key neu-calls-ans' + (lit ? ' is-lit' : '')}
                  data-choice={o.label} data-our-pick={lit || undefined} onClick={() => a.decide(nd, o.value)}>
                  <i className={'neu-light ' + (lit ? 'is-now' : 'is-open')} aria-hidden="true" />
                  <span className="neu-calls-an"><b>{o.label}</b>{o.note && <small>{o.note}</small>}</span>
                  {lit && <span className="neu-calls-ourpick">Our pick</span>}
                </button>
              );
            })}
          </div>
        ) : (
          <button type="button" className="neu-key is-lit neu-calls-go" onClick={openCall(row.id)}>
            <i className="neu-light is-now" aria-hidden="true" />Make the call
          </button>
        )}
        {nd && nd.proposed && nd.proposed.why && <p className="neu-calls-why" data-engine-why>{nd.proposed.why}</p>}
        {row.because && <p className="neu-calls-why" data-call-because>{row.because}</p>}
      </div>
      {pick && <p className="neu-calls-foot" data-neu-calls-foot>The lit one is our pick. Tap an answer to settle it.</p>}
    </>
  );
}

// TWO CALLS AT ONCE (canvas BX-calls, 1440 and 1180): the call in front of you on the left plate, the next one open on the right,
// each with its answers one tap away. Settling one moves the next into its place; nothing opens over anything.
// THE ROW OF KEYS IS DRAWN ONCE (owner ruling 12/17/2026, "go with your recommendations", Calls/Checklist/Guests audit C1): it was drawn on
// both plates and each copy was cut short. It stands on the left plate only, and the right plate is the next call, nothing else.
function CallsPair({ keys, open, row, ndFor, a, openCall, onSel, finish }) {
  const others = open.filter((r) => r.id !== row.id);
  const next = others[0] || null;
  return (
    <BxPair data-neu-calls-pair>
      <BxPane eyebrow="Calls to make" figure={open.length + ' open'} data-calls-pane="now">
        <Chips keys={keys} rowId={row.id} onSel={onSel} openCall={openCall} />
        <CallCard row={row} ndFor={ndFor} a={a} openCall={openCall} mark={{ 'data-next-call': row.id }} />
      </BxPane>
      {next ? (
        <BxPane eyebrow="Up next" figure={others.length + ' more'} data-calls-pane="next">
          <CallCard row={next} ndFor={ndFor} a={a} openCall={openCall} mark={{ 'data-up-next-call': next.id }} />
          {finish}
        </BxPane>
      ) : (
        <BxPane eyebrow="Up next" figure="That’s the last one" data-calls-pane="next">
          <p className="neu-calls-why" data-calls-last>No other call is open. The ones that come closer to the date will show here when they do.</p>
          {finish}
        </BxPane>
      )}
    </BxPair>
  );
}

// `finish` is the page's Start to finish well (CallsPartPage builds it from the one path the sidebar reads): the right plate holds it when there are two plates.
export default function NeuCalls({ list, settled, leadRow, selRow, onSel, engineLead, ndFor, a, openCall, pair = false, finish = null }) {
  const row = selRow || leadRow;
  const decided = (settled || []).filter(isCall);
  const keys = [...decided.map((r) => ({ r, decided: true })), ...list.filter(isCall).map((r) => ({ r, decided: false }))];
  if (pair && row) return <div className="neu-calls" data-neu-calls><CallsPair keys={keys} open={list.filter(isCall)} row={row} ndFor={ndFor} a={a} openCall={openCall} onSel={onSel} finish={finish} /></div>;
  return (
    <div className="neu-calls" data-neu-calls>
      <Chips keys={keys} rowId={row ? row.id : null} onSel={onSel} openCall={openCall} />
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
        <CallCard row={row} ndFor={ndFor} a={a} openCall={openCall} mark={{ 'data-next-call': row.id }} />
      ) : !engineLead ? (
        <div className="neu-calls-done" data-neu-calls-done role="status">
          <span className="neu-calls-seal"><i className="neu-light is-done" aria-hidden="true" /></span>
          <h2 className="neu-calls-q">Every call is made.</h2>
          {decided.length > 0 && <p className="neu-calls-why">Tap any key above to change one.</p>}
        </div>
      ) : null}
      {finish}
    </div>
  );
}
