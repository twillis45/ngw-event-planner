// ─── A NAME DRAGGED ONTO A TABLE (owner 12/15/2026: "dragging name to table list table doesn't work") ─────────
// One drop rule for every place a table is drawn: a table is anything carrying data-seat-drop="<number>" (the Seats page's
// drawn table, a floor-plan puck, a row in the sheet's list). The write is NOT here: the caller's onDrop is the shell's own
// seatGuestAt (a.seatGuest), the same one a tap uses, so there is one source and one refusal rule.
// Pointer events, so a mouse, a finger and a pencil share one path (HTML5 drag-and-drop has no touch). The moved distance gates it:
// under 6px is a tap and the click still chooses the name.
import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const THRESHOLD = 6;

// The table under a point, or null. elementsFromPoint, so the ghost and anything lying over a table is looked through.
export const dropAt = (x, y) => {
  const els = (typeof document !== 'undefined' && document.elementsFromPoint(x, y)) || [];
  for (const el of els) {
    const d = el.closest ? el.closest('[data-seat-drop]') : null;
    if (d) return { el: d, number: Number(d.getAttribute('data-seat-drop')) };
  }
  return null;
};

// The table the pointer is over glows (data-drop-hot); moving off, or letting go, puts it out.
export const hotOnly = (cur, next) => {
  if (cur && cur !== next) cur.removeAttribute('data-drop-hot');
  if (next && next !== cur) next.setAttribute('data-drop-hot', '');
  return next;
};

// onDrop(guest, tableNumber) is called when a real drag ends on a table. `bind(g)` goes on the wrapper of the name.
export function useNameDrag(onDrop) {
  const [drag, setDrag] = useState(null);
  const justDragged = useRef(false);
  const bind = (g) => ({
    style: { touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' },
    onPointerDown: (e) => {
      if (e.button != null && e.button !== 0) return;
      justDragged.current = false;
      const start = { x: e.clientX, y: e.clientY };
      let moved = false; let hot = null;
      const end = (ev, drop) => {
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', cancel);
        hot = hotOnly(hot, null);
        if (moved && drop) { const t = dropAt(ev.clientX, ev.clientY); if (t) onDrop(g, t.number); }
        setDrag(null);
        setTimeout(() => { justDragged.current = false; }, 0);
      };
      const move = (ev) => {
        if (!moved && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < THRESHOLD) return;
        moved = true; justDragged.current = true;
        const t = dropAt(ev.clientX, ev.clientY);
        hot = hotOnly(hot, t ? t.el : null);
        setDrag({ id: g.id, name: g.name, x: ev.clientX, y: ev.clientY });
      };
      const up = (ev) => end(ev, true);
      const cancel = (ev) => end(ev, false);
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', cancel);
    },
    // the click that ends a drag is not a tap: it must not also choose the name
    onClickCapture: (e) => { if (justDragged.current) { e.stopPropagation(); e.preventDefault(); } },
  });
  const ghost = drag ? createPortal(<div className="seat-ghost" style={{ left: drag.x, top: drag.y }} aria-hidden="true">{drag.name}</div>, document.body) : null;
  return { drag, bind, ghost };
}
