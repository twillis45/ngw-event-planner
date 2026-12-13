// ─── SHOPPING, ONE AT A TIME (canvas S1 / S6; S5 records the pick as S2 + S1; ?neu=1) ──
// In the cart, not on the list: the next line as one big round key, "Next in the cart" above it and "Tap when it's in
// the cart" below. Tap it and it is bought (the list's own check-off, same write); Skip puts it at the back for this pass,
// List goes back to the list. When nothing is left the store is done. The lines are the store run's own, passed in.
import { useState } from 'react';
import { createPortal } from 'react-dom';

import './neu-shop.css';

export default function NeuOneAtATime({ title, lines, bought, total, onBought, onClose }) {
  const [passed, setPassed] = useState([]);       // ids put at the back, oldest first
  const ordered = [...lines.filter((l) => !passed.includes(l.id)), ...passed.map((id) => lines.find((l) => l.id === id)).filter(Boolean)];
  const cur = ordered[0] || null;
  const next = ordered[1] || null;
  const pct = total ? Math.round((bought / total) * 100) : 100;
  const view = (
    <div className="neu-oaat" data-neu-oaat role="dialog" aria-modal="true" aria-label={title + ', one at a time'}>
      <div className="neu-oaat-head">
        <h1 className="neu-oaat-title">{title}</h1>
        <span className="neu-oaat-count" data-oaat-count>{bought} of {total}</span>
      </div>
      <div className="neu-oaat-well" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={bought} aria-label="In the cart"><span style={{ width: pct + '%' }} /></div>
      <div className="neu-oaat-mid">
        {cur ? (<>
          <p className="neu-oaat-cap">Next in the cart</p>
          <button type="button" className="neu-oaat-key" data-oaat-key onClick={() => onBought(cur.id)}>
            <span className="neu-oaat-name">{cur.name}</span>
            {cur.amount ? <span className="neu-oaat-amt">{cur.amount}</span> : null}
          </button>
          <p className="neu-oaat-cap">Tap when it’s in the cart</p>
        </>) : (<>
          <p className="neu-oaat-done" data-oaat-done>{title} is done</p>
          <p className="neu-oaat-cap">Everything on this run is in the cart.</p>
        </>)}
      </div>
      <div className="neu-oaat-foot">
        {cur && next ? <button type="button" className="neu-oaat-link" data-oaat-skip onClick={() => setPassed((p) => [...p, cur.id])}>Skip</button> : <span />}
        {next ? <span className="neu-oaat-then" data-oaat-then>then {next.name}</span> : <span />}
        <button type="button" className="neu-oaat-link" data-oaat-list onClick={onClose}>List</button>
      </div>
    </div>
  );
  // The sheet it is opened from can be a transformed side panel: draw it from the app's own root so it fills the screen.
  const root = typeof document !== 'undefined' ? document.querySelector('[data-neu]') : null;
  return root ? createPortal(view, root) : view;
}
