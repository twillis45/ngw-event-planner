// ─── SKIP A SUPPLY OR A RENTAL (owner approved 12/31/2026: e.g. folding chairs) ──────────────────────────────────
// The shopping list's way, for What to bring: swipe left (rowSwipe, touch only) or the button in the open row. A plan line is
// Skip (gray: it stays, out of the total); a line she added is Remove. A skipped row stays gray and a tap brings it back.
// Every word here is one the list already says. The engine reads event.capacitySkip; the shell owns the writes.
import { useRef, useState } from 'react';
import { swipeIntent, swipeOutcome, swipeLabel } from './rowSwipe';
import { OWN_GESTURE } from './useSiblingNav';

/** The row under the finger. Right has no meaning here (nothing is bought on this list). The swipe goes ON the row's own
 *  key (`children` draws it from these props): a wrapper would stand between the plate and its keys. */
export function SupplySwipe({ added, onSkip, onRemove, children }) {
  const at = useRef(null);
  const swiped = useRef(0);
  const [dx, setDx] = useState(null);
  const end = () => { at.current = null; setDx(null); };
  return children({
    className: 'supply-row' + (dx == null ? '' : ' swiping'),
    'data-supply-swipe': true,
    'data-no-sibling-swipe': true,
    style: dx == null ? undefined : { '--sx': dx + 'px' },
    onClickCapture: (e) => { if (Date.now() - swiped.current < 450) { e.preventDefault(); e.stopPropagation(); } },
    onPointerDown: (e) => {
      if (e.pointerType !== 'touch' || e.target.closest(OWN_GESTURE.replace(', [data-no-sibling-swipe]', ''))) return;
      at.current = { x: e.clientX, y: e.clientY, dx: 0, on: false };
    },
    onPointerMove: (e) => {
      const r = at.current;
      if (!r) return;
      const x = e.clientX - r.x;
      if (!r.on && swipeIntent({ dx: x, dy: e.clientY - r.y, pointerType: e.pointerType }) !== 'left') return;
      r.on = true; r.dx = Math.min(0, x);
      setDx(r.dx);
    },
    onPointerUp: (e) => {
      const r = at.current;
      end();
      if (!r || !r.on) return;
      swiped.current = Date.now();
      const out = swipeOutcome({ dx: r.dx, pointerType: e.pointerType }, { added }, false);
      if (out === 'skip') onSkip();
      else if (out === 'remove') onRemove();
    },
    onPointerCancel: end,
    under: dx == null || dx === 0 ? null : <span className={'fswipe-l left ' + swipeLabel('left', { added }).tone} aria-hidden="true">{swipeLabel('left', { added }).text}</span>,
  });
}

/** The button in the open row, with the list's own note. */
export function SupplySkipKey({ name, added, onSkip, onRemove }) {
  return (
    <div className="fo-skip" data-supply-skip>
      <div className="fo-skip-row">
        {added
          ? <button type="button" className="mini fo-remove" onClick={onRemove}>Remove {name}</button>
          : <button type="button" className="mini fo-skipb" onClick={onSkip}>Skip {name}</button>}
      </div>
      {added ? null : <p className="fo-note">Takes it out of the total. Tap its row to bring it back.</p>}
    </div>
  );
}

/** The skipped line, gray, at the foot of its list. */
export function SkippedSupply({ name, onRestore }) {
  return (
    <button type="button" className="row gk-go hp-row supply-skipped" data-supply-skipped aria-label={'Bring back ' + name} onClick={onRestore}>
      <span className="nm"><s>{name}</s> <span className="tag plan">skipped — tap to restore</span></span>
    </button>
  );
}
