// NeuItemSheet — an opened shopping line as a sheet (SH3, ?neu=1 only).
//
// The list stays where it was, dimmed behind; the item opens over it in the same
// sheet shell the rest of the app uses (a scrim, `.sheet[role=dialog]`, a grabber, a head with
// Done, a swipe down closes). The shell's one list sheet is not replaced, so closing
// brings the host back to the same scroll position in the list. While this is up the
// list sheet is inert, so Tab and taps stay here and Escape closes only this.
import { focusKeepScroll } from './focusKeepScroll.js';
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import useSwipeToClose from '@app/guestsKit/useSwipeToClose';
import useSiblingNav from './useSiblingNav';
import SiblingNav from './SiblingNav.jsx';

export default function NeuItemSheet({ title, onClose, children, foot, ids = null, currentId = null, onGo = () => {}, doneLabel = 'Done' }) {
  const root = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  const swipe = useSwipeToClose(() => close.current(), '.sheet-grabber, .sheet-head');
  // Next-through (owner 12/10, then 12/15): the one shared recipe (useSiblingNav): left = next line, right = the one before,
  // the arrow keys, and the keys in the head. `stageProps` also keeps a swipe off the store tray and the amount box.
  const nav = useSiblingNav({ ids, currentId, onGo, noun: 'item', name: title, enabled: !!ids, focusHeading: false, skipSwipe: '.ni-tray, [data-buy-at]' });

  useEffect(() => {
    const me = root.current;
    const opener = document.activeElement;
    const under = [...document.querySelectorAll('.sheet[role="dialog"]')].filter((n) => n !== me);
    under.forEach((n) => { n.inert = true; });
    if (me) focusKeepScroll(me);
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
      if (opener && typeof opener.focus === 'function' && document.contains(opener)) focusKeepScroll(opener);
    };
  }, []);

  const view = (
    <>
      <div className="sheet-scrim neu-item-scrim" onClick={() => close.current()} />
      <div className="sheet neu-item-sheet" role="dialog" aria-modal="true" aria-labelledby="neu-item-title" data-shop-item-sheet tabIndex={-1} ref={root} {...swipe}>
        <div className="sheet-body" {...nav.stageProps}>
          <div className="sheet-grabber" aria-hidden="true" />
          <div className="sheet-head">
            <strong id="neu-item-title" role="heading" aria-level={2} data-sib-heading>{title}</strong>
            <SiblingNav nav={nav} className="ni-step" />
            <button type="button" className="sheet-done" onClick={() => close.current()}>{doneLabel}</button>
          </div>
          {children}
        </div>
        {foot}
      </div>
    </>
  );
  // Every placement rule for a sheet (the rail's offset, the docked card's column) is written against the stage, so a sheet drawn from inside a
  // page column (the hiring page's paste sheet) took the stage's `left` inside a column a third as wide and was 0px wide (HR10, 1024). Drawn from the
  // stage, as the shell draws its own sheets: one place a sheet is laid out from.
  const stage = typeof document !== 'undefined' ? document.querySelector('.stagewrap') : null;
  return stage ? createPortal(view, stage) : view;
}
