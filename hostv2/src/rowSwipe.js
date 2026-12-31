// rowSwipe — a swipe on a shopping row (shopping package slice 4, approved
// renders 12/4/2026). PURE: the row's pointer handlers ask these.
//
// At the store, swipe right = bought (the toast carries Undo); swipe left =
// Skip for a plan line (gray: the line stays, out of the total; owner 12/4/2026:
// skipping is not a warning) or Remove for
// a line she added herself (red: it deletes her own line).
//
// TOUCH ONLY. A trackpad's two-finger sideways scroll reaches the page as
// wheel events (and a mouse drag as pointerType 'mouse'), never as a touch
// pointer, so neither can mark a line bought by accident.

/** How far the row must travel, in px, before letting go commits. */
export const SWIPE_COMMIT = 80;
/** Below this a touch is still a tap; a drag must also be mostly sideways. */
const START = 12;

/** 'right' | 'left' | null — whether this pointer movement is a row swipe. */
export function swipeIntent({ dx, dy, pointerType } = {}) {
  if (pointerType !== 'touch') return null;
  const x = Number(dx) || 0; const y = Number(dy) || 0;
  if (Math.abs(x) < START || Math.abs(x) < Math.abs(y) * 1.5) return null;
  return x > 0 ? 'right' : 'left';
}

/** What letting go does: 'bought' | 'unbought' | 'skip' | 'remove' | null. */
export function swipeOutcome({ dx, pointerType } = {}, line, got) {
  if (pointerType !== 'touch' || !line) return null;
  const x = Number(dx) || 0;
  if (x >= SWIPE_COMMIT) return got ? 'unbought' : 'bought';
  if (x <= -SWIPE_COMMIT) return line.added ? 'remove' : 'skip';
  return null;
}

/** The label revealed under the finger, and its tone. */
export function swipeLabel(dir, line, got) {
  if (dir === 'right') return got ? { text: 'Not bought', tone: 'muted' } : { text: 'Bought', tone: 'ok' };
  if (dir === 'left') return line && line.added ? { text: 'Remove', tone: 'danger' } : { text: 'Skip', tone: 'muted' };
  return null;
}

/** The one line that says the swipe (owner 12/29/2026: "No swipe?"); left says what it does on this line. */
export function swipeHint(line, { bought = true } = {}) {
  const left = line && line.added ? 'remove' : 'skip';
  // A list with nothing to buy says the left swipe alone (owner 12/31/2026: "Swipe left to skip."; no other words approved).
  if (!bought) return left === 'skip' ? 'Swipe left to skip.' : null;
  return 'Swipe right for bought, left to ' + left + '.';
}
