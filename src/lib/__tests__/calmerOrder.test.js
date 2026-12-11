// A CALMER ORDER (owner YES 12/10/2026, canvas Light-WM2): slid steps spread across the days left,
// in the checklist's own order, a few a day. Honest when they do not fit.
import { calmerOrder, applyOrder, onTrackLine, tightLine, splitStep } from '../calmerOrder';
import { planRunway, planRunwayLine } from '../planRunway';
import { taskDueInDays } from '../taskLead';
import { shopRunFor } from '../shopTaskItems';

const NOW = new Date('2026-12-08T12:00:00'); // a Tuesday
const ev = (timeline, date) => ({ id: 'e', name: 'Winter Cookout', type: 'Cookout', date, timeline });
const slidFive = [
  { id: 's1', task: 'Name the grill master', leadDays: -9 },
  { id: 's2', task: 'Shop the list: ribs, chicken and patties', leadDays: -10 },
  { id: 's3', task: 'Check the forecast', leadDays: -8 },
  { id: 's4', task: 'Map the spread', leadDays: -7 },
  { id: 's5', task: 'Spread the word', leadDays: -6 },
];

describe('the checklist\'s own order, which this follows', () => {
  test('a slid step and a coming step sort by the one due date, then by place in the list', () => {
    const e = ev([...slidFive, { id: 'c1', task: 'Ice', leadDays: -2 }], '2026-12-12');
    const dues = e.timeline.map((t) => taskDueInDays(t, e, NOW));
    expect(dues).toEqual([-5, -6, -4, -3, -2, 2]); // slid are negative, coming are not: one scale
    const order = calmerOrder(e, NOW);
    expect(order.days.flatMap((d) => d.steps.map((s) => s.id))).toEqual(['s2', 's1', 's3', 's4', 's5']);
  });
  test('two steps due the same day keep their place in the list', () => {
    const e = ev([{ id: 'b', task: 'B', leadDays: -9 }, { id: 'a', task: 'A', leadDays: -9 }], '2026-12-12');
    expect(calmerOrder(e, NOW).days.flatMap((d) => d.steps.map((s) => s.id))).toEqual(['b', 'a']);
  });
});

describe('five slid, four days out (the canvas)', () => {
  const e = ev(slidFive, '2026-12-12'); // Saturday
  const o = calmerOrder(e, NOW);
  test('today is one thing, then two a day, and it fits', () => {
    expect(o.fits).toBe(true);
    expect(o.slid).toBe(5);
    expect(o.days.map((d) => [d.dayLabel, d.steps.map((s) => s.title)])).toEqual([
      ['Today', ['Shop the list']],
      ['Tomorrow', ['Name the grill master', 'Check the forecast']],
      ['Thursday', ['Map the spread', 'Spread the word']],
    ]);
    expect(o.left).toEqual([]);
  });
  test('the lines come only from the facts', () => {
    expect(onTrackLine(o)).toBe('Still on track for Saturday.');
    expect(tightLine(o)).toBeNull();
    expect(o.today).toEqual({ id: 's2', title: 'Shop the list', detail: 'ribs, chicken and patties' });
  });
  test('each move is a new lead that lands the step on its day, and the old lead is kept', () => {
    const moved = applyOrder(e.timeline, o.moves);
    const due = Object.fromEntries(moved.map((t) => [t.id, taskDueInDays(t, { ...e, timeline: moved }, NOW)]));
    expect(due).toEqual({ s2: 0, s1: 1, s3: 1, s4: 2, s5: 2 });
    expect(o.moves.find((m) => m.id === 's2').prevLeadDays).toBe(-10);
    expect(planRunway({ ...e, timeline: moved }, NOW).late).toBe(0);
  });
  test('applying changes nothing but the moved steps\' leads, and does not touch the original', () => {
    const e2 = ev([...slidFive, { id: 'c1', task: 'Ice', leadDays: -2, owner: 'Rae' }], '2026-12-12');
    const before = JSON.stringify(e2.timeline);
    const moved = applyOrder(e2.timeline, calmerOrder(e2, NOW).moves);
    expect(JSON.stringify(e2.timeline)).toBe(before);
    expect(moved.find((t) => t.id === 'c1')).toBe(e2.timeline.find((t) => t.id === 'c1'));
    expect(moved.map((t) => ({ ...t, leadDays: 0 }))).toEqual(e2.timeline.map((t) => ({ ...t, leadDays: 0 })));
  });
  test('undo: putting the old leads back restores the dates exactly', () => {
    const moved = applyOrder(e.timeline, o.moves);
    const back = applyOrder(moved, o.moves.map((m) => ({ id: m.id, leadDays: m.prevLeadDays })));
    expect(back).toEqual(e.timeline);
  });
});

describe('Priya\'s 40th: the day is tomorrow and five steps slid', () => {
  const e = ev(slidFive, '2026-12-09');
  const o = calmerOrder(e, NOW);
  test('one day cannot hold five at a calm pace, and it says so', () => {
    expect(o.fits).toBe(false);
    expect(o.days.map((d) => d.dayLabel)).toEqual(['Today']);
    expect(o.left).toHaveLength(4);
    expect(onTrackLine(o)).toBeNull();
    expect(tightLine(o)).toBe('There’s one day before tomorrow, and four steps won’t fit at a calm pace. Nothing moves unless you say so.');
  });
  test('the offer is still made: two or more slid', () => {
    expect(planRunwayLine(planRunway(e, NOW))).toBe('Five things slid. Here’s a calmer order.');
    expect(planRunwayLine(planRunway(e, NOW), { withOrder: false })).toBe('Five things slid.');
  });
});

describe('when there is no order to show', () => {
  test('one slid step: no order', () => {
    expect(calmerOrder(ev([slidFive[0], { id: 'c', task: 'Ice', leadDays: -1 }], '2026-12-12'), NOW)).toBeNull();
  });
  test('nothing slid, no date, a past date: no order', () => {
    expect(calmerOrder(ev([{ id: 'c', task: 'Ice', leadDays: -1 }], '2026-12-12'), NOW)).toBeNull();
    expect(calmerOrder(ev(slidFive, null), NOW)).toBeNull();
    expect(calmerOrder(ev(slidFive, '2026-12-01'), NOW)).toBeNull();
  });
  test('a window that closed before the plan existed is not slid (the runway\'s rule)', () => {
    const e = { ...ev(slidFive, '2026-12-12'), createdAt: '2026-12-07T09:00:00' };
    expect(calmerOrder(e, NOW)).toBeNull();
  });
});

describe('coming steps stay where they are and count against their day', () => {
  test('a step already due tomorrow takes one of tomorrow\'s two places; today is still one thing', () => {
    const e = ev([...slidFive, { id: 'c1', task: 'Pick up ice', leadDays: -3 }], '2026-12-12');
    const o = calmerOrder(e, NOW);
    expect(o.days.map((d) => d.steps.length)).toEqual([1, 1, 2, 1]);
    expect(o.moves.find((m) => m.id === 'c1')).toBeUndefined();
    expect(o.fits).toBe(true);
  });
  test('a coming step due today means today is not "one thing"', () => {
    const e = ev([...slidFive, { id: 'c0', task: 'Call the venue', leadDays: -4 }], '2026-12-12');
    const o = calmerOrder(e, NOW);
    expect(o.days[0].offset).toBe(1); // today's one place is taken by the call
    expect(o.today).toBeNull();
  });
  test('steps owed after the day, done and retired steps are not moved', () => {
    const e = ev([...slidFive, { id: 'x', task: 'Thank-yous', leadDays: 3 }, { id: 'd', task: 'Done', leadDays: -9, done: true }, { id: 'r', task: 'Retired', leadDays: -9, retired: true }], '2026-12-12');
    expect(calmerOrder(e, NOW).moves.map((m) => m.id).sort()).toEqual(['s1', 's2', 's3', 's4', 's5']);
  });
});

describe('a step with no authored lead key gets one, and undo removes it exactly', () => {
  test('a step dated by its week words carries no leadDays: its old value is undefined', () => {
    const e = ev([{ id: 'a', task: 'A', week: '9 days out' }, { id: 'b', task: 'B', week: '8 days out' }], '2026-12-12');
    const o = calmerOrder(e, NOW);
    expect(o.moves.map((m) => m.prevLeadDays)).toEqual([undefined, undefined]);
  });
});

describe('the words', () => {
  test('a step\'s lead and detail are split the way the checklist rows split them', () => {
    expect(splitStep('Shop the list: ribs')).toEqual({ lead: 'Shop the list', detail: 'ribs' });
    expect(splitStep('Spread the word')).toEqual({ lead: 'Spread the word', detail: '' });
  });
});

describe('the shop step on today\'s card: what it covers and about what it costs, from the list\'s own lines', () => {
  const plan = { list: [
    { id: 'l1', item: 'Ribs (St. Louis cut)', low: 20, high: 30, group: 'Meat' },
    { id: 'l2', item: 'Chicken thighs', low: 10, high: 20 },
    { id: 'l3', item: 'Patties', low: 15, high: 15 },
    { id: 'l4', item: 'Buns', low: 4, high: 6 },
    { id: 'l5', item: 'Ice', low: 6, high: 6, skipped: true },
  ] };
  const shop = { id: 'sh', task: 'Shop the list', leadDays: -10, target: 'list', shopClock: true };
  const e = ev([shop, ...slidFive.slice(1)], '2026-12-12');
  test('names the unbought lines and the list\'s own estimate (the midpoints it prints)', () => {
    const r = shopRunFor({ ...e, foodGot: { l4: true } }, shop, plan);
    expect(r).toEqual({ names: ['Ribs', 'Chicken thighs', 'Patties'], more: 0, estimate: 55 });
  });
  test('a step that is not a declared shop run, or covers nothing, says nothing extra', () => {
    expect(shopRunFor(e, { id: 'x', task: 'Shop the list', leadDays: -3 }, plan)).toBeNull();
    expect(shopRunFor(e, { ...shop, task: 'Call the grill master' }, plan)).toBeNull();
    expect(shopRunFor({ ...e, foodGot: { l1: true, l2: true, l3: true, l4: true } }, shop, plan)).toBeNull();
  });
  test('no price on any line: no estimate, the names stay', () => {
    const r = shopRunFor(e, shop, { list: [{ id: 'l1', item: 'Ribs' }] });
    expect(r).toEqual({ names: ['Ribs'], more: 0, estimate: null });
  });
});
