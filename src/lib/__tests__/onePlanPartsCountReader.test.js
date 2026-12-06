// ─── ONE READER FOR THE PLAN-PARTS COUNT, ON EVERY WIDTH (owner notes, 12/5/2026, D11) ──
// At 1194 the hairline read "6 of 6 plan parts handled" beside "this one's
// still open"; at 390 the ribbon read "All 6 handled". Same ledger
// (phaseProgress), two wordings, and one of them contradicted itself. The
// count is now worded by one function (planProgress.planPartsCount), which the
// ribbon and the hairline both call, and the hairline's right half never says
// "still open" when every part is handled.
import { planPartsCount, planPartsProgress } from '../planProgress';
import { hairlineLabel, hairlineTail } from '../eventOrientation';

const seg = (label, handled) => ({ id: label, label, handled });
const o = (segments) => ({ segments, completedCount: segments.filter((s) => s.handled).length, totalCount: segments.length });
const six = (allDone) => ['Date & time', 'Where it happens', 'Guests', 'Food', 'Budget', 'Shopping'].map((l, i) => seg(l, allDone || i < 3));

describe('the count is worded once', () => {
  // …and the ribbon's complete line names its unit, the same words as the
  // hairline (owner ruling (c), 12/6/2026): "All 8 handled" over a 4-days-late
  // step read as "nothing left"; it counts plan parts, and now says so.
  test('complete: "All N plan parts", never "N of N", on the ribbon and the hairline', () => {
    const p = planPartsProgress({ items: six(true).map((s) => ({ id: s.id, label: s.label, handled: s.handled })) });
    expect(planPartsCount(p)).toBe('All 6 plan parts handled');
    expect(planPartsCount(p)).toBe(hairlineLabel(o(six(true))));
    expect(hairlineLabel(o(six(true)))).toBe('All 6 plan parts handled');
    expect(hairlineLabel(o(six(true)))).not.toMatch(/6 of 6/);
  });
  test('open: "D of N" on both', () => {
    const p = planPartsProgress({ items: six(false).map((s) => ({ id: s.id, label: s.label, handled: s.handled })) });
    expect(planPartsCount(p)).toBe('3 of 6 handled');
    expect(hairlineLabel(o(six(false)))).toBe('3 of 6 plan parts handled');
  });
});

describe('the hairline never contradicts itself', () => {
  test('every part handled: the right half does not say "still open"', () => {
    const tail = hairlineTail(o(six(true)));
    expect(tail).toBeTruthy();
    expect(tail).not.toMatch(/still open/i);
  });
  test('parts open: no all-handled tail', () => {
    expect(hairlineTail(o(six(false)))).toBeNull();
  });
});
