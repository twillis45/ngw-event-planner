// THE RUNWAY (owner pick 12/8/2026): each open checklist step sits where it is
// due between today and the day; a step past its window sits behind today and
// is called late only when the checklist calls it late.
import { planRunway, planRunwayLine } from '../planRunway';
import { taskDueInDays } from '../taskLead';

const NOW = new Date('2026-12-08T12:00:00');
const ev = (timeline, date = '2026-12-30') => ({ id: 'e', name: 'Cookout', type: 'Cookout', date, timeline });

describe('the runway', () => {
  test('a step sits at its own due date, as a share of the days to go', () => {
    const e = ev([{ id: 'a', task: 'Book the grill', leadDays: -11 }]);
    const r = planRunway(e, NOW);
    expect(r.days).toBe(22);
    expect(r.marks[0].dueIn).toBe(taskDueInDays(e.timeline[0], e, NOW));
    expect(Math.round(r.marks[0].pos * 100)).toBe(50);
  });

  test('done, retired and undated steps are not placed; undated ones are counted', () => {
    const r = planRunway(ev([
      { id: 'a', task: 'x', leadDays: -5, done: true },
      { id: 'b', task: 'y', leadDays: -5, retired: true },
      { id: 'c', task: 'z' },
      { id: 'd', task: 'w', leadDays: -3 },
    ]), NOW);
    expect(r.marks.map((m) => m.id)).toEqual(['d']);
    expect(r.undated).toBe(1);
  });

  test('this week and later are split at seven days, and the line names only what is there', () => {
    const r = planRunway(ev([{ id: 'a', task: 'soon', leadDays: -18 }, { id: 'b', task: 'later', leadDays: -2 }]), NOW);
    expect(r.soon).toBe(1);
    expect(r.later).toBe(1);
    expect(planRunwayLine(r)).toBe('1 this week · 1 later');
  });

  test('no date, a past date, or nothing open: no runway', () => {
    expect(planRunway(ev([{ id: 'a', task: 'x', leadDays: -3 }], null), NOW)).toBeNull();
    expect(planRunway(ev([{ id: 'a', task: 'x', leadDays: -3 }], '2026-11-01'), NOW)).toBeNull();
    expect(planRunway(ev([]), NOW)).toBeNull();
  });
});
