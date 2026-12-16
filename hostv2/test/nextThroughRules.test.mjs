// ─── NEXT-THROUGH: ONE SET OF RULES (owner 12/15/2026) ───────────────────────
// Opening one item from a list, the host moves to the next or previous one without going back.
// These are the rules every screen shares (hostv2/src/nextThrough.js): order, ends, one item, an item
// that left the list, the swipe, the arrow keys, the spoken words.
import { describe, it, expect } from 'vitest';
import { siblingsOf, settledId, stepLabel, announce, swipeDirection, isSidewaysDrag, keyDirection, SWIPE_MIN_PX, EDGE_PX } from '../src/nextThrough.js';

const ids = ['a', 'b', 'c', 'd'];

describe('where the open item sits', () => {
  it('follows the list order and says "3 of 4"', () => {
    const s = siblingsOf(ids, 'c');
    expect(s).toMatchObject({ index: 2, count: 4, prevId: 'b', nextId: 'd', hasPrev: true, hasNext: true, pos: '3 of 4', showControls: true });
  });
  it('first item: no Previous. Last item: no Next. No wrap.', () => {
    expect(siblingsOf(ids, 'a')).toMatchObject({ hasPrev: false, prevId: null, hasNext: true, pos: '1 of 4' });
    expect(siblingsOf(ids, 'd')).toMatchObject({ hasNext: false, nextId: null, hasPrev: true, pos: '4 of 4' });
  });
  it('one item or none: no controls', () => {
    expect(siblingsOf(['a'], 'a').showControls).toBe(false);
    expect(siblingsOf([], 'a').showControls).toBe(false);
    expect(siblingsOf(undefined, 'a').showControls).toBe(false);
  });
  it('compares ids as strings (a number id and its text are one item)', () => {
    expect(siblingsOf([1, 2, 3], '2')).toMatchObject({ index: 1, prevId: 1, nextId: 3 });
  });
  it('a filtered list is the list: next follows the visible order, not the full one', () => {
    const visible = ['d', 'a']; // e.g. sorted or filtered by the host
    expect(siblingsOf(visible, 'd').nextId).toBe('a');
    expect(siblingsOf(visible, 'a').prevId).toBe('d');
  });
  it('a 300 item list is fine at both ends', () => {
    const big = Array.from({ length: 300 }, (_, i) => 'g' + i);
    expect(siblingsOf(big, 'g299')).toMatchObject({ pos: '300 of 300', hasNext: false });
    expect(siblingsOf(big, 'g0')).toMatchObject({ pos: '1 of 300', hasPrev: false });
  });
});

describe('the open item left the list', () => {
  it('nothing to do while it is still there', () => { expect(settledId(ids, 'b', 1)).toBe(null); });
  it('deleted from the middle: the item now in its place (the one that followed it)', () => {
    expect(settledId(['a', 'c', 'd'], 'b', 1)).toBe('c');
  });
  it('deleted from the end: the new last item', () => {
    expect(settledId(['a', 'b', 'c'], 'd', 3)).toBe('c');
  });
  it('filtered out from the front: the new first item', () => {
    expect(settledId(['b', 'c'], 'a', 0)).toBe('b');
  });
  it('the list emptied: nothing to show', () => { expect(settledId([], 'a', 0)).toBe(null); });
  it('no remembered place: the first item, never undefined', () => { expect(settledId(['x', 'y'], 'gone', undefined)).toBe('x'); });
});

describe('the words', () => {
  it('names where the key lands', () => {
    expect(stepLabel('next', 'guest', ids, 'c')).toBe('Next guest, 4 of 4');
    expect(stepLabel('prev', 'guest', ids, 'c')).toBe('Previous guest, 2 of 4');
  });
  it('an end key says only its name', () => {
    expect(stepLabel('next', 'guest', ids, 'd')).toBe('Next guest');
    expect(stepLabel('prev', 'guest', ids, 'a')).toBe('Previous guest');
  });
  it('the live line carries the kind, the place and the name', () => {
    expect(announce('guest', 'Rosa Lane', '3 of 12')).toBe('Guest 3 of 12: Rosa Lane');
  });
});

describe('a swipe', () => {
  const t = (o) => swipeDirection({ pointerType: 'touch', startX: 200, viewportWidth: 390, ...o });
  it('left is next, right is previous', () => {
    expect(t({ dx: -80, dy: 5 })).toBe('next');
    expect(t({ dx: 80, dy: -5 })).toBe('prev');
  });
  it('too short is a tap or a nudge', () => { expect(t({ dx: -(SWIPE_MIN_PX - 1), dy: 0 })).toBe(null); });
  it('mostly vertical is a scroll', () => {
    expect(t({ dx: -60, dy: 50 })).toBe(null);
    expect(t({ dx: -60, dy: 39 })).toBe('next'); // 60 >= 39 * 1.5
    expect(t({ dx: -60, dy: 41 })).toBe(null);
  });
  it('a mouse or a pen never swipes', () => {
    expect(swipeDirection({ dx: -200, dy: 0, pointerType: 'mouse' })).toBe(null);
    expect(swipeDirection({ dx: -200, dy: 0, pointerType: 'pen' })).toBe(null);
  });
  it('one that starts at the screen edge is the browser back gesture', () => {
    expect(t({ dx: 90, dy: 0, startX: EDGE_PX - 1 })).toBe(null);
    expect(t({ dx: -90, dy: 0, startX: 390 - EDGE_PX + 1 })).toBe(null);
    expect(t({ dx: 90, dy: 0, startX: EDGE_PX })).toBe('prev');
  });
  it('the page starts following the finger only once it is clearly sideways', () => {
    expect(isSidewaysDrag({ dx: 6, dy: 0 })).toBe(false);
    expect(isSidewaysDrag({ dx: 30, dy: 30 })).toBe(false);
    expect(isSidewaysDrag({ dx: 30, dy: 10 })).toBe(true);
  });
});

describe('the arrow keys', () => {
  it('move on when the host is not typing', () => {
    expect(keyDirection({ key: 'ArrowRight', targetTag: 'BUTTON' })).toBe('next');
    expect(keyDirection({ key: 'ArrowLeft', targetTag: 'DIV' })).toBe('prev');
  });
  it('leave a text field alone (the arrows move the cursor there)', () => {
    expect(keyDirection({ key: 'ArrowRight', targetTag: 'INPUT' })).toBe(null);
    expect(keyDirection({ key: 'ArrowLeft', targetTag: 'textarea' })).toBe(null);
    expect(keyDirection({ key: 'ArrowLeft', targetTag: 'SELECT' })).toBe(null);
    expect(keyDirection({ key: 'ArrowLeft', targetTag: 'DIV', targetEditable: true })).toBe(null);
  });
  it('leave a shortcut alone', () => {
    expect(keyDirection({ key: 'ArrowRight', metaKey: true })).toBe(null);
    expect(keyDirection({ key: 'ArrowRight', altKey: true })).toBe(null);
    expect(keyDirection({ key: 'ArrowRight', defaultPrevented: true })).toBe(null);
    expect(keyDirection({ key: 'a' })).toBe(null);
  });
});
