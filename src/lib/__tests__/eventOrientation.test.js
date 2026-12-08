// ─── Event orientation (Phase 5G-C1 Parts 8-9) ───────────────────────────────
//
// THE INVARIANT UNDER TEST: orientation is DERIVED. It introduces no source of truth,
// invents no readiness, and cannot disagree with the engine it reads.
import { deriveEventPhaseProgress } from '../phaseProgress';
import {
  orientation, readinessSegments, severeBlocker, segmentsText, openPartsLabel, hairlineLabel,
  LIFECYCLE_LABELS, DIMENSION_LABELS,
} from '../eventOrientation';
import { PART_LABELS } from '../sectionDirectory';
import { SCHEDULE_WORD } from '../scheduleWords';

const NOW = new Date('2026-08-02T12:00:00Z');
const cuesFor = (ev) => deriveEventPhaseProgress(ev, NOW);

const DATED = { id: 'a', type: 'Birthday', date: '2026-09-20', guestCount: 12 };
const UNDATED = { id: 'c', type: 'Birthday', guestCount: 8 };

describe('the lifecycle label comes from the real phase', () => {
  test('a dated future event is Active planning', () => {
    const o = orientation(cuesFor(DATED));
    expect(o.phase).toBe('pre_event');
    expect(o.lifecycleLabel).toBe('Active planning');
  });

  test('NO DATE stays unknown — never a fabricated phase', () => {
    const o = orientation(cuesFor(UNDATED));
    expect(o.phase).toBe('unknown');
    expect(o.lifecycleLabel).toBe(LIFECYCLE_LABELS.unknown);
    expect(o.summary).toMatch(/no date yet/i);
    // and it does NOT imply progress toward a day it does not have
    expect(o.summary).not.toMatch(/\d+%/);
  });

  test('every phase the engine can emit has a host label', () => {
    for (const p of ['unknown', 'pre_event', 'live_event', 'post_event']) {
      expect(LIFECYCLE_LABELS[p]).toBeTruthy();
    }
  });

  test('it returns null rather than an empty shell when the engine gave nothing', () => {
    expect(orientation(null)).toBeNull();
    expect(orientation({})).toBeNull();
  });
});

describe('the summary derives from state and CHANGES with it', () => {
  test('the summary is not a constant', () => {
    const a = orientation(cuesFor(DATED)).summary;
    const b = orientation(cuesFor(UNDATED)).summary;
    expect(a).not.toBe(b);
  });

  test('it names the actually-open dimensions', () => {
    const cues = cuesFor(DATED);
    const o = orientation(cues);
    const open = cues.items.filter((i) => !i.handled).map((i) => DIMENSION_LABELS[i.id].toLowerCase());
    expect(open.length).toBeGreaterThan(0);
    // the first named open dimension really is open
    expect(o.summary.toLowerCase()).toContain(open[0]);
  });

  test('handling everything changes the summary to "nothing is waiting on you"', () => {
    const cues = cuesFor(DATED);
    const allDone = { ...cues, completedCount: cues.totalCount, items: cues.items.map((i) => ({ ...i, handled: true })) };
    const o = orientation(allDone);
    expect(o.summary).toMatch(/nothing is waiting on you/i);
  });
});

describe('a severe blocker dominates cosmetic completion', () => {
  const cues = cuesFor(DATED);
  const nearlyDone = { ...cues, completedCount: cues.totalCount, items: cues.items.map((i) => ({ ...i, handled: true })) };

  test('an OVERDUE lead item outranks a fully-handled count', () => {
    const o = orientation(nearlyDone, [{ id: 'v1', status: 'overdue', title: 'Pay the caterer' }]);
    expect(o.blocker).toBeTruthy();
    expect(o.summary).toMatch(/past its date/i);
    expect(o.summary).not.toMatch(/nothing is waiting on you/i);
  });

  test('a CRITICAL lead item does the same', () => {
    const o = orientation(nearlyDone, [{ id: 'v1', level: 'critical' }]);
    expect(o.blocker).toBeTruthy();
  });

  test('a negative dueInDays counts as overdue', () => {
    expect(severeBlocker([{ id: 'x', dueInDays: -2 }])).toBeTruthy();
  });

  test('an ordinary open item is NOT a blocker', () => {
    expect(severeBlocker([{ id: 'x', level: 'info', dueInDays: 5 }])).toBeNull();
    expect(severeBlocker([])).toBeNull();
    expect(severeBlocker(null)).toBeNull();
  });
});

describe('segments are categorical and honestly routed', () => {
  const o = orientation(cuesFor(DATED));

  test('every segment mirrors an engine item — none invented', () => {
    const cues = cuesFor(DATED);
    expect(o.segments.length).toBe(cues.items.length);
    for (const s of o.segments) {
      const src = cues.items.find((i) => i.id === s.id);
      expect(src).toBeTruthy();
      expect(s.handled).toBe(!!src.handled);
    }
  });

  test('no segment carries a percentage — handled is a state, not a degree', () => {
    for (const s of o.segments) {
      expect(typeof s.handled).toBe('boolean');
      expect(s).not.toHaveProperty('percent');
      expect(s).not.toHaveProperty('progress');
    }
  });

  test('a HANDLED segment offers no route and no cue', () => {
    const cues = cuesFor(DATED);
    const handled = readinessSegments({ ...cues, items: cues.items.map((i) => ({ ...i, handled: true })) });
    for (const s of handled) {
      expect(s.route).toBeNull();
      expect(s.cueLabel).toBeNull();
      expect(s.explanation).toBeNull();
    }
  });

  test('a weak segment WITHOUT a destination gets a sentence, never a CTA', () => {
    const segs = readinessSegments({ items: [{ id: 'budget', handled: false, route: null, cueLabel: 'Set a budget' }] });
    expect(segs[0].route).toBeNull();
    expect(segs[0].explanation).toMatch(/still open/i);
  });

  test('a weak segment WITH a destination gets the route and no explanation', () => {
    const segs = readinessSegments({ items: [{ id: 'location', handled: false, route: { tab: 'Event Details', focusField: 'event-venue' }, cueLabel: 'Add the location' }] });
    expect(segs[0].route).toEqual({ tab: 'Event Details', focusField: 'event-venue' });
    expect(segs[0].explanation).toBeNull();
  });

  test('every routed segment resolves to a REAL landing with a focus or anchor', () => {
    // eslint-disable-next-line global-require
    const { resolveRoute } = require('../routeResolver');
    let checked = 0;
    for (const s of o.segments) {
      if (!s.route) continue;
      const r = resolveRoute(s.route);
      expect(r).toBeTruthy();
      expect(r.anchor || r.focus || r.kind).toBeTruthy();
      checked += 1;
    }
    expect(checked).toBeGreaterThan(0);
  });

  test('every dimension the engine can emit has a plain-language label', () => {
    for (const id of ['datetime', 'location', 'headcount', 'food', 'shopping', 'budget', 'vendors', 'rain', 'moment', 'crabs']) {
      expect(DIMENSION_LABELS[id]).toBeTruthy();
      expect(DIMENSION_LABELS[id]).not.toBe(id);       // a real word, not the key
    }
  });
});

describe('it never disagrees with the engine it reads', () => {
  test('counts are the engine counts, not re-derived', () => {
    const cues = cuesFor(DATED);
    const o = orientation(cues);
    expect(o.completedCount).toBe(cues.completedCount);
    expect(o.totalCount).toBe(cues.totalCount);
    expect(o.primaryAction).toBe(cues.nextCue);
  });

  test('countText is categorical — no percentage anywhere in the output', () => {
    const o = orientation(cuesFor(DATED));
    expect(o.countText).toMatch(/^\d+ of \d+ handled$/);
    expect(JSON.stringify(o)).not.toMatch(/\d+%/);
  });
});

describe('the visual has a text equivalent (accessibility)', () => {
  test('it names the phase, the count and what is open', () => {
    const t = segmentsText(orientation(cuesFor(DATED)));
    expect(t).toMatch(/Active planning/);
    expect(t).toMatch(/\d+ of \d+ handled/);
    expect(t).toMatch(/Still open:/);
  });

  test('it reports a blocker when there is one', () => {
    const cues = cuesFor(DATED);
    const t = segmentsText(orientation(cues, [{ id: 'v', status: 'overdue' }]));
    expect(t).toMatch(/past its date/i);
  });

  test('it degrades safely', () => {
    expect(segmentsText(null)).toBe('');
  });
});

// The hairline's visible left label. It must carry the NAMES without a pointer,
// because hover does not exist on touch — that is the whole reason it replaced the
// bare count. These cover the arities the live surface cannot easily be driven into.
describe('openPartsLabel — the open parts, named, with no pointer', () => {
  const seg = (label, handled) => ({ id: label, label, handled });
  const withSegments = (segments) => ({ segments });

  test('one open part is named on its own', () => {
    expect(openPartsLabel(withSegments([seg('Food', false), seg('Place', true)])))
      .toBe('Food open');
  });

  test('two open parts are joined, not truncated', () => {
    expect(openPartsLabel(withSegments([seg('Date & time', false), seg('Food', false)])))
      .toBe('Date & time and Food open');
  });

  test('past two it names two and COUNTS the rest — the line is bounded', () => {
    expect(openPartsLabel(withSegments([
      seg('Date & time', false), seg('Food', false), seg('Budget', false), seg('Vendors', false),
    ]))).toBe('Date & time, Food +2 more');
  });

  test('nothing open says so — never an empty line beside a full bar', () => {
    expect(openPartsLabel(withSegments([seg('Food', true), seg('Place', true)])))
      .toBe('nothing open');
  });

  test('it degrades safely', () => {
    expect(openPartsLabel(null)).toBe('');
  });

  test('it names the SAME open parts the screen-reader sentence does', () => {
    const o = orientation(cuesFor(DATED));
    const spoken = segmentsText(o);
    o.segments.filter((s) => !s.handled).slice(0, 2).forEach((s) => {
      expect(spoken).toContain(s.label);
      expect(openPartsLabel(o)).toContain(s.label);
    });
  });
});

// The hybrid the board actually renders. Names are better than a count only while
// the remaining list is short enough to read as a list; the Figma frames specify
// the count, and the count is what survives the extremes.
describe('hairlineLabel — names when they help, the specified count when they do not', () => {
  const seg = (label, handled) => ({ id: label, label, handled });
  const o = (segments) => ({
    segments,
    completedCount: segments.filter((s) => s.handled).length,
    totalCount: segments.length,
  });

  test('ONE open part is named', () => {
    expect(hairlineLabel(o([seg('Food', false), seg('Place', true)])))
      .toBe('1 of 2 · Food open');
  });

  test('TWO open parts are named', () => {
    expect(hairlineLabel(o([seg('Date & time', false), seg('Food', false), seg('Place', true)])))
      .toBe('1 of 3 · Date & time and Food open');
  });

  // Wanda audit follow-up (11/22/2026): under "All quiet" the open parts are
  // named as not due, which is why the board is quiet.
  test('under a calm board, the named open parts say nothing is due yet', () => {
    expect(hairlineLabel(o([seg('Date & time', false), seg('Food', false), seg('Place', true)]), { calm: true }))
      .toBe('1 of 3 · Date & time and Food open, nothing due yet');
    expect(hairlineLabel(o([seg('Date & time', false), seg('Food', false), seg('Budget', false)]), { calm: true }))
      .toBe('0 of 3 plan parts handled');
  });

  test('THREE open falls back to the count — names stop being a list', () => {
    expect(hairlineLabel(o([seg('Date & time', false), seg('Food', false), seg('Budget', false)])))
      .toBe('0 of 3 plan parts handled');
  });

  test('the honest floor matches the Figma frame verbatim', () => {
    const five = ['Date & time', 'Place', 'Guests', 'Food', 'Budget'].map((l) => seg(l, false));
    expect(hairlineLabel(o(five))).toBe('0 of 5 plan parts handled');
  });

  // D11 (owner notes 12/5/2026): complete reads "All N", the ribbon's own form.
  test('ALL handled uses the count, never "nothing open"', () => {
    expect(hairlineLabel(o([seg('Food', true), seg('Place', true)])))
      .toBe('All 2 plan parts handled');
  });

  test('it degrades safely', () => {
    expect(hairlineLabel(null)).toBe('');
  });

  // Audit 2 lane C P0-2: on the day the engine counts run-of-show cues the
  // host has ticked (phaseProgress liveProgress), not plan parts. "0 of 13
  // plan parts handled" sat on a board whose plan was done.
  test('on the day the count is named for what it counts: run-of-show cues', () => {
    const now = new Date();
    const hhmm = (h) => `${String(h).padStart(2, '0')}:00`;
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const ev = { id: 'live', type: 'Birthday', date: today, guestCount: 10,
      rosEdited: true, ros: [{ id: 'r1', time: hhmm(1), segment: 'Doors' }, { id: 'r2', time: hhmm(2), segment: 'Cake' }, { id: 'r3', time: hhmm(3), segment: 'Toast' }] };
    const cues = deriveEventPhaseProgress(ev, now);
    expect(cues.phase).toBe('live_event');
    const label = hairlineLabel(orientation(cues));
    expect(label).not.toMatch(/plan parts/);
    expect(label).toBe(`0 of ${cues.totalCount} ${SCHEDULE_WORD} cues done`); // owner 11/24/2026: the host's word, not "run of show"
  });
});

// ─── THE RAIL'S STATUS LINE, SHORTER (cohesion #48, owner 11/24/2026) ────────
// "Active planning · 4 of 7 handled — Your plan is moving. food and vendors,
// plus 1 more still need you." became "4 of 7 handled. Food, vendors and 1
// more still need you." The count leads; the open parts follow in a sentence
// that starts with a capital. Engine words ("Active planning") are not host words.
describe('statusLine — the count, then what still needs her', () => {
  const { orientation: orient } = require('../eventOrientation');
  const cues = (open, done = 4) => ({
    phase: 'active_planning', completedCount: done, totalCount: done + open.length,
    items: [
      ...Array.from({ length: done }, (_, i) => ({ id: ['datetime', 'location', 'venueaddress', 'headcount'][i] || 'x' + i, handled: true })),
      ...open.map((id) => ({ id, handled: false })),
    ],
  });
  test('Wanda: three open parts', () => {
    expect(orient(cues(['food', 'vendors', 'budget'])).statusLine).toBe(`4 of 7 handled. ${PART_LABELS.food}, ${PART_LABELS.vendors.toLowerCase()} and 1 more still need you.`);
  });
  test('two and one open parts', () => {
    expect(orient(cues(['food', 'vendors'])).statusLine).toBe(`4 of 6 handled. ${PART_LABELS.food} and ${PART_LABELS.vendors.toLowerCase()} still need you.`);
    expect(orient(cues(['food'])).statusLine).toBe(`4 of 5 handled. ${PART_LABELS.food} still needs you.`);
  });
  test('never the engine’s lifecycle words', () => {
    expect(orient(cues(['food', 'vendors', 'budget'])).statusLine).not.toMatch(/Active planning|Your plan is moving/);
  });

  // THE SUMMARY SAID IT LOWERCASE (owner, 12/6/2026): "Your plan is moving. food
  // and hired help still need you." The first name starts the sentence, so it
  // keeps its capital, the same as the status line above; the names are the
  // directory's, read here, not retyped.
  test('the summary starts its first part name with a capital, as the status line does', () => {
    const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    const low = (t) => t.toLowerCase();
    expect(orient(cues(['food', 'vendors', 'budget'])).summary)
      .toBe(`Your plan is moving. ${cap(PART_LABELS.food)} and ${low(PART_LABELS.vendors)}, plus 1 more still need you.`);
    expect(orient(cues(['rain'])).summary)
      .toBe(`Your plan is moving. ${cap(PART_LABELS.rain)} still needs you.`);
    // The names that are not on the first word's footing never start lowercase.
    for (const id of ['moment', 'crabs', 'lodging', 'datetime']) {
      const s = orient(cues([id])).summary;
      expect(s).toContain(`Your plan is moving. ${cap(PART_LABELS[id])} still needs you.`);
    }
  });
});
