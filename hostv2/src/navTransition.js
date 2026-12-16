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

/** dir: 'forward' (a layer arrives) | 'back' (a layer leaves) | 'swap'. update: the state change. */
export function navigate(dir, update) {
  const d = typeof document !== 'undefined' ? document : null;
  if (!d || typeof d.startViewTransition !== 'function' || reducedMotion() || !fromAPerson()) { update(); return; }
  const root = d.documentElement;
  root.setAttribute('data-nav', dir);
  try {
    const t = d.startViewTransition(() => { flushSync(update); });
    const clear = () => { if (root.getAttribute('data-nav') === dir) root.removeAttribute('data-nav'); };
    t.finished.then(clear, clear);
  } catch { root.removeAttribute('data-nav'); update(); }
}

/** The direction of a layer change, from the layer before to the layer after. */
export const layerDir = (before, after) => (!after ? 'back' : !before ? 'forward' : 'swap');
