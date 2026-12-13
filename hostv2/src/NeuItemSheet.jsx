// NeuItemSheet — an opened shopping line as a sheet (SH3, ?neu=1 only).
//
// The list stays where it was, dimmed behind; the item opens over it in the same
// sheet shell the rest of the app uses (a scrim, `.sheet[role=dialog]`, a grabber, a head with
// Done, a swipe down closes). The shell's one list sheet is not replaced, so closing
// brings the host back to the same scroll position in the list. While this is up the
// list sheet is inert, so Tab and taps stay here and Escape closes only this.
import { useEffect, useRef } from 'react';
import useSwipeToClose from '@app/guestsKit/useSwipeToClose';
import { Glyph } from './glyphs';

export default function NeuItemSheet({ title, onClose, children, foot, onPrev = null, onNext = null, pos = null, doneLabel = 'Done' }) {
  const root = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  const swipe = useSwipeToClose(() => close.current(), '.sheet-grabber, .sheet-head');
  // Sideways swipe on the body: left = next line, right = the one before (owner 12/10).
  // Only a clear sideways move counts, so scrolling and the store tray still work.
  const side = useRef(null);
  const nav = useRef({ onPrev, onNext });
  nav.current = { onPrev, onNext };
  const onTouchStart = (e) => {
    const t = e.touches && e.touches[0];
    if (!t || (e.target && e.target.closest && e.target.closest('input, textarea, .ni-tray, [data-buy-at]'))) { side.current = null; return; }
    side.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e) => {
    const s0 = side.current; side.current = null;
    const t = e.changedTouches && e.changedTouches[0];
    if (!s0 || !t) return;
    const dx = t.clientX - s0.x; const dy = t.clientY - s0.y;
    if (Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
    const f = dx < 0 ? nav.current.onNext : nav.current.onPrev;
    if (f) { try { if (navigator.vibrate) navigator.vibrate(6); } catch { /* no haptics */ } f(); }
  };

  useEffect(() => {
    const me = root.current;
    const opener = document.activeElement;
    const under = [...document.querySelectorAll('.sheet[role="dialog"]')].filter((n) => n !== me);
    under.forEach((n) => { n.inert = true; });
    if (me) me.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') {
        // A text field's own Escape (the amount box) cancels that edit first.
        const t = e.target;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
        e.preventDefault(); e.stopPropagation(); close.current();
        return;
      }
      if (e.key !== 'Tab' || !me) return;
      const nodes = [...me.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), summary')]
        .filter((n) => (n.offsetWidth > 0 || n.offsetHeight > 0) && !(n.closest('details:not([open])') && n.tagName !== 'SUMMARY'));
      if (!nodes.length) return;
      const first = nodes[0]; const last = nodes[nodes.length - 1]; const a = document.activeElement;
      if (!me.contains(a)) { e.preventDefault(); first.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      under.forEach((n) => { n.inert = false; });
      if (opener && typeof opener.focus === 'function' && document.contains(opener)) opener.focus();
    };
  }, []);

  return (
    <>
      <div className="sheet-scrim neu-item-scrim" onClick={() => close.current()} />
      <div className="sheet neu-item-sheet" role="dialog" aria-modal="true" aria-labelledby="neu-item-title" data-shop-item-sheet tabIndex={-1} ref={root} {...swipe}>
        <div className="sheet-body" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          <div className="sheet-grabber" aria-hidden="true" />
          <div className="sheet-head">
            <strong id="neu-item-title" role="heading" aria-level={2}>{title}</strong>
            {(onPrev || onNext) ? (
              <span className="ni-step" data-item-step>
                <button type="button" className="ni-step-k" aria-label="The item before" disabled={!onPrev} onClick={() => onPrev && onPrev()}><Glyph name="chevron" back /></button>
                {pos ? <span className="ni-step-pos">{pos}</span> : null}
                <button type="button" className="ni-step-k" aria-label="The next item" disabled={!onNext} onClick={() => onNext && onNext()}><Glyph name="chevron" /></button>
              </span>
            ) : null}
            <button type="button" className="sheet-done" onClick={() => close.current()}>{doneLabel}</button>
          </div>
          {children}
        </div>
        {foot}
      </div>
    </>
  );
}
