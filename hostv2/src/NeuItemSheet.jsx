// NeuItemSheet — an opened shopping line as a sheet (canvas SH3; owner 12/10/2026:
// "getting a little overwhelming. Rework."). ?neu=1 only: HostShellV2 builds the
// body from the line's own data and portals this into the open sheet, so an item
// never expands inline in the list.
//
// Same shell as ReceiptSheet: a scrim, a carved grabber, a title with Done, a swipe
// down or Escape closes, Tab stays inside. The foot (Skip / Got it) is pinned.
import { useEffect, useRef, useState } from 'react';
import useSwipeToClose from '@app/guestsKit/useSwipeToClose';

export function NeuItemSheet({ title, onDone, foot, children }) {
  const root = useRef(null);
  const swipe = useSwipeToClose(onDone, '.nis-grabber, .nis-head');
  useEffect(() => {
    const el = root.current;
    if (el) el.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); onDone(); return; }
      if (e.key !== 'Tab' || !root.current) return;
      const nodes = [...root.current.querySelectorAll('button:not(:disabled), input:not(:disabled), summary, a[href]')];
      if (!nodes.length) return;
      e.stopPropagation();
      const first = nodes[0]; const last = nodes[nodes.length - 1]; const a = document.activeElement;
      if (!root.current.contains(a)) { e.preventDefault(); first.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onDone]);
  return (
    <div className="nis-layer" data-item-sheet-layer>
      <div className="nis-scrim" onClick={onDone} />
      <div className="nis-sheet" role="dialog" aria-modal="true" aria-label={title} data-item-sheet tabIndex={-1} ref={root} {...swipe}>
        <div className="nis-grabber" aria-hidden="true" />
        <div className="nis-head">
          <h2 className="nis-title">{title}</h2>
          <button type="button" className="sheet-done" onClick={onDone}>Done</button>
        </div>
        <div className="nis-scroll">{children}</div>
        {foot ? <div className="nis-foot">{foot}</div> : null}
      </div>
    </div>
  );
}

// The amount as one line. Tapping it opens the knob (the engine's own stepper,
// passed in as children); tapping again puts it away.
export function NeuAmount({ text, label, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="nis-amt" data-amount-edit>
      <button type="button" className="nis-amt-line" aria-expanded={open} aria-label={label} onClick={() => setOpen((o) => !o)}>
        <span className="nis-amt-t">{text}</span>
        <span className="nis-amt-hint" aria-hidden="true">{open ? 'done' : 'change'}</span>
      </button>
      {open ? <div className="nis-amt-knob">{children}</div> : null}
    </div>
  );
}
