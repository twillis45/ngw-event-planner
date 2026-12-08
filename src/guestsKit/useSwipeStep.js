// ─── A SIDEWAYS SWIPE STEPS ONE CARD (owner-approved invite renders, 12/4/2026)
// The kit's one side-to-side gesture: a horizontal drag follows the finger,
// and past STEP_PX it steps one card (left: next, right: previous); a shorter
// one springs back. A drag that starts mostly vertical is the page's scroll and
// is left alone (the element sets touch-action: pan-y). Every swipe has a tap
// equivalent on the page that uses it (UX_12): this hook is never the only way.
// THE STEP FOLLOWS THE CARD (12/6/2026): STEP_PX, or a third of the card when
// the card is narrower than three of them. The looks deck scales the whole
// invite to the room above its controls, so on a short landscape window the
// card is 71px wide and a swipe across it is 43px, which a fixed 48px sprang
// back. `item` is the card's ref; without one, the swiped element is the card.
import { useRef, useState } from 'react';

export const STEP_PX = 48;
export const stepPx = (width) => (width > 0 ? Math.min(STEP_PX, width / 3) : STEP_PX);

export default function useSwipeStep(onStep, item) {
  const st = useRef(null);
  const [dx, setDx] = useState(0);
  const step = useRef(onStep);
  step.current = onStep;
  const end = () => {
    const s = st.current; st.current = null;
    if (!s || !s.sideways) { setDx(0); return; }
    const d = s.dx; setDx(0);
    if (d <= -s.step) step.current(1); else if (d >= s.step) step.current(-1);
  };
  const handlers = {
    onPointerDown: (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const card = (item && item.current) || e.currentTarget;
      st.current = { x: e.clientX, y: e.clientY, dx: 0, sideways: null, id: e.pointerId, el: e.currentTarget, step: stepPx(card.getBoundingClientRect().width) };
    },
    onPointerMove: (e) => {
      const s = st.current; if (!s || s.id !== e.pointerId) return;
      const ddx = e.clientX - s.x, ddy = e.clientY - s.y;
      if (s.sideways === null) {
        if (Math.abs(ddx) < 8 && Math.abs(ddy) < 8) return;
        s.sideways = Math.abs(ddx) > Math.abs(ddy);
        if (!s.sideways) { st.current = null; return; }
        try { s.el.setPointerCapture(e.pointerId); } catch { /* capture is a nicety */ }
      }
      s.dx = ddx; setDx(ddx);
    },
    onPointerUp: end,
    onPointerCancel: () => { st.current = null; setDx(0); },
  };
  return { dx, handlers };
}
