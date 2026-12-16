// nextThrough — the pure rules of "next-through" (owner 12/15/2026: "guests lists should be swipe or
// click through to next"). When the host opens one item from a list she can move to the item before
// or after it without going back: Previous / Next keys, the arrow keys, or a sideways swipe.
//
// ONE RULE SET, kept here so no screen invents its own:
//   ORDER      the caller passes `ids` in the list's own visible order (its filter and sort already applied).
//   ENDS       no wrap. The first item has no Previous, the last has no Next (a disabled key, not a loop).
//   ALONE      0 or 1 item: no controls at all.
//   GONE       the open item left the list (deleted, or filtered out): show the item now sitting where it
//              was (the next one; the last when it was last), never a blank or the first.
//   SWIPE      touch only; left = next, right = previous; at least SWIPE_MIN_PX sideways, and sideways at
//              least SWIPE_DOMINANCE times the vertical move; one that starts within EDGE_PX of the screen
//              edge is the browser's back gesture, not ours.
//   WORDS      "Next guest, 4 of 12": the key names where it lands.

import { STEP_PX } from '@app/guestsKit/useSwipeStep';

/** Sideways distance, in px, that commits a swipe: the kit's one step distance (useSwipeStep), not a second number. */
export const SWIPE_MIN_PX = STEP_PX;
/** How much more sideways than vertical a move must be to count as a swipe. */
export const SWIPE_DOMINANCE = 1.5;
/** A touch that starts this close to the screen edge belongs to the browser's back gesture. */
export const EDGE_PX = 20;
/** Below this the finger has not decided yet: no drag follows, no scroll is claimed. */
export const SWIPE_START_PX = 10;

/** Where `currentId` sits in `ids`, and what is on either side. Ids compare as strings. */
export function siblingsOf(ids, currentId) {
  const list = Array.isArray(ids) ? ids : [];
  const at = list.findIndex((x) => String(x) === String(currentId));
  const count = list.length;
  return {
    count,
    index: at,
    found: at >= 0,
    prevId: at > 0 ? list[at - 1] : null,
    nextId: at >= 0 && at < count - 1 ? list[at + 1] : null,
    hasPrev: at > 0,
    hasNext: at >= 0 && at < count - 1,
    showControls: count > 1 && at >= 0,
    pos: at >= 0 && count > 0 ? (at + 1) + ' of ' + count : '',
  };
}

/** The id to show when the open item is no longer in the list; null when the list is empty or the item is still there. */
export function settledId(ids, currentId, lastIndex) {
  const list = Array.isArray(ids) ? ids : [];
  if (!list.length) return null;
  if (list.some((x) => String(x) === String(currentId))) return null;
  const at = Math.min(Math.max(Number.isInteger(lastIndex) ? lastIndex : 0, 0), list.length - 1);
  return list[at];
}

/** "Next guest, 4 of 12": the key's spoken name, with where it lands. */
export function stepLabel(dir, noun, ids, currentId) {
  const s = siblingsOf(ids, currentId);
  const to = dir === 'next' ? s.index + 1 : s.index - 1;
  const word = dir === 'next' ? 'Next' : 'Previous';
  if (!s.found || to < 0 || to >= s.count) return word + ' ' + noun;
  return word + ' ' + noun + ', ' + (to + 1) + ' of ' + s.count;
}

/** What the screen reader hears when the item changes. */
export function announce(noun, name, pos) {
  const n = String(noun || 'item');
  return (n.charAt(0).toUpperCase() + n.slice(1)) + (pos ? ' ' + pos : '') + (name ? ': ' + name : '');
}

/** 'next' | 'prev' | null: does this finger travel count as a swipe? */
export function swipeDirection({ dx, dy, pointerType, startX, viewportWidth } = {}) {
  if (pointerType !== 'touch') return null;
  const x = Number(dx) || 0; const y = Number(dy) || 0;
  if (Number.isFinite(startX) && Number.isFinite(viewportWidth)
    && (startX < EDGE_PX || startX > viewportWidth - EDGE_PX)) return null;
  if (Math.abs(x) < SWIPE_MIN_PX || Math.abs(x) < Math.abs(y) * SWIPE_DOMINANCE) return null;
  return x < 0 ? 'next' : 'prev';
}

/** Is the finger clearly moving sideways yet (so the page should follow it, and not scroll)? */
export function isSidewaysDrag({ dx, dy } = {}) {
  const x = Math.abs(Number(dx) || 0); const y = Math.abs(Number(dy) || 0);
  return x >= SWIPE_START_PX && x >= y * SWIPE_DOMINANCE;
}

/** The arrow keys, only when the host is not typing and no modifier is held. */
export function keyDirection({ key, altKey, ctrlKey, metaKey, shiftKey, defaultPrevented, targetTag, targetEditable } = {}) {
  if (defaultPrevented || altKey || ctrlKey || metaKey || shiftKey) return null;
  const tag = String(targetTag || '').toUpperCase();
  if (targetEditable || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return null;
  if (key === 'ArrowRight') return 'next';
  if (key === 'ArrowLeft') return 'prev';
  return null;
}
