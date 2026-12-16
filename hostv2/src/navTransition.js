// ─── ONE PAGE-TRANSITION RECIPE (motion round 1, owner 12/15/2026 19:12: "page transitions") ───────────────────────────────────────
// Before: a part page rose in (457 ms) with a horizontal push stacked on it, and closing it was a hard cut. Now every layer change
// (a sheet or a part page opening, closing or swapping) goes through ONE function. Where the browser has the View Transitions API
// (Chrome and Edge 111+, Safari 18+, Firefox 144+) the layer that leaves is animated out by src/neu-nav.css (transform and opacity,
// the --ms-base token); everywhere else, and under prefers-reduced-motion, the update simply happens (the plain fallback is none).
// It never waits: the update runs inside the transition callback, input is accepted at once, and a new call cuts the old one short.
import { flushSync } from 'react-dom';

export const reducedMotion = () => { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch { return false; } };

// Only a tap or a key press moves a layer: an update from a timer, a restore or a deep link (no current user event) just happens.
const fromAPerson = () => { try { const e = window.event; return !!e && /^(click|pointer|mouse|touch|key)/.test(e.type); } catch { return false; } };

// The update runs a frame after the tap (the browser captures the old page first). If anything else changes the layer in that frame, the waiting
// update must land FIRST (and be painted into the DOM, so the next layer mounts fresh and measures its own origin) or it would close the layer that tap just opened: settle() runs it now, flushed.
let waiting = null; let running = null;
// A new tap cuts the old transition short (interruptible): the leaving layer's overlay ends at once and the page is live again.
export function settle() { if (running) { try { running.skipTransition(); } catch { /* done */ } running = null; } const w = waiting; waiting = null; if (w && !w.done) { w.done = true; try { flushSync(w.update); } catch { w.update(); } } }

/** dir: 'forward' (a layer arrives) | 'back' (a layer leaves) | 'swap'. update: the state change. */
export function navigate(dir, update) {
  settle();
  const d = typeof document !== 'undefined' ? document : null;
  if (!d || typeof d.startViewTransition !== 'function' || reducedMotion() || !fromAPerson()) { update(); return; }
  const root = d.documentElement;
  root.setAttribute('data-nav', dir);
  const w = { update, done: false }; waiting = w;
  try {
    const t = d.startViewTransition(() => { if (!w.done) { w.done = true; flushSync(update); } if (waiting === w) waiting = null; });
    running = t;
    const clear = () => { if (running === t) running = null; if (root.getAttribute('data-nav') === dir) root.removeAttribute('data-nav'); };
    t.finished.then(clear, clear);
  } catch { waiting = null; root.removeAttribute('data-nav'); if (!w.done) { w.done = true; update(); } }
}

/** The direction of a layer change, from the layer before to the layer after. */
export const layerDir = (before, after) => (!after ? 'back' : !before ? 'forward' : 'swap');
