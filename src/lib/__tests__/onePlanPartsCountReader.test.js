// ─── ONE READER FOR THE PLAN-PARTS COUNT, ON EVERY WIDTH (owner notes, 12/5/2026, D11) ──
// At 1194 the hairline read "6 of 6 plan parts handled" beside "this one's
// still open"; at 390 the ribbon read "All 6 handled". Same ledger
// (phaseProgress), two wordings, and one of them contradicted itself. The
// count is now worded by one function (planProgress.planPartsCount), which the
// ribbon and the hairline both call, and the hairline's right half never says
// "still open" when every part is handled.
import { planPartsCount, planPartsLine, planPartsOpenName, planPartsProgress } from '../planProgress';
import { hairlineLabel, hairlineTail } from '../eventOrientation';

const seg = (label, handled) => ({ id: label, label, handled });
const o = (segments) => ({ segments, completedCount: segments.filter((s) => s.handled).length, totalCount: segments.length });
const six = (allDone) => ['Date & time', 'Where it happens', 'Guests', 'Food', 'Budget', 'Shopping'].map((l, i) => seg(l, allDone || i < 3));

describe('the count is worded once', () => {
  test('complete: "All N", never "N of N", on the ribbon and the hairline', () => {
    const p = planPartsProgress({ items: six(true).map((s) => ({ id: s.id, label: s.label, handled: s.handled })) });
    expect(planPartsCount(p)).toBe('All 6 set');
    expect(hairlineLabel(o(six(true)))).toBe('All 6 set');
    expect(hairlineLabel(o(six(true)))).not.toMatch(/6 of 6/);
  });
  test('open: "D of N" on both', () => {
    const p = planPartsProgress({ items: six(false).map((s) => ({ id: s.id, label: s.label, handled: s.handled })) });
    expect(planPartsCount(p)).toBe('3 of 6 basics set');
    expect(hairlineLabel(o(six(false)))).toBe('3 of 6 basics set');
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

// ─── THE WORD IS WHAT THE TEST IS (owner 12/17/2026) ─────────────────────────
// Before the day a part's verdict is presence (a date is set, a city is on file),
// so the count says "set", never "handled". After the day the parts are facts.
describe('the word matches the test behind it', () => {
  const items = (n, open, phase) => ({ phase, items: Array.from({ length: n }, (_, i) => ({ id: 'p' + i, label: 'P' + i, handled: !open.includes(i), cueLabel: open.includes(i) ? 'Book your late-night food drop.' : null })) });
  test('before the day: "7 of 8 basics set" and "7 of 8 basics are set", never "handled"', () => {
    const p = planPartsProgress(items(8, [3], 'pre_event'));
    expect(planPartsCount(p)).toBe('7 of 8 basics set');
    expect(planPartsLine(p)).toBe('7 of 8 basics are set');
    expect(planPartsCount(planPartsProgress(items(8, [], 'pre_event')))).toBe('All 8 set');
    expect(planPartsLine(planPartsProgress(items(8, [], 'pre_event')))).toBe('All 8 basics are set');
    expect(`${planPartsCount(p)} ${planPartsLine(p)}`).not.toMatch(/handled/);
  });
  test('after the day the parts are facts, so the count still says "handled"', () => {
    const p = planPartsProgress(items(3, [1], 'post_event'));
    expect(planPartsCount(p)).toBe('2 of 3 handled');
    expect(planPartsLine(p)).toBe('2 of 3 parts of your plan handled');
  });
  test('exactly one open part is named from its own cue label; none or several are not', () => {
    expect(planPartsOpenName(planPartsProgress(items(8, [3], 'pre_event')))).toBe('Book your late-night food drop open');
    const q = { items: [{ id: 'a', label: 'A', handled: true }, { id: 'f', label: 'F', handled: false, cueLabel: 'Cook it yourself, or order trays? \u00b7 2 open' }] };
    expect(planPartsOpenName(planPartsProgress(q))).toBe('Cook it yourself, or order trays?');
    const left = { items: [{ id: 'a', label: 'A', handled: true }, { id: 'f', label: 'F', handled: false, cueLabel: 'Buy the remaining items \u00b7 5 left' }] };
    expect(planPartsOpenName(planPartsProgress(left))).toBe('Buy the remaining items open');
    expect(planPartsOpenName(planPartsProgress(items(8, [], 'pre_event')))).toBeNull();
    expect(planPartsOpenName(planPartsProgress(items(8, [1, 2], 'pre_event')))).toBeNull();
    const noCue = { items: [{ id: 'a', label: 'A', handled: true }, { id: 'b', label: 'B', handled: false }] };
    expect(planPartsOpenName(planPartsProgress(noCue))).toBeNull();
  });
});
