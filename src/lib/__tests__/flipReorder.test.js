// ─── THE RANKED LIST SHOWS ITS RANKING CHANGE ───────────────────────────────
//
// FLIP is easy to ship broken in a way that looks like "it sometimes works":
// forget the forced reflow between INVERT and PLAY and the browser coalesces
// both style writes, so the row arrives with no animation. Nothing errors,
// nothing is red, and the feature silently does not exist half the time. Most
// of this file exists to pin the parts that fail quietly.
import { measureRows, playReorder, __test__ } from '../flipReorder';

// A DOM stub rather than jsdom's layout: jsdom does not lay out, so every
// getBoundingClientRect would return zeros and every assertion here would pass
// on rows that never moved. Positions are stated explicitly instead, which is
// also the only way to test a reorder deterministically.
const makeRow = (id, top) => {
  const style = {};
  return {
    _id: id, _top: top, style,
    getAttribute: (k) => (k === 'data-flip' ? id : null),
    getBoundingClientRect: () => ({ top: this ? top : top }),
  };
};
const makeContainer = (rows) => ({
  offsetHeight: 0,
  querySelectorAll: () => rows,
});

describe('measuring', () => {
  test('captures one entry per identified row', () => {
    const c = makeContainer([makeRow('a', 0), makeRow('b', 40), makeRow('c', 80)]);
    const m = measureRows(c);
    expect([...m.keys()]).toEqual(['a', 'b', 'c']);
    expect(m.get('b')).toBe(40);
  });

  test('a very long list is left alone', () => {
    // Past the cap the cost of measuring every child each commit stops being
    // worth the cue, and a long list reordering is a scroll problem.
    const many = Array.from({ length: __test__.MAX_ROWS + 1 }, (_, i) => makeRow('r' + i, i * 10));
    expect(measureRows(makeContainer(many)).size).toBe(0);
  });

  test('it never throws on a missing or odd container', () => {
    for (const c of [null, undefined, {}, { querySelectorAll: 'not a function' }]) {
      expect(measureRows(c).size).toBe(0);
    }
  });
});

describe('playing the reorder', () => {
  test('a row that moved is inverted to where it was, then released', () => {
    const rows = [makeRow('a', 100), makeRow('b', 0)];       // they swapped
    const before = new Map([['a', 0], ['b', 100]]);
    const n = playReorder(makeContainer(rows), before, { force: true });
    expect(n).toBe(2);
    // PLAY leaves the transform empty and a transition attached — that pair is
    // what actually animates. Asserting only the transform would pass on a row
    // that simply snapped.
    for (const r of rows) {
      expect(r.style.transform).toBe('');
      expect(r.style.transition).toMatch(/^transform 260ms/);
    }
  });

  test('a row that did not move is not touched at all', () => {
    // Sub-pixel drift from font metrics is not a ranking change. Animating it
    // is a visible shimmer on an idle screen.
    const rows = [makeRow('a', 0), makeRow('b', 41)];
    const before = new Map([['a', 0], ['b', 40]]);          // 1px of noise
    expect(playReorder(makeContainer(rows), before, { force: true })).toBe(0);
    expect(rows[1].style.transition).toBeUndefined();
  });

  test('a row that ARRIVED is not animated', () => {
    // An entering row has no previous position, so any travel would be a
    // direction the data does not have. Entrances belong to the stagger.
    const rows = [makeRow('new', 0), makeRow('a', 40)];
    const before = new Map([['a', 0]]);
    const n = playReorder(makeContainer(rows), before, { force: true });
    expect(n).toBe(1);
    expect(rows[0].style.transform).toBeUndefined();
  });

  test('it does nothing without a prior measurement', () => {
    const rows = [makeRow('a', 0)];
    expect(playReorder(makeContainer(rows), new Map(), { force: true })).toBe(0);
    expect(playReorder(makeContainer(rows), null, { force: true })).toBe(0);
  });
});

describe('reduced motion', () => {
  const withMedia = (matches, fn) => {
    const orig = global.window && global.window.matchMedia;
    global.window = global.window || {};
    global.window.matchMedia = () => ({ matches });
    try { return fn(); } finally { global.window.matchMedia = orig; }
  };

  test('the reorder is not animated', () => {
    // Safe to drop entirely, unlike the landing ring: the cue carries no
    // information that is not already in the final position.
    const rows = [makeRow('a', 100), makeRow('b', 0)];
    const before = new Map([['a', 0], ['b', 100]]);
    withMedia(true, () => {
      expect(playReorder(makeContainer(rows), before)).toBe(0);
      expect(rows[0].style.transform).toBeUndefined();
    });
  });

  test('and IS animated when the preference is off', () => {
    // Red-proofs the guard: an always-off implementation would pass the test
    // above and be indistinguishable from a working one.
    const rows = [makeRow('a', 100), makeRow('b', 0)];
    const before = new Map([['a', 0], ['b', 100]]);
    withMedia(false, () => {
      expect(playReorder(makeContainer(rows), before)).toBe(2);
    });
  });
});

describe('the quiet failure', () => {
  test('layout is forced between INVERT and PLAY', () => {
    // THE ONE THAT SHIPS BROKEN. Without a forced reflow the browser coalesces
    // the invert and the release into one style recalculation, the row jumps to
    // its final position, and nothing errors. Reading `offsetHeight` is the
    // reflow; this asserts it was read, in between.
    let readAt = -1;
    let writes = 0;
    const rows = [makeRow('a', 100), makeRow('b', 0)];
    for (const r of rows) {
      let t;
      Object.defineProperty(r.style, 'transform', {
        get: () => t,
        set: (v) => { t = v; writes += 1; },
        configurable: true,
      });
    }
    const container = {
      querySelectorAll: () => rows,
      get offsetHeight() { readAt = writes; return 0; },
    };
    playReorder(container, new Map([['a', 0], ['b', 100]]), { force: true });
    // Two inverts happened before the read, two releases after it.
    expect(readAt).toBe(2);
    expect(writes).toBe(4);
  });
});

// ─── A LIST THAT MOVES IS NOT A LIST THAT REORDERED (11/24/2026) ─────────────
// The board's "Then, in order" rows were measured on the SCREEN, so when the
// hero above them grew (a late line, the weather landing) the whole list moved
// down and every row "travelled" back up for 260ms, with nothing reordered. A
// tap on a row in that window landed on a moving target: mousedown on the row,
// mouseup beside it, and no click (theCalendarShowsTheHourAndTheSky:70, red
// under load). Positions are now read within the list, so a shift of the whole
// list moves nothing and a real reorder still travels.
describe('a list that moved as a whole', () => {
  const at = (top) => ({ top });
  const box = (top) => {
    const c = makeContainer([]);
    c._top = top;
    c.getBoundingClientRect = () => at(c._top);
    return c;
  };

  test('shifted 40px with the same order: nothing travels', () => {
    const c = box(0);
    const rows0 = [makeRow('a', 0), makeRow('b', 40), makeRow('c', 80)];
    c.querySelectorAll = () => rows0;
    const before = measureRows(c);
    c._top = 40;                                             // the hero above grew
    const rows1 = [makeRow('a', 40), makeRow('b', 80), makeRow('c', 120)];
    c.querySelectorAll = () => rows1;
    expect(playReorder(c, before, { force: true })).toBe(0);
    for (const r of rows1) expect(r.style.transform).toBeUndefined();
  });

  test('shifted AND reordered: only the reorder travels', () => {
    const c = box(0);
    c.querySelectorAll = () => [makeRow('a', 0), makeRow('b', 40)];
    const before = measureRows(c);
    c._top = 40;
    const rows1 = [makeRow('b', 40), makeRow('a', 80)];     // swapped, and the list moved
    c.querySelectorAll = () => rows1;
    expect(playReorder(c, before, { force: true })).toBe(2);
  });
});

// A HIDDEN LIST HAS NO POSITIONS (#417 flip, 12/3/2026). The new shell keeps
// the board's "Then, in order" list mounted under display:none on Next step,
// where every rect reads 0. Measured there, the baseline said every row sat at
// the top; shown on Your plan, every row after the first "travelled" down to
// its real place (theThenRowsHoldStill: food, date, phase:shopping). A list
// that is not rendered records nothing, so showing it plays nothing.
describe('a list that was hidden', () => {
  const hideable = (rows) => {
    const c = makeContainer(rows);
    c._shown = false;
    c.getClientRects = () => (c._shown ? [{ top: 0 }] : []);
    c.getBoundingClientRect = () => ({ top: 0 });
    return c;
  };

  test('measured while hidden, it records no positions', () => {
    const c = hideable([makeRow('a', 0), makeRow('b', 0), makeRow('c', 0)]);
    expect(measureRows(c).size).toBe(0);
  });

  test('shown with the same order: nothing travels', () => {
    const c = hideable([makeRow('a', 0), makeRow('b', 0), makeRow('c', 0)]);
    const before = measureRows(c);
    c._shown = true;
    const rows1 = [makeRow('a', 0), makeRow('b', 60), makeRow('c', 120)];
    c.querySelectorAll = () => rows1;
    expect(playReorder(c, before, { force: true })).toBe(0);
    for (const r of rows1) expect(r.style.transform).toBeUndefined();
  });

  test('once shown, a real reorder still travels', () => {
    const c = hideable([makeRow('a', 0), makeRow('b', 60)]);
    c._shown = true;
    const before = measureRows(c);
    const rows1 = [makeRow('b', 0), makeRow('a', 60)];
    c.querySelectorAll = () => rows1;
    expect(playReorder(c, before, { force: true })).toBe(2);
  });
});

// THE SAME ROWS IN THE SAME ORDER DID NOT REORDER (#417 flip, 12/3/2026). On a
// desktop the Then list shows on Next step too, narrower, its rows wrapped and
// taller; on Your plan the same rows lie flat. Switching views changed the
// rows' heights, so "food" and "date" sat at new offsets in the list, and they
// travelled although nothing was ranked differently (theThenRowsHoldStill at
// 1440). When every row persisted and the order is unchanged, a different
// offset is layout, not ranking: nothing travels. Arrivals, departures and
// real reorders still do (the tests above).
describe('the same rows in the same order', () => {
  test('taller rows above (a re-layout) move nothing', () => {
    const rows = [makeRow('a', 0), makeRow('b', 90), makeRow('c', 150)];
    const before = new Map([['a', 0], ['b', 40], ['c', 80]]);
    expect(playReorder(makeContainer(rows), before, { force: true })).toBe(0);
    for (const r of rows) expect(r.style.transform).toBeUndefined();
  });

  test('one row swapped still travels', () => {
    const rows = [makeRow('a', 0), makeRow('c', 40), makeRow('b', 80)];
    const before = new Map([['a', 0], ['b', 40], ['c', 80]]);
    expect(playReorder(makeContainer(rows), before, { force: true })).toBe(2);
  });
});

// A ROW ARRIVING BELOW MOVES NOTHING ABOVE IT (#417 flip, 12/3/2026). At 1440
// "phase:shopping" arrived at the foot of the Then list (the weather landing)
// in the same commit that re-laid the rows above it (food 67 → 48, date
// 135 → 97, then back), and food and date travelled although nothing above
// either had changed. A persisted row travels only when the rows ranked above
// it changed: a row arriving above it, or a reorder.
describe('what is above a row decides whether it travels', () => {
  test('a row arriving below, with the rows above re-laid: nothing travels', () => {
    const rows = [makeRow('a', 0), makeRow('b', 48), makeRow('c', 97), makeRow('new', 146)];
    const before = new Map([['a', 0], ['b', 67], ['c', 135]]);
    expect(playReorder(makeContainer(rows), before, { force: true })).toBe(0);
    for (const r of rows) expect(r.style.transform).toBeUndefined();
  });

  test('a row arriving in the middle moves only the rows under it', () => {
    const rows = [makeRow('a', 0), makeRow('new', 40), makeRow('b', 80)];
    const before = new Map([['a', 0], ['b', 40]]);
    expect(playReorder(makeContainer(rows), before, { force: true })).toBe(1);
    expect(rows[0].style.transform).toBeUndefined();
    expect(rows[2].style.transition).toMatch(/^transform 260ms/);
  });
});
