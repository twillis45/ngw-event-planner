// ─── THANKED AND SKIPPED NEVER STAND TOGETHER (reviewer 12/12/2026, defect 8) ──
// Enter on a skipped token wrote thankYouSent true and left thankYouSkipped true. One write that thanks clears skipped; one that skips clears thanked.
import { describe, it, expect } from 'vitest';
import { guestFieldEdit, guestsFieldEdit } from '@app/lib/guestEdits';

const ev = () => ({ guests: [{ name: 'A', rsvp: 'Yes', thankYouSkipped: true }, { name: 'B', rsvp: 'Yes', thankYouSent: true }, { name: 'C', rsvp: 'Yes' }] });
const both = (gs) => gs.filter((g) => g.thankYouSent === true && g.thankYouSkipped === true);

describe('the stored guest data', () => {
  it('thanking a skipped guest clears skipped', () => {
    const g = guestFieldEdit(ev(), 0, { thankYouSent: true }, 'm').patch.guests[0];
    expect(g.thankYouSent).toBe(true);
    expect(g.thankYouSkipped).not.toBe(true);
  });
  it('skipping a thanked guest clears thanked', () => {
    const g = guestFieldEdit(ev(), 1, { thankYouSkipped: true }, 'm').patch.guests[1];
    expect(g.thankYouSkipped).toBe(true);
    expect(g.thankYouSent).not.toBe(true);
  });
  it('Mark all clears skipped on every guest it thanks, in one write', () => {
    const gs = guestsFieldEdit(ev(), [0, 2], { thankYouSent: true }, 'm').patch.guests;
    expect(both(gs)).toEqual([]);
    expect(gs.map((g) => g.thankYouSent === true)).toEqual([true, true, true]);
  });
  it('un-thanking does not invent a skip, and an unrelated write leaves both flags alone', () => {
    expect(guestFieldEdit(ev(), 1, { thankYouSent: false }, 'm').patch.guests[1].thankYouSkipped).not.toBe(true);
    const g = guestFieldEdit(ev(), 0, { giftReceived: true }, 'm').patch.guests[0];
    expect(g.thankYouSkipped).toBe(true);
  });
});
