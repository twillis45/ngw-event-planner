// ─── CALLS TO MAKE, AS A PART PAGE (Wave 2 group A; spec frozen 11/30/2026,
// §3 A2) ─────────────────────────────────────────────────────────────────────
// Behind ?parts=new. Open now → comes up closer to the date → settled (lib/
// partPaths CALLS_PART), read from the board's own playbookDecisionBoard. The
// page leads with one call, the engine's when its next action is a call on the
// board, else the first in the sheet's own order (pins first): our pick lit
// with its reason, and the button "Go with <our pick>" settles it in place.
//
// Pinning, "Note why", reopening a settled call and the deferred shelf stay on
// the old sheet, one tap down (`legacy`); its Back returns here.
import { useEffect, useState } from 'react';
import PartPage, { PartRows, ChoiceQuestion, EngineBlock } from '@app/guestsKit/PartPage.jsx';
import { CALLS_PART, isCall } from '@app/lib/partPaths';
import { questionFrom } from '@app/lib/askVoice';
import { engineGo } from './partsEngine.js';
import NeuCalls from './NeuCalls.jsx';
import { neuIsOn } from './DoneCard.jsx';
import { NeuStartToFinish } from './NeuVpParts.jsx';
import { partPathFor } from './partPathFor.js';

export const CALLS_TITLE = 'Calls to make';

export default function CallsPartPage({ event, board, ordered, ndFor, engine, a, common, auto = false }) {
  const list = ordered || [];
  const [sel, setSel] = useState(null);
  const engineCall = engine && engine.lead && engine.lead.decisionId;
  // The call the page leads with. When the engine leads with a call that is
  // not on this board (the food approach), its own block says it instead.
  const leadRow = engineCall ? (list.find((r) => r.id === engineCall) || null) : (list[0] || null);
  const nd = leadRow ? (() => { try { return ndFor(leadRow); } catch { return null; } })() : null;
  const pick = nd && nd.proposed ? (nd.options || []).find((o) => o.value === nd.proposed.value) || null : null;
  // The page's path, from the one builder the sidebar's status reads (partPathFor).
  const { s, path } = partPathFor('calls', { event, engine, calls: { board, pick: pick ? pick.label : null } });
  const openCall = (id) => () => a.openCall(id);
  // The call asked as the hero asks it (lib/selectedAction): its authored ask, else its label as a question.
  const askOf = (r) => String(r.ask || questionFrom(r.label) || r.label);
  const card = leadRow && (
    <div className="gk-card" data-next-call={leadRow.id}>
      {nd && (nd.options || []).length ? (
        <ChoiceQuestion q={askOf(leadRow)} why={nd.proposed ? nd.proposed.why : null}
          options={nd.options.map((o) => ({ label: o.label, sub: o.note || '', on: false, pick: !!(pick && o.value === pick.value), onPick: () => a.decide(nd, o.value) }))} />
      ) : (<>
        <h2 className="gk-q">{askOf(leadRow)}</h2>
        <button className="link" onClick={openCall(leadRow.id)}>Make the call</button>
      </>)}
      {leadRow.because && <p className="fine" data-call-because>{leadRow.because}</p>}
    </div>
  );
  const rest = list.filter((r) => r !== leadRow);
  // THE LEAD ITEM (owner, 11/30/2026: "Open the lead item"): from 1194 beside
  // the sidebar, with nothing open beside the list, the third column shows the
  // first call still open after the one this page already asks (`auto`).
  const nextId = rest[0] ? rest[0].id : null;
  useEffect(() => {
    if (auto && nextId) a.openCall(nextId, { lead: true });
  }, [auto, nextId]); // eslint-disable-line react-hooks/exhaustive-deps
  // Only calls (isCall): the board also carries the date, venue and headcount facts, which the line below does not count.
  const deferred = ((board && board.deferred) || []).filter(isCall);
  const locked = ((board && board.locked) || []).filter(isCall);
  // The engine block carries its order and risks; its lead is the card above
  // when it is a call on this board, so it is not said twice.
  const engineRest = engine && leadRow && engineCall ? { ...engine, lead: null } : engine;
  // THE DEPTH LOOK (?neu=1; canvas CL0-CL5): the calls are a row of keys, the call in front of you
  // is the card with its answers as keys. Its answers settle it, so no second lit key below.
  const neu = neuIsOn();
  // A call picked from the row of keys leads the page in its place: its answers are the page's one action.
  const selRow = neu && sel ? list.find((r) => r.id === sel) || null : null;
  // OPTION C (owner 12/17/2026): the old two plates are gone. The call in front of you is a card and every open call a row beside it from 1280
  // (stacked under), so the page's own hero and its guide sentence step aside: the count is said once, by Start to finish below.
  // The page's Start to finish, one list, each row a door (a step with nothing to open is not a row that routes: UX_11 rule 6).
  const tap = { now: leadRow ? openCall(leadRow.id) : a.calls, soon: a.calls, settled: a.calls };
  // START TO FINISH IN THE DEPTH LOOK (owner ruling 12/17/2026, "go with your recommendations", audit C3): every other section shows its path as
  // this one well (NeuStartToFinish: Money, Food, the desk plates); Calls hid it, so the page was the only one with no way to read its whole
  // path. Same component, same words, the same counts partPathFor gives the sidebar. It stands under the list of open calls (option C).
  const finish = neu ? <NeuStartToFinish steps={path.steps} tap={tap} heading="Your calls, start to finish" /> : null;
  // NICE TO NOTE (owner, 1/2/2027; the heading is the owner's words): her own choices that nothing else holds. Never late or open work,
  // so they sit under the calls and are not counted; a row opens its options on the sheet.
  const notes = (board && board.notes) || [];
  const noteRows = notes.length > 0 && <><h2 className="psh">Nice to note</h2>
    <PartRows data="notes" rows={notes.map((r) => ({ key: 'note-' + r.id, label: r.label, sub: '', go: openCall(r.id) }))} /></>;
  const neuCard = neu ? <NeuCalls list={list} settled={locked} leadRow={leadRow} selRow={selRow} onSel={setSel} finish={finish} engineLead={engine && !leadRow && !selRow && engine.lead && (engine.lead.pick || engine.lead.reason) ? engine.lead : null} ndFor={ndFor} a={a} openCall={openCall}
    then={<EngineBlock engine={engine ? { ...engine, lead: null } : engine} />} /> : null;
  const after = neu ? (<>
    {neuCard}
    {noteRows}
    {/* "Comes up closer to the date" and its count are a step of the well above (same words, same count, same door), so the old row for it
        stands down here: one list (12/17/2026). The plain look still draws it. */}
  </>) : (<>
    {card}
    <EngineBlock engine={engineRest} path={path} />
    {rest.length > 0 && <><h2 className="psh">Also open</h2>
      <PartRows data="open" rows={rest.map((r) => ({ key: 'call-' + r.id, label: r.label, sub: r.because || '', go: openCall(r.id) }))} /></>}
    {noteRows}
    <PartRows data="later" rows={[
      deferred.length ? { key: 'soon', label: 'Comes up closer to the date', val: String(deferred.length), go: a.calls } : null,
      locked.length ? { key: 'settled', label: 'Settled', sub: 'Change a call or note why you chose it', val: String(locked.length), go: a.calls } : null,
    ]} />
  </>);
  const go = {
    call: pick ? () => a.decide(nd, pick.value) : leadRow ? openCall(leadRow.id) : a.calls,
    ...engineGo(engine),
  };
  return (
    <PartPage {...common} part="calls" sub={neu ? null : 'Open choices the plan is waiting on'} question={null}
      // The old sheet's own guide sentence (HostShellV2, the Calls hero sub line).
      guide={neu ? null : (() => {
        const open = (board && board.open) || [];
        const od = open.filter((r) => r && r.status === 'overdue');
        const blocked = od.filter((r) => !r.assurance).length;
        const n = od.length;
        if (!open.length) return null;
        if (!n) return 'Each one settles in a tap below and reshapes the plan.';
        return n + (n === 1 ? ' is past its easy window' : ' are past their easy window') + (blocked ? ' — start there.' : ', so the plan is using our pick for now.');
      })()}
      hero={neu ? null : { label: 'Open now', figure: s.open ? s.open + ' to settle' : s.deferred ? 'Nothing needs you yet' : 'All settled' }}
      heading="Your calls, start to finish" hideEmptyPath={neu} path={neu ? { ...path, steps: [], action: leadRow || selRow ? null : path.action } : path}
      tap={tap}
      go={go} after={after} moreTitle={CALLS_TITLE}
      // canvas CL5 (?neu=1): the board's order, each row with what it does
      more={[neu ? [
        { key: 'pin', label: 'Pin a call to the top', sub: 'it leads until it’s settled', go: a.calls },
        { key: 'why', label: 'Note why you chose', sub: 'on any settled call', go: a.calls },
        { key: 'everything', label: 'Every call on one page', sub: 'open, closer to the date, settled', go: a.calls },
      ] : [
        { key: 'everything', label: 'Every call on one page', go: a.calls },
        { key: 'pin', label: 'Pin a call to the top', go: a.calls },
        { key: 'why', label: 'Note why you chose', go: a.calls },
      ]]} />
  );
}
