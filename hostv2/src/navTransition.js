// ─── THE EXIT: A PAGE LEAVES, IT IS NOT CUT (owner 12/17/2026: "screen transition on desktop a little jarring ... any click of tiles") ─────
// Back, Done and Escape closed a page in one frame. With the rail up (src/deskArrival.js) a close now goes through a View Transition (Chrome and
// Edge 111+, Safari 18+, Firefox 144+): the page beneath swaps at once and the panel that leaves fades out over it, --ms-fast (src/neu-nav.css,
// "ONE DESKTOP ARRIVAL AND EXIT"). Everywhere else (the phone and every layout under 1024, a browser without the API, reduced motion, and a
// change that no tap or key made: a timer, a restore, a deep link) the update simply happens, as it did. Only a LEAVING layer is a transition:
// an arrival has its own entrance, and wrapping it delayed the update a frame and broke the origin read (a first cut, 12/15/2026).
// It never waits: input is accepted at once, and a new change settles the one in flight.
import { flushSync } from 'react-dom';
import { onRail } from './deskArrival.js';

export const reducedMotion = () => { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch { return false; } };

// Only a tap or a key press moves a layer.
const fromAPerson = () => { try { const e = window.event; return !!e && /^(click|pointer|mouse|touch|key)/.test(e.type); } catch { return false; } };

// The update runs a frame after the tap (the browser captures the old page first). If anything else changes the layer in that frame, the waiting
// update must land FIRST (flushed, so the next layer mounts fresh), or it would close the layer that change just opened: settle() runs it now.
let waiting = null; let running = null;
export function settle() {
  if (running) { try { running.skipTransition(); } catch { /* done */ } running = null; }
  const w = waiting; waiting = null;
  if (w && !w.done) { w.done = true; try { flushSync(w.update); } catch { w.update(); } }
}

/** A layer leaves: run `update` (the state change) inside the exit. */
export function leave(update) {
  settle();
  const d = typeof document !== 'undefined' ? document : null;
  if (!d || typeof d.startViewTransition !== 'function' || reducedMotion() || !fromAPerson() || !onRail(d.querySelector('.stagewrap'))) { update(); return; }
  const root = d.documentElement;
  root.setAttribute('data-nav', 'back');
  const w = { update, done: false }; waiting = w;
  try {
    const t = d.startViewTransition(() => { if (!w.done) { w.done = true; flushSync(update); } if (waiting === w) waiting = null; });
    running = t;
    const clear = () => { if (running === t) running = null; if (root.getAttribute('data-nav') === 'back') root.removeAttribute('data-nav'); };
    t.finished.then(clear, clear);
    // A transition that cannot capture (two panels with one name, a hidden tab) rejects these; the update has already run.
    t.ready.catch(() => {}); t.updateCallbackDone.catch(() => {});
  } catch { waiting = null; root.removeAttribute('data-nav'); if (!w.done) { w.done = true; update(); } }
}

/** True when `after` closes the layer that `before` is (a null, or an updater that returns one). */
export const closes = (before, after) => !!before && !after;
