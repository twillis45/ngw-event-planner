// ─── SWIPE DOWN TO CLOSE, ONE PLACE (UX_12 §2 and §8b) ───────────────────────
// A drag down that starts on a handle (the grabber or the sheet's head) follows
// the finger and closes the sheet past DISMISS_PX; a shorter one springs back.
// Rows, fields and buttons inside keep their own scrolling and taps. The kit's
// Sheet and hostv2's old section sheet both use this, so every sheet in the app
// moves the same way (wave 1, owner 11/29/2026).
import { useRef } from 'react';

export const DISMISS_PX = 90;

export default function useSwipeToClose(onDone, handle) {
  const done = useRef(onDone);
  done.current = onDone;
  const drag = useRef(null);
  const onPointerDown = (e) => {
    if (e.button > 0 || !e.target.closest(handle) || e.target.closest('button, a, input, select, textarea')) return;
    // No text selection from a handle drag: a selection left by one drag turns
    // the next into a native drag of that text, which cancels the pointer
    // (measured 11/29/2026: the second swipe on a sheet never closed it).
    e.preventDefault();
    drag.current = { y: e.clientY, dy: 0, id: e.pointerId };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* not capturable */ }
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    d.dy = Math.max(0, e.clientY - d.y);
    // `translate`, not `transform`: a sheet's rise animation fills `transform`,
    // and a filled animation outranks an inline style, so the sheet would not follow.
    e.currentTarget.style.translate = d.dy ? `0 ${d.dy}px` : '';
  };
  const onPointerUp = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    e.currentTarget.style.translate = '';
    if (d.dy > DISMISS_PX) done.current();
  };
  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp };
}
