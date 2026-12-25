// ─── ONE LANDING FOR EVERY "GO FILL THIS IN" CTA (owner 12/13/2026) ───
// Every executor that sends a host to a control ends here: wait for the control to be on screen (a sheet or part page mounts after the tap),
// scroll it clear of the fixed chrome, move the keyboard focus to it, and mark it [data-landed] so the halo draws even when the browser
// would not (programmatic focus after a mouse or touch tap does not match :focus-visible on a button, a row or a well; see the rule in
// neu-fields.css). Ring colour, width and offset live in CSS; nothing here sets a style.
const VISIBLE = (el) => !!el && el.isConnected && !el.closest('[inert]') && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
const clearMark = () => { try { document.querySelectorAll('[data-landed]').forEach((e) => e.removeAttribute('data-landed')); } catch { /* no DOM */ } };

/** Land on one element now: scroll (smooth, centered, margin set by CSS), focus without a second scroll, mark it. */
export function landOn(el) {
  if (!VISIBLE(el)) return false;
  clearMark();
  try { el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' }); } catch { try { el.scrollIntoView(); } catch { /* no scroll */ } }
  try { el.focus({ preventScroll: true }); } catch { /* focus is best-effort */ }
  if (document.activeElement !== el) return false;
  el.setAttribute('data-landed', '');
  // A phone keyboard opens AFTER the landing and shrinks the screen (owner 12/25/2026: the field has to be seen with the keyboard open):
  // while the landed control holds the focus, a change of the visible height scrolls it back into view.
  const view = window.visualViewport || window;
  const keep = () => { try { el.scrollIntoView({ block: 'center', inline: 'nearest' }); } catch { /* no scroll */ } };
  view.addEventListener('resize', keep);
  const off = () => { el.removeAttribute('data-landed'); el.removeEventListener('blur', off); view.removeEventListener('resize', keep); };
  el.addEventListener('blur', off);
  return true;
}

/**
 * Wait (up to `timeout` ms) for the first of `selectors` to be on screen, then land on it. A screen's own open-focus (a dialog focusing its
 * container) can run after the first try, so the landing is asserted once more a beat later if focus was taken off the control.
 * Returns a cancel function. Never throws; no selector or no match leaves the screen that opened as the landing.
 */
export function focusLanding(selectors, { timeout = 2200, root = document } = {}) {
  const list = (Array.isArray(selectors) ? selectors : [selectors]).filter(Boolean);
  if (!list.length || typeof document === 'undefined') return () => {};
  let stop = false; let landed = null; const t0 = Date.now();
  const find = () => { for (const s of list) { const el = [...root.querySelectorAll(s)].find(VISIBLE); if (el) return el; } return null; };
  const tick = () => {
    if (stop) return;
    const el = find();
    if (el && !landed && landOn(el)) { landed = el; setTimeout(() => { if (!stop && landed && landed.isConnected && VISIBLE(landed) && document.activeElement !== landed && (document.activeElement === document.body || !document.activeElement || document.activeElement.matches('[role=dialog], .gk, .partpage, .sheet'))) landOn(landed); }, 450); return; }
    if (Date.now() - t0 < timeout) setTimeout(tick, 60);
  };
  setTimeout(tick, 0);
  return () => { stop = true; };
}
