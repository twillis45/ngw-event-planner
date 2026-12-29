// useSiblingNav — next-through for one opened item (rules: nextThrough.js). No dependency: pointer events only.
//
//   const nav = useSiblingNav({ ids, currentId, onGo, noun: 'guest', name: guest.name });
//   <div {...nav.stageProps}> …the open item… </div>        // swipe + slide, vertical scroll untouched
//   <SiblingNav nav={nav} />                                  // Previous / "3 of 12" / Next
//
// `ids` is the list's own visible order. `onGo(id)` opens that item (the caller's own open call).
// What the host typed is kept first: the focused field is blurred before moving, so a field that saves
// on blur has saved (one rule: moving never drops input and never asks).
import { useCallback, useEffect, useRef, useState } from 'react';
import { haptic } from '@app/lib/feedback';
import { siblingsOf, settledId, stepLabel, announce, swipeDirection, isSidewaysDrag, keyDirection } from './nextThrough.js';

// Parts of an item that scroll or are dragged sideways themselves, or that belong to the sheet's own
// swipe-down handle: a swipe that starts there is theirs.
export const OWN_GESTURE = 'input, textarea, select, [contenteditable="true"], [data-no-sibling-swipe], .sheet-grabber, .sheet-head';

function scrollsSideways(el, stop) {
  for (let n = el; n && n !== stop; n = n.parentElement) {
    if (n.scrollWidth > n.clientWidth + 1) {
      const ox = getComputedStyle(n).overflowX;
      if (ox === 'auto' || ox === 'scroll') return true;
    }
  }
  return false;
}

// What the last step was, kept outside the hook: a screen that remounts per item (key={id}) still slides it in.
const step = { dir: null, viaKeys: false };

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
// The slide uses the app's own enter time (--ms-enter) and easing (--ease-out); nothing is spelled here.
const token = (name) => (typeof document !== 'undefined' ? getComputedStyle(document.documentElement).getPropertyValue(name).trim() : '');
const ms = (name) => { const v = parseFloat(token(name)); return Number.isFinite(v) ? v : 0; };

export default function useSiblingNav({ ids, currentId, onGo, noun = 'item', name = '', enabled = true, focusHeading = true, skipSwipe = '' }) {
  const s = siblingsOf(ids, currentId);
  const live = useRef({ ids, currentId, onGo, s });
  live.current = { ids, currentId, onGo, s };
  const lastIndex = useRef(s.index);
  const stage = useRef(null);
  const drag = useRef(null);
  const [said, setSaid] = useState('');

  // Remember where the open item sits, so a deleted or filtered-out item hands over to its neighbor.
  useEffect(() => { if (s.found) lastIndex.current = s.index; }, [s.found, s.index]);
  useEffect(() => {
    if (!enabled) return;
    const id = settledId(ids, currentId, lastIndex.current);
    if (id != null) { step.dir = null; onGo(id); }
  }, [ids, currentId, enabled]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = useCallback((d, how = 'key') => {
    const { s: cur, onGo: open } = live.current;
    const to = d === 'next' ? cur.nextId : cur.prevId;
    if (to == null) return false;
    const a = document.activeElement;
    if (a && a !== document.body && a.matches && a.matches('input, textarea, select, [contenteditable="true"]') && a.blur) a.blur();
    step.dir = d; step.viaKeys = how !== 'button';
    open(to);
    return true;
  }, []);

  // After the item changes: slide it in from the side it came from, say it, and (for arrows and swipes) land on its heading.
  useEffect(() => {
    if (!enabled || !s.found) return;
    const d = step.dir; const keys = step.viaKeys; step.dir = null; step.viaKeys = false;
    if (!d) return; // the first open, or an item that was not stepped to: the dialog's own title speaks
    setSaid(announce(noun, name, s.pos));
    const el = stage.current;
    if (el && d && !reduced() && el.animate) {
      const from = d === 'next' ? 28 : -28;
      el.animate([{ transform: `translateX(${from}px)`, opacity: 0 }, { transform: 'translateX(0)', opacity: 1 }],
        { duration: ms('--ms-enter'), easing: token('--ease-out') || 'ease-out' });
    }
    if (keys && focusHeading && el) {
      const h = el.querySelector('[data-sib-heading]');
      if (h) { if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    }
  }, [currentId, enabled]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!enabled) return undefined;
    const onKey = (e) => {
      const t = e.target || {};
      const d = keyDirection({ key: e.key, altKey: e.altKey, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey,
        defaultPrevented: e.defaultPrevented, targetTag: t.tagName, targetEditable: !!t.isContentEditable });
      if (d && go(d, 'key')) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled, go]);

  // THE SWIPE. Touch only. The page follows the finger once the move is clearly sideways, then either
  // commits (past the distance) or springs back. touch-action: pan-y (in the css) leaves vertical scroll to the browser.
  const onPointerDown = (e) => {
    if (!enabled || e.pointerType !== 'touch' || !live.current.s.showControls) return;
    if (e.target.closest && e.target.closest(skipSwipe ? OWN_GESTURE + ', ' + skipSwipe : OWN_GESTURE)) return;
    if (scrollsSideways(e.target, e.currentTarget)) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, on: false };
  };
  const onPointerMove = (e) => {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    g.dx = e.clientX - g.x; g.dy = e.clientY - g.y;
    if (!g.on && isSidewaysDrag(g)) {
      g.on = true;
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* not capturable */ }
    }
    if (g.on) {
      // Resist at an end: there is nothing beyond it.
      const blocked = (g.dx < 0 && !live.current.s.hasNext) || (g.dx > 0 && !live.current.s.hasPrev);
      e.currentTarget.style.transform = `translateX(${blocked ? g.dx / 4 : g.dx}px)`;
    }
  };
  const finish = (e, cancelled) => {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    drag.current = null;
    const el = e.currentTarget;
    const d = cancelled ? null : swipeDirection({ dx: g.dx, dy: g.dy, pointerType: 'touch', startX: g.x, viewportWidth: window.innerWidth });
    if (g.on) {
      try { el.releasePointerCapture(e.pointerId); } catch { /* already released */ }
      const back = el.getBoundingClientRect ? g.dx : 0;
      el.style.transform = '';
      // Snap back from where the finger let go (the commit slides the new item in instead).
      if (!d && back && !reduced() && el.animate) {
        el.animate([{ transform: `translateX(${back}px)` }, { transform: 'translateX(0)' }], { duration: ms('--ms-fast'), easing: token('--ease-out') || 'ease-out' });
      }
    }
    if (d && go(d, 'swipe')) haptic('select'); // the same tick the shopping line's own swipe gave (preview 12/15)
  };

  return {
    ...s, noun, said,
    goNext: () => go('next', 'button'),
    goPrev: () => go('prev', 'button'),
    nextLabel: stepLabel('next', noun, ids, currentId),
    prevLabel: stepLabel('prev', noun, ids, currentId),
    stageProps: {
      ref: stage, 'data-sib-stage': '',
      onPointerDown, onPointerMove, onPointerUp: (e) => finish(e, false), onPointerCancel: (e) => finish(e, true),
    },
  };
}
