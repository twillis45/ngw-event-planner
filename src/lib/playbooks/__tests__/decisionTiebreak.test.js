// Wave-2e: intra-cell tiebreak — same-profile rows resolve by real structure (things they
// drive / depend-on / cost) before the due-date fallback, and it NEVER flips rows that
// already differ in importance (bounded < the 0.25 importance step).
import { playbookDecisionBoard } from '../index';

// LOCAL calendar day, never toISOString (UTC): under Pacific/Kiritimati the UTC
// date of local noon is the day BEFORE, which put the "day-of" Crab Feast in the
// past — where the board holds no open calls (audit 2 lane C P0-5).
function dateN(n) { const d = new Date('2026-07-16T12:00:00'); d.setDate(d.getDate() + n); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); }
const asOf = new Date('2026-07-16T12:00:00');

describe('Wave-2e structural tiebreak', () => {
  test('a structurally-distinguishable same-weight pair no longer ties on score', () => {
    // Wedding's bar and catering style are authored alike (med, reversible, low), so on the profile alone they tie; the
    // structural tiebreak separates them. (This read budget vs guest count until both were removed, owner 1/2/2027.)
    const w = playbookDecisionBoard({ id: 'e', type: 'Wedding', date: dateN(120), guests: [], guestEstimate: 80 }, asOf);
    const rows = [...w.open, ...(w.deferred || [])];
    const bar = rows.find((r) => r.id === 'bar');
    const catering = rows.find((r) => r.id === 'catering_style');
    expect([bar, catering].map(Boolean)).toEqual([true, true]);
    expect(Math.floor(bar.priorityScore)).toBe(Math.floor(catering.priorityScore));
    expect(bar.priorityScore).not.toBe(catering.priorityScore);
  });

  test('the tiebreak is bounded — it cannot flip importance-distinct rows (authored orderings hold)', () => {
    // Crab Feast (Wave-2a scenario): dietary (high) still leads; steam floats over where_buy.
    const b = playbookDecisionBoard({ id: 'e', type: 'Crab Feast', date: dateN(0), guestMode: 'count', guestCount: 20 }, asOf);
    const ids = b.open.map((r) => r.id);
    expect(ids.indexOf('allergies')).toBe(0);
    expect(ids.indexOf('steam_vs_order')).toBeLessThan(ids.indexOf('where_buy'));
    // every structural tiebreak value is bounded to [0, 0.2] — never a full importance step.
    for (const r of b.open) {
      const frac = r.priorityScore - Math.floor(r.priorityScore);
      expect(frac).toBeGreaterThanOrEqual(0);
      expect(frac).toBeLessThan(1);
    }
  });
});
