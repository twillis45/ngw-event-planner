// "Settled N of M" counts only the calls the Calls page shows. The decision board also carries the plan's foundation facts (date, venue, headcount:
// ids starting `f-`), which the page hides; counting them made the number include rows the host cannot see (owner ruling 12/17/2026).
// Made-up rows only. The page's own filter (isCall) is the one the count uses.
import { partPath } from '../partPath';
import { CALLS_PART, callsPathState, isCall } from '../partPaths';

const row = (id) => ({ id, label: id });
const vals = (p) => Object.fromEntries(p.steps.map((x) => [x.k, x.val]));

describe('the Calls path counts only calls, not foundation facts', () => {
  test('isCall: an f- row is a fact, anything else is a call', () => {
    expect(isCall(row('f-date'))).toBe(false);
    expect(isCall(row('grill_master'))).toBe(true);
    expect(isCall(null)).toBeFalsy();
  });
  test('settled and its total leave the f- rows out', () => {
    const board = { open: [row('music'), row('f-venue')], deferred: [row('toast'), row('f-headcount')], locked: [row('theme'), row('f-date'), row('f-venue2')] };
    const s = callsPathState(board, {});
    expect(s).toMatchObject({ open: 1, deferred: 1, locked: 1, total: 3 });
    expect(vals(partPath(CALLS_PART, s))).toMatchObject({ now: '1 to settle', settled: '1 of 3' });
  });
  test('a board with only facts settled has nothing settled and is not "done"', () => {
    const p = partPath(CALLS_PART, callsPathState({ open: [], deferred: [], locked: [row('f-date')] }, {}));
    expect(p.steps.find((x) => x.k === 'settled')).toMatchObject({ state: 'later' });
  });
});
