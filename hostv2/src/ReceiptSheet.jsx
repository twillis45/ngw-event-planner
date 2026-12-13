// ReceiptSheet — "Add the receipt total" (owner designs R2 and R6, 12/5/2026).
//
// A phone sheet (UX_12: a grabber and Done, a swipe down closes it, Done keeps
// what she typed as a draft) or, on an iPad's three panes, the detail pane
// (UX_13: "Save receipt" at the right of the pane's top bar, Cancel beside it).
// The same fields and figures in both: the total (decimal pad, Done key,
// focused on open), "Includes tax and any coupons.", a switch for the part that
// wasn't for the party, "For the party $X", the lines she typed (kept), and the
// rest shared live across this run's lines by lib/shoppingSpent receiptSplit,
// the one rule the save uses. One lit "Save receipt". Solo host: no payer yet.
// The draft lives in the shell, so it survives the sheet closing.
import { useEffect, useRef, useState } from 'react';
import useSwipeToClose from '@app/guestsKit/useSwipeToClose';
import { receiptSplit, receiptLines, shoppingLineCost } from '@app/lib/shoppingSpent';
import { formatCurrency as fmt } from '@app/lib/currency';

const nameOf = (it) => (it && (it.short || it.item)) || 'Item';
const items = (n) => n + (n === 1 ? ' item' : ' items');

export default function ReceiptSheet({ event, plan, draft, onChange, onSave, onDone, onCancel, pane = false }) {
  const root = useRef(null);
  const [touched, setTouched] = useState(false);
  const swipe = useSwipeToClose(onDone, '.rs-grabber, .rs-head');
  const title = draft.store ? draft.store + ' receipt' : 'Your receipt';
  const opts = { lineIds: draft.lineIds, notForParty: draft.notOn ? draft.not : 0, receiptId: draft.receiptId };
  const r = receiptSplit(event, plan, draft.total, opts);
  const scope = receiptLines(event, plan, opts);
  const ok = r.ids.length > 0;
  const est = scope.lines.reduce((t, it) => t + shoppingLineCost(it), 0);

  // Escape closes this, not the list under it; Tab stays inside it.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); (pane ? onCancel : onDone)(); return; }
      if (e.key !== 'Tab' || !root.current) return;
      const nodes = [...root.current.querySelectorAll('button:not(:disabled), input:not(:disabled)')];
      if (!nodes.length) return;
      e.stopPropagation();
      const first = nodes[0]; const last = nodes[nodes.length - 1]; const a = document.activeElement;
      if (!root.current.contains(a)) { e.preventDefault(); first.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [pane, onCancel, onDone]);

  const set = (k) => (e) => onChange({ [k]: e.target.value });
  const enter = (e) => { if (e.key === 'Enter') { e.preventDefault(); setTouched(true); e.currentTarget.blur(); } };
  const save = (
    <button type="button" className="cta rs-save" disabled={!ok} onClick={onSave}>Save receipt</button>
  );
  const kept = scope.kept;
  const body = (
    <div className="rs-content">
      <label className="rs-field">
        <span className="rs-l">Total</span>
        <span className="f-paid-box rs-box">$
          <input type="text" inputMode="decimal" enterKeyHint="done" autoComplete="off" aria-label="Total on the receipt"
            autoFocus placeholder={est > 0 ? String(Math.round(est + scope.typed)) : ''}
            value={draft.total} onChange={set('total')} onKeyDown={enter} onBlur={() => setTouched(true)} />
        </span>
      </label>
      <p className="fine rs-fine">Includes tax and any coupons.</p>
      {r.empty ? (
        <div className="rs-empty" data-rs-empty>
          <p className="rs-note">Nothing on this run is checked off with a price to share this total across.</p>
          <button type="button" className="cta" onClick={pane ? onCancel : onDone}>Back to the run</button>
        </div>
      ) : (
        <>
          <button type="button" role="switch" aria-checked={draft.notOn ? 'true' : 'false'} className="rs-switch"
            onClick={() => onChange({ notOn: !draft.notOn })}>
            <span className="rs-sw-l">Some of this wasn’t for the party</span>
            <span className="rs-sw" aria-hidden="true"><i /></span>
          </button>
          {draft.notOn ? (
            <label className="rs-field">
              <span className="rs-l">Not for the party</span>
              <span className="f-paid-box rs-box">$
                <input type="text" inputMode="decimal" enterKeyHint="done" autoComplete="off" aria-label="Not for the party"
                  value={draft.not} onChange={set('not')} onKeyDown={enter} onBlur={() => setTouched(true)} />
              </span>
            </label>
          ) : null}
          {r.total > 0 ? (
            <div className="rs-party" data-rs-party><span className="rs-pl">For the party</span><b className="rs-pa">{fmt(r.forParty)}</b></div>
          ) : null}
          {touched && r.refused ? <p className="rs-note rs-refused" role="alert" data-rs-refused>{r.refused}</p> : null}
          {kept.length ? (
            <section className="rs-sec" data-rs-kept>
              <h3 className="rs-h">Kept as you entered {kept.length === 1 ? 'it' : 'them'}</h3>
              {kept.map((it) => (
                <div className="rs-row" key={it.id}><span className="rs-n">{nameOf(it)}</span><span className="rs-amt">{fmt(shoppingLineCost(it))}</span></div>
              ))}
            </section>
          ) : null}
          <section className="rs-sec">
            <h3 className="rs-h">{ok ? 'The rest, shared across ' + items(r.ids.length) : 'Shared across ' + items(scope.lines.length) + ' by their estimates'}</h3>
            {(ok ? r.ids.map((id) => scope.lines.find((it) => it.id === id)) : scope.lines).filter(Boolean).map((it) => (
              <div className="rs-row" key={it.id} data-rs-share>
                <span className="rs-n">{nameOf(it)}<span className="rs-est">est. {fmt(shoppingLineCost(it))}</span></span>
                {ok ? <span className="rs-amt">{fmt(r.patch.foodLocked[it.id])}</span> : null}
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  );

  if (pane) {
    return (
      <div className="fopen fo-pane rs-pane" role="region" aria-label={title} data-receipt-sheet data-rs-pane ref={root}>
        <div className="fo-bar fo-pane-bar rs-bar" data-rs-bar>
          <span className="fo-name">{title}</span>
          <span className="rs-bar-acts">
            <button type="button" className="mini" onClick={onCancel}>Cancel</button>
            {r.empty ? null : save}
          </span>
        </div>
        {body}
      </div>
    );
  }
  return (
    <div className="rs-layer">
      <div className="rs-scrim" onClick={onDone} />
      <div className="rsheet" role="dialog" aria-modal="true" aria-label={title} data-receipt-sheet ref={root} {...swipe}>
        <div className="rs-grabber" data-rs-grabber aria-hidden="true" />
        <div className="rs-head">
          <strong className="rs-title">{title}</strong>
          <button type="button" className="sheet-done" onClick={onDone}>Done</button>
        </div>
        <div className="rs-scroll">{body}</div>
        {r.empty ? null : <div className="rs-foot">{save}</div>}
      </div>
    </div>
  );
}
