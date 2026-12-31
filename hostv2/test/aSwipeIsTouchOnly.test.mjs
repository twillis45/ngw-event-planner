// ─── A SWIPE ON THE LIST IS TOUCH ONLY (shopping package slice 4, 12/4/2026) ──
// At the store: swipe right = bought (with Undo); swipe left = Skip for a plan
// line (gray: it keeps the line and takes it out of the total; owner 12/4/2026:
// skipping is not a warning) or Remove for
// a line she added (red: it deletes her own line). A trackpad's sideways
// scroll arrives as a mouse/wheel, never as touch, so it never swipes.
import { describe, it, expect } from 'vitest';
import { swipeIntent, swipeOutcome, swipeLabel, swipeHint, SWIPE_COMMIT } from '../src/rowSwipe.js';

describe('swipeIntent', () => {
  it('only a touch pointer swipes', () => {
    expect(swipeIntent({ dx: 60, dy: 2, pointerType: 'touch' })).toBe('right');
    expect(swipeIntent({ dx: 60, dy: 2, pointerType: 'mouse' })).toBeNull();
    expect(swipeIntent({ dx: 60, dy: 2, pointerType: 'pen' })).toBeNull();
    expect(swipeIntent({ dx: 60, dy: 2 })).toBeNull();
  });
  it('a mostly vertical drag is a scroll, and a small one is a tap', () => {
    expect(swipeIntent({ dx: 30, dy: 40, pointerType: 'touch' })).toBeNull();
    expect(swipeIntent({ dx: 6, dy: 0, pointerType: 'touch' })).toBeNull();
    expect(swipeIntent({ dx: -40, dy: 5, pointerType: 'touch' })).toBe('left');
  });
});

describe('swipeOutcome', () => {
  const plan = { id: 'chips', added: false };
  const own = { id: 'ice', added: true };
  it('past the commit distance: right is bought, left is Skip (a plan line) or Remove (her own line)', () => {
    expect(swipeOutcome({ dx: SWIPE_COMMIT, pointerType: 'touch' }, plan, false)).toBe('bought');
    expect(swipeOutcome({ dx: -SWIPE_COMMIT, pointerType: 'touch' }, plan, false)).toBe('skip');
    expect(swipeOutcome({ dx: -SWIPE_COMMIT, pointerType: 'touch' }, own, false)).toBe('remove');
  });
  // Owner 12/29/2026 (eggs panel): the drag on a bought line said "Bought" and did nothing; right now takes it back.
  it('short of it, or not touch, nothing happens; right on a bought line is Not bought', () => {
    expect(swipeOutcome({ dx: SWIPE_COMMIT - 1, pointerType: 'touch' }, plan, false)).toBeNull();
    expect(swipeOutcome({ dx: 200, pointerType: 'mouse' }, plan, false)).toBeNull();
    expect(swipeOutcome({ dx: SWIPE_COMMIT, pointerType: 'touch' }, plan, true)).toBe('unbought');
  });
});

describe('swipeHint', () => {
  it('says what left does on this line', () => {
    expect(swipeHint()).toBe('Swipe right for bought, left to skip.');
    expect(swipeHint({ added: true })).toBe('Swipe right for bought, left to remove.');
  });
  // A list with nothing to buy (supplies and rentals on Gear) says the one swipe it has (owner 12/31/2026).
  it('says only the left swipe where there is no right one', () => {
    expect(swipeHint(null, { bought: false })).toBe('Swipe left to skip.');
    expect(swipeHint({ added: true }, { bought: false })).toBeNull();   // her own lines only: no words approved for it
  });
});

describe('swipeLabel', () => {
  it('green Bought under the finger; gray Skip (not a warning); red Remove', () => {
    expect(swipeLabel('right', { added: false })).toEqual({ text: 'Bought', tone: 'ok' });
    expect(swipeLabel('left', { added: false })).toEqual({ text: 'Skip', tone: 'muted' });
    expect(swipeLabel('left', { added: true })).toEqual({ text: 'Remove', tone: 'danger' });
    expect(swipeLabel('right', { added: false }, true)).toEqual({ text: 'Not bought', tone: 'muted' });
  });
});
