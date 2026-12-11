// A STEP THAT IS DONE STAYS DONE (owner's phone 12/11/2026 6:09, Food: "Start to finish 4 of 5 done"
// over "Bought · 10 of 10 bought"). A board action can light a step only while that step is open.
// And ONE RANGE, ONE RULE: "$205–$205" is "$205".
import { partPath } from '../partPath';
import { FOOD_PART } from '../partPaths';
import { moneyRange } from '../moneyRange';

const part = { steps: [
  { k: 'a', label: 'A', done: (s) => s.a },
  { k: 'b', label: 'B', done: (s) => s.b },
] };

test('an action pointing at a done step does not reopen it', () => {
  const p = partPath(part, { a: true, b: true }, { engine: { step: 'b', label: 'Buy beer' } });
  expect(p.steps.filter((x) => x.state === 'done').length).toBe(2);
  expect(p.current).toBe(null);
  expect(p.action === null || p.action.kind !== 'engine').toBe(true);
});

test('NEGATIVE CONTROL: an action on an open step still lights it', () => {
  const p = partPath(part, { a: true, b: false }, { engine: { step: 'b', label: 'Shop the list' } });
  expect(p.current).toBe('b');
  expect(p.steps[1].state).toBe('now');
  expect(p.action.kind).toBe('engine');
});

test('the food path: every line bought reads all done, whatever the board says', () => {
  const s = { approachId: null, approachPicked: true, menuOpen: [], dietNoted: true, bring: { total: 1, named: 1 }, lines: 10, bought: 10, noKitchen: false };
  const p = partPath(FOOD_PART, s, { engine: { step: 'bought', label: 'Buy beer' } });
  const b = p.steps.find((x) => x.k === 'bought');
  expect(!!b).toBe(true);
  expect(b.state).toBe('done');
});

test('a range with equal ends is one figure', () => {
  expect(moneyRange(205, 205)).toBe('$205');
  expect(moneyRange(204.6, 205.2)).toBe('$205');
  expect(moneyRange(120, 180)).toBe('$120–$180');
  expect(moneyRange(0, 90)).toBe('$90');
});
