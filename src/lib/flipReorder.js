// ─── WHEN A RANKED LIST REORDERS, THE ROWS MOVE ─────────────────────────────
//
// The motion audit of 2026-08-21 found one axis where this app is genuinely
// behind the category, and it is continuity: nothing connected a before-state
// to an after-state. Sheet origin closed half of it. This is the other half,
// and it is the half that matters most for THIS product, because ranking is
// the whole thesis — the app's claim is that it knows what to do next, and it
// expresses that claim by ORDER.
//
// When the order changes and the rows cut, the host has to re-read the list to
// find out what happened. When the rows travel, they have already been told:
// that one dropped, this one rose, nothing else moved. Same information, no
// re-reading. That is not decoration; it is the difference between a list that
// reports a ranking and a list that shows a ranking changing.
//
// ── WHY FLIP AND NOT A TRANSITION ───────────────────────────────────────────
//
// Rows are laid out by the document flow, and flow position is not animatable.
// FLIP (First, Last, Invert, Play) sidesteps that: measure where each row was,
// let the browser lay out where it now is, apply a transform that puts it back
// where it started, then release the transform. The browser animates the
// release on the compositor. Nothing about layout is animated at any point.
//
// ── WHAT THIS DELIBERATELY DOES NOT DO ──────────────────────────────────────
//
// It does not animate rows that ARRIVE or LEAVE. An entering row has no
// previous position to travel from, and inventing one means picking a
// direction the data does not have. Entrances are the existing `cardin`
// stagger's job, and that is gated to a surface's arrival for its own reasons.
// This moves rows that persisted across a reorder, and nothing else.

/** Rows moved less than this are not moved at all. Sub-pixel and hairline
 *  shifts come from font metrics and subpixel layout, not from a ranking
 *  change, and animating them is visible as a shimmer on an idle screen. */
const MIN_TRAVEL = 4;

/** Above this many rows the cost of measuring every child each commit stops
 *  being worth the cue, and a long list reordering is a scroll problem rather
 *  than a continuity one. */
const MAX_ROWS = 40;

const prefersReducedMotion = () => {
  try {
    return typeof window !== 'undefined'
      && typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (_e) { return false; }
};

/**
 * measureRows(container, attr) -> Map<id, top>
 *
 * Vertical position only. These are full-width stacked rows; a horizontal
 * component would only ever be layout noise here, and carrying it would make
 * the "did it move" test fire on width changes that are not reorders.
 */
// WITHIN THE LIST, NOT ON THE SCREEN (11/24/2026). A row's position is read
// from the list's own top, so content above the list growing or shrinking (a
// late hero line, the weather landing) moves the list without counting as a
// reorder. Read on the screen, every row "travelled" 260ms back to where the
// list used to be, and a tap in that window landed on a moving target.
const listTop = (container) => {
  try { return typeof container.getBoundingClientRect === 'function' ? (container.getBoundingClientRect().top || 0) : 0; } catch (_e) { return 0; }
};

// A HIDDEN LIST HAS NO POSITIONS (#417 flip, 12/3/2026). Under display:none
// every rect reads 0, so a baseline taken there says every row sits at the top,
// and the moment the list is shown every row after the first "travels" down to
// where it always was (the new shell keeps the Then list mounted, hidden, on
// Next step). A list with no box records nothing; showing it plays nothing.
const isRendered = (container) => {
  try { return typeof container.getClientRects !== 'function' || container.getClientRects().length > 0; } catch (_e) { return true; }
};

export function measureRows(container, attr = 'data-flip') {
  const out = new Map();
  if (!container || typeof container.querySelectorAll !== 'function') return out;
  if (!isRendered(container)) return out;
  const nodes = container.querySelectorAll(`[${attr}]`);
  if (!nodes.length || nodes.length > MAX_ROWS) return out;
  const top0 = listTop(container);
  for (const el of nodes) {
    const id = el.getAttribute(attr);
    if (!id) continue;
    out.set(id, el.getBoundingClientRect().top - top0);
  }
  return out;
}

/**
 * playReorder(container, before, opts) -> number  (rows actually moved)
 *
 * Call in a LAYOUT effect, after the commit that changed the order, passing
 * the map captured before it. Returns the count so a caller (or a test) can
 * tell "nothing moved" from "it did not run".
 */
export function playReorder(container, before, opts) {
  const o = opts || {};
  const attr = o.attr || 'data-flip';
  const ms = o.ms || 260;
  const easing = o.easing || 'cubic-bezier(.2,0,0,1)';
  if (!container || !before || !before.size) return 0;
  // Reduced motion gets the new order instantly. This is a pure cue with no
  // information that is not already in the final position, so removing it
  // costs nothing — unlike the landing ring, which had to stay in a static
  // form because it is the only thing saying WHERE you landed.
  if (!o.force && prefersReducedMotion()) return 0;

  const nodes = container.querySelectorAll(`[${attr}]`);
  if (!nodes.length || nodes.length > MAX_ROWS) return 0;

  // A ROW TRAVELS ONLY WHEN WHAT IS ABOVE IT CHANGED (#417 flip, 12/3/2026).
  // A new offset alone is not a ranking change: the rows above it re-laid
  // (taller, wrapped, a narrower column), or a row arrived below it. A row
  // travels when the set of rows ranked above it differs: a reorder, or a row
  // arriving (or leaving) above it. Everything else is layout, and holds still.
  const byTop = (pairs) => pairs.sort((x, y) => x[1] - y[1]).map(([id]) => id);
  const ids = byTop(Array.from(nodes, (el) => [el.getAttribute(attr), el.getBoundingClientRect().top]));
  const was = byTop([...before.entries()]);
  const above = (order, id) => order.slice(0, order.indexOf(id)).join('\u0000');
  const sameAbove = (id) => above(ids, id) === above(was, id);

  const moved = [];
  const top0 = listTop(container);
  for (const el of nodes) {
    const id = el.getAttribute(attr);
    if (!id || !before.has(id)) continue;             // arrived: not our job
    if (sameAbove(id)) continue;                      // re-laid, not re-ranked
    const delta = before.get(id) - (el.getBoundingClientRect().top - top0);
    if (Math.abs(delta) < MIN_TRAVEL) continue;
    moved.push([el, delta]);
  }
  if (!moved.length) return 0;

  for (const [el, delta] of moved) {
    // INVERT: put it back where it was, with no transition, so this frame is
    // visually identical to the one before the reorder.
    el.style.transition = 'none';
    el.style.transform = `translateY(${delta}px)`;
  }
  // Force layout so the inverted position is committed before the transition
  // is attached. Without this the browser coalesces both writes and the row
  // arrives with no animation at all — the failure that makes FLIP look like
  // it "sometimes works".
  void container.offsetHeight;
  for (const [el] of moved) {
    // PLAY.
    el.style.transition = `transform ${ms}ms ${easing}`;
    el.style.transform = '';
  }
  return moved.length;
}

export const __test__ = { MIN_TRAVEL, MAX_ROWS };
