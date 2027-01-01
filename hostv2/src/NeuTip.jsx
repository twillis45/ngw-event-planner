// ─── THE TIP ON ONE BOOKED HIRE OR MEAL (W24; words owner-approved 1/1/2027) ───
// The row says where the tip stands; tapping it asks how much. Every word comes from lib/tips, and the write goes
// through the card's own writer, so the saved line carries its Undo.
import { useState } from 'react';
import * as T from '@app/lib/tips';
import { typedMoney } from '@app/lib/vendorMoney';

export default function NeuTip({ v, event, write }) {
  const [open, setOpen] = useState(false);
  const [amt, setAmt] = useState('');
  const meal = T.tipKind(v) === 'restaurant';
  const state = T.tipState(v);
  const save = (patch, msg) => { setOpen(false); write(v.id, patch, msg); };
  const n = typedMoney(amt);
  const add = () => { if (Number(n) > 0) save({ tip: Number(n), tipNone: false, tipOnBill: false }, T.tipAddedLine(Number(n))); };
  return (
    <div data-tip={v.id} onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} style={{ width: '100%', margin: '0 0 var(--sp-2)' }}>
      <button type="button" className="mini" data-tip-row aria-expanded={open} style={{ minHeight: 'var(--tap-min)' }}
        onClick={() => { setAmt(v.tip ? String(v.tip) : ''); setOpen(!open); }}><b>Tip</b> · {T.tipRowWords(v)}</button>
      {state === 'open' && !open && (meal ? (<>
        <p className="grounding" data-tip-line>{T.restaurantTipLine(event, v)}</p>
        <p className="grounding">{T.TIP_CHECK_BILL}</p>
        <button type="button" className="mini" data-tip-onbill style={{ minHeight: 'var(--tap-min)' }}
          onClick={() => save({ tipOnBill: true, tipNone: false, tip: null }, 'Tip · Already on the bill')}>{T.TIP_ON_BILL}</button>
      </>) : <p className="grounding" data-tip-line>{T.tipAskLine(v)}</p>)}
      {open && (<>
        <label className="of vd-label" htmlFor={'tip-' + v.id}>{T.tipHowMuch(v)}</label>
        <input id={'tip-' + v.id} className="field" type="text" inputMode="decimal" autoComplete="off" value={amt}
          onChange={(e) => setAmt(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') add(); }} />
        <div className="actions-row">
          <button type="button" className="mini" data-tip-add disabled={!(Number(n) > 0)} onClick={add}>{T.TIP_ADD}</button>
          <button type="button" className="mini" data-tip-none onClick={() => save({ tip: null, tipNone: true, tipOnBill: false }, T.tipNoneLine(v))}>{T.TIP_NONE}</button>
        </div>
      </>)}
    </div>
  );
}
