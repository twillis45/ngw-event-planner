// WHAT MOVED (owner, 12/8/2026): a headcount change names what it rippled into,
// read from the same engines the sections render — and says nothing when
// nothing the sections show changed.
import { whatMoved, whatMovedLine, movesHeadcount } from '../whatMoved';
import { hostSpending } from '../hostSpending';
import { planStatus } from '../planStatus';
import { planPartsProgress, planPartsCount } from '../planProgress';
import { deriveEventPhaseProgress } from '../phaseProgress';

const cookout = (n) => ({
  id: 'c1', name: 'Cookout', type: 'Cookout', playbook: 'theCookout', date: '2026-12-12', startTime: '15:00',
  venue: 'our place', venueKind: 'home', guestEstimate: n, guestCount: n, guestCountSource: 'host',
  guestMode: 'list', guests: [], totalBudget: 800,
});

describe('what moved', () => {
  test('12 → 15 guests moves the expected cost by exactly what the money section reads', () => {
    const moves = whatMoved(cookout(12), cookout(15));
    const money = moves.find((m) => m.kind === 'money');
    expect(money.from).toBe(Math.round(hostSpending(cookout(12)).expected));
    expect(money.to).toBe(Math.round(hostSpending(cookout(15)).expected));
    expect(money.to).toBeGreaterThan(money.from);
  });

  test('seats come before the rest of what to bring', () => {
    const bring = whatMoved(cookout(12), cookout(15)).filter((m) => m.kind === 'bring');
    expect(bring.length).toBeGreaterThan(0);
    expect(bring[0].label).toMatch(/chair|table/i);
  });

  test('the line names money and seats, and counts the food instead of listing it', () => {
    const line = whatMovedLine(whatMoved(cookout(12), cookout(15)));
    expect(line).toMatch(/^What moved: Expected cost \$/);
    expect(line).toMatch(/food amounts? resized\.$/);
  });

  test('no change, no line', () => {
    expect(whatMovedLine(whatMoved(cookout(12), cookout(12)))).toBe('');
  });

  test('only a headcount write asks', () => {
    expect(movesHeadcount({ guestCount: 3 })).toBe(true);
    expect(movesHeadcount({ guests: [] })).toBe(true);
    expect(movesHeadcount({ name: 'x' })).toBe(false);
  });
});

describe('a plan\u2019s status in the list', () => {
  test('is the same count the open plan shows (planPartsProgress over phaseProgress)', () => {
    const ev = cookout(12);
    const want = planPartsProgress(deriveEventPhaseProgress(ev, new Date('2026-12-08T12:00:00'), null));
    const st = planStatus(ev, new Date('2026-12-08T12:00:00'));
    expect(st.total).toBe(want.total);
    expect(st.done).toBe(want.done);
    expect(st.line).toBe(planPartsCount(want));
  });

  test('no ledger, no status', () => {
    expect(planStatus(null)).toBeNull();
  });
});
