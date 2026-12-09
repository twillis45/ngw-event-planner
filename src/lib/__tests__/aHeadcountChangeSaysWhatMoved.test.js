// WHAT MOVED (owner, 12/8/2026): a headcount change names what it rippled into,
// read from the same engines the sections render — and says nothing when
// nothing the sections show changed.
import { whatMoved, whatMovedLine, movesHeadcount } from '../whatMoved';
import { hostSpending } from '../hostSpending';
import { planStatus } from '../planStatus';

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

describe('a plan’s status in the list', () => {
  test('reads the checklist count, and says nothing without a checklist', () => {
    expect(planStatus({ timeline: [] })).toBeNull();
    const st = planStatus({ timeline: [{ id: 'a', task: 'Pick a date', done: true }, { id: 'b', task: 'Something only the host knows', done: false }] });
    expect(st.total).toBe(2);
    expect(st.line).toMatch(/of 2 handled|All 2 handled/);
    expect(st.pct).toBe(Math.round((st.done / 2) * 100));
  });

  test('retired steps do not count', () => {
    const st = planStatus({ timeline: [{ id: 'a', task: 'x', done: true }, { id: 'b', task: 'y', retired: true }] });
    expect(st.total).toBe(1);
    expect(st.line).toBe('All 1 handled');
  });
});
