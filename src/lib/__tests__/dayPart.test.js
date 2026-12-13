// THE DAY AS A PATH (Wave 3 session 1; spec frozen 12/1/2026, §4a,
// https://claude.ai/artifact/5MHXNhAFhAFAgD52p8v6Ev). Steps: before / setup /
// doors / program / wrap, from dayPhases (or the day holding the cue, from
// programmeDays, on a multi-day event). The lit step is the phase that holds
// dayState's nowCue; before the doors open with day-of items still open,
// `before` is lit. Preview lights nothing. A phase with no rows is dropped.
import { partPath } from '../partPath';
import { DAY_PART, dayPathState, cueDoneLabel } from '../partPathsDay';
import { phaseOfCue, rosAnchorMin } from '../dayPhases';

// A 6 PM dinner: two prep rows, the doors, two program beats, one cleanup.
const ROS = [
  { id: 'a', time: '14:00', _min: 840, type: 'prep', segment: 'Set the tables' },
  { id: 'b', time: '16:00', _min: 960, type: 'prep', segment: 'Oven on' },
  { id: 'c', time: '18:00', _min: 1080, type: 'beat', segment: 'Guests arrive' },
  { id: 'd', time: '19:00', _min: 1140, type: 'beat', segment: 'Dinner' },
  { id: 'e', time: '20:30', _min: 1230, type: 'beat', segment: 'Toast' },
  { id: 'f', time: '22:00', _min: 1320, type: 'prep', segment: 'Clean up' },
];
const ev = (extra) => ({ id: 'x', type: 'Birthday', date: '2026-12-05', startTime: '18:00', startTimeSource: 'host', ...extra });
const list = (done, total) => ({ items: Array.from({ length: total }, (_, i) => ({ key: 'k' + i, checked: i < done })), done });
const now = (cue, doorsOpen, allDone = false) => ({ nowCue: cue, doorsOpen, allDone });
const path = (s) => partPath(DAY_PART, s);

describe('phaseOfCue: the phase that holds a cue, on the spine’s own rules', () => {
  test('the anchor is the first timed row, as the spine reads it', () => {
    expect(rosAnchorMin(ROS)).toBe(840);
    expect(rosAnchorMin([{ id: 'u', segment: 'untimed' }])).toBe(null);
  });
  test('single day: each cue falls in the phase dayPhases counts it in', () => {
    const at = 1080; // anchored on the doors
    expect(phaseOfCue(ROS, at, ROS[0])).toEqual({ day: 1, phase: 'setup' });
    expect(phaseOfCue(ROS, at, ROS[2])).toEqual({ day: 1, phase: 'doors' });
    expect(phaseOfCue(ROS, at, ROS[3])).toEqual({ day: 1, phase: 'program' });
    expect(phaseOfCue(ROS, at, ROS[5])).toEqual({ day: 1, phase: 'wrap' });
  });
  test('multi-day: a day-2 cue is phased on day 2’s own clock', () => {
    const trip = [
      { id: 'd1', day: 1, _min: 600, type: 'beat', time: '10:00' },
      { id: 'd2a', day: 2, _min: 1440 + 480, type: 'prep', time: '08:00' },
      { id: 'd2b', day: 2, _min: 1440 + 600, type: 'beat', time: '10:00' },
      { id: 'd2c', day: 2, _min: 1440 + 720, type: 'beat', time: '12:00' },
    ];
    expect(phaseOfCue(trip, 600, trip[2])).toEqual({ day: 2, phase: 'doors' });
    expect(phaseOfCue(trip, 600, trip[3])).toEqual({ day: 2, phase: 'program' });
    expect(phaseOfCue(trip, 600, trip[1])).toEqual({ day: 2, phase: 'setup' });
  });
  test('no cue, no phase', () => {
    expect(phaseOfCue(ROS, 840, null)).toBe(null);
  });
});

describe('DAY_PART: the path, live', () => {
  test('before the doors open with the day-of list open, the list is the lit step', () => {
    const s = dayPathState(ev(), ROS, now(ROS[0], false), { live: true, list: list(3, 9) });
    const p = path(s);
    expect(p.steps.map((x) => x.k)).toEqual(['before', 'setup', 'doors', 'program', 'wrap']);
    expect(p.current).toBe('before');
    expect(p.steps[0]).toMatchObject({ label: 'Before guests arrive', val: '3 of 9', state: 'now' });
    expect(p.action).toEqual({ step: 'before', kind: 'day-of-list', label: 'Check the day-of list' });
  });
  test('the lit step is the phase holding the cue the clock is on', () => {
    const s = dayPathState(ev({ rosDone: { a: true, b: true, c: true } }), ROS.map((r) => ({ ...r, done: ['a', 'b', 'c'].includes(r.id) })),
      now(ROS[3], true), { live: true, list: list(9, 9) });
    const p = path(s);
    expect(p.current).toBe('program');
    const by = Object.fromEntries(p.steps.map((x) => [x.k, x]));
    // Settled, the step says Done; the folded card keeps the count (coordinator, 12/2/2026).
    expect(by.before).toMatchObject({ state: 'done', val: 'Done' });
    expect(by.setup).toMatchObject({ state: 'done', label: 'Setup' });
    expect(by.doors).toMatchObject({ state: 'done', label: 'Doors' });
    expect(by.program).toMatchObject({ state: 'now', label: 'The event', val: '2 to go' });
    expect(by.wrap).toMatchObject({ state: 'later', label: 'Send-off', val: '1 to go' });
    expect(p.action).toEqual({ step: 'program', kind: 'cue-done', label: 'Done — what’s next' });
  });
  test('the doors open with the list still open: the clock’s phase leads, not the list', () => {
    const p = path(dayPathState(ev(), ROS, now(ROS[2], true), { live: true, list: list(2, 9) }));
    expect(p.current).toBe('doors');
    expect(p.steps.find((x) => x.k === 'before').state).toBe('later');
  });
  test('a step shows done only from the record: an untouched list is not done by its place', () => {
    const p = path(dayPathState(ev(), ROS, now(ROS[4], true), { live: true, list: list(0, 9) }));
    expect(p.steps.find((x) => x.k === 'before').state).not.toBe('done');
    expect(p.steps.find((x) => x.k === 'setup').state).not.toBe('done');
  });
  test('the last open cue: "that’s the last one"; solemn: "Continue when ready"', () => {
    const doneAll = Object.fromEntries(ROS.slice(0, 5).map((r) => [r.id, true]));
    const ros = ROS.map((r) => ({ ...r, done: !!doneAll[r.id] }));
    const s = dayPathState(ev({ rosDone: doneAll }), ros, now(ROS[5], true), { live: true, list: list(9, 9) });
    expect(path(s).action).toEqual({ step: 'wrap', kind: 'cue-done', label: 'Done — that’s the last one' });
    const sol = dayPathState(ev({ type: 'Funeral / Memorial', rosDone: doneAll }), ros, now(ROS[5], true), { live: true, list: list(9, 9), solemn: true });
    expect(path(sol).action.label).toBe('Continue when ready');
  });
  test('all done: every step done, no button', () => {
    const ros = ROS.map((r) => ({ ...r, done: true }));
    const p = path(dayPathState(ev(), ros, now(null, true, true), { live: true, list: list(9, 9) }));
    expect(p.steps.every((x) => x.state === 'done')).toBe(true);
    expect(p.current).toBe(null);
    expect(p.action).toBe(null);
  });
  test('a phase with no rows is dropped, and no list means no before step', () => {
    const two = [ROS[2], ROS[3]];
    const p = path(dayPathState(ev(), two, now(two[1], true), { live: true, list: null }));
    expect(p.steps.map((x) => x.k)).toEqual(['doors', 'program']);
  });
});

describe('rows as the app holds them: a time, no _min', () => {
  // lib/playbooks drops its _min sort helper, and the host's own rows never had
  // one; the phase comes from the row's own time (and day), on the same rules.
  const bare = ROS.map(({ _min, type, ...r }) => r);
  test('the phases still come from the times', () => {
    const p = path(dayPathState(ev(), bare, now(bare[3], true), { live: true, list: null }));
    expect(p.steps.map((x) => x.k)).toEqual(['setup', 'doors', 'program']);
    expect(p.steps.find((x) => x.k === 'setup').val).toBe('2 to go');
    expect(p.steps.find((x) => x.k === 'program').val).toBe('3 to go');
    expect(p.current).toBe('program');
  });
});

describe('DAY_PART: the path, preview', () => {
  test('the same path with nothing lit as now, and no button', () => {
    const p = path(dayPathState(ev(), ROS, now(ROS[0], false), { live: false, list: list(3, 9) }));
    expect(p.steps.map((x) => x.k)).toEqual(['before', 'setup', 'doors', 'program', 'wrap']);
    expect(p.steps.some((x) => x.state === 'now')).toBe(false);
    expect(p.current).toBe(null);
    expect(p.action).toBe(null);
  });
  test('an empty run of show has no path', () => {
    const p = path(dayPathState(ev(), [], now(null, false), { live: false, list: null }));
    expect(p.steps).toEqual([]);
  });
});

describe('multi-day: the path is the phases of the day holding the cue', () => {
  const trip = [
    { id: 'd1a', day: 1, _min: 600, type: 'beat', time: '10:00', done: true },
    { id: 'd1b', day: 1, _min: 720, type: 'beat', time: '12:00', done: true },
    { id: 'd2a', day: 2, _min: 1440 + 480, type: 'prep', time: '08:00', done: true },
    { id: 'd2b', day: 2, _min: 1440 + 600, type: 'beat', time: '10:00' },
    { id: 'd2c', day: 2, _min: 1440 + 720, type: 'beat', time: '12:00' },
  ];
  test('live on day 2: day 2’s phases, the cue’s phase lit, the day named', () => {
    const p = path(dayPathState(ev({ type: 'Group Trip', endDate: '2026-12-07' }), trip, now(trip[3], true), { live: true, list: null }));
    expect(p.steps.map((x) => x.k)).toEqual(['setup', 'doors', 'program']);
    expect(p.current).toBe('doors');
    expect(p.steps.find((x) => x.k === 'doors').sub).toBe('Day 2');
  });
  test('preview: the first day not finished', () => {
    const p = path(dayPathState(ev({ type: 'Group Trip', endDate: '2026-12-07' }), trip, now(null, false), { live: false, list: null }));
    expect(p.steps.map((x) => x.k)).toEqual(['setup', 'doors', 'program']);
    expect(p.steps.find((x) => x.k === 'setup').state).toBe('done');
  });
});

describe('cueDoneLabel: one source for the cue button’s words', () => {
  test('live and walk-through labels', () => {
    expect(cueDoneLabel({ solemn: false, last: false })).toBe('Done — what’s next');
    expect(cueDoneLabel({ solemn: false, last: true })).toBe('Done — that’s the last one');
    expect(cueDoneLabel({ solemn: true, last: false })).toBe('Continue when ready');
    expect(cueDoneLabel({ solemn: false, last: false, walk: true })).toBe('Done — next');
    expect(cueDoneLabel({ solemn: false, last: true, walk: true })).toBe('Done — that’s the last one');
  });
});

// ── THE START-TIME QUESTION (spec §4a, Q2) ──────────────────────────────────
// One question, only while the start time is ours. Date & time owns the fact
// (Wave 2 B1); The Day asks it with Date & time's own button for its time
// step, so the words and the writer (writeStartTime) are one.
import { dayStartQuestion } from '../partPathsDay';

describe('dayStartQuestion: asked only while the start time is ours', () => {
  const base = { id: 'q', type: 'Birthday', date: '2026-12-20' };
  test('no time yet, with a proposal: "Is 6:00 PM right?" and "Use 6:00 PM"', () => {
    const q = dayStartQuestion(base, { hhmm: '18:00', label: '6:00 PM', why: 'Evening, as you said.' });
    expect(q).toEqual({ k: 'start-time', ask: 'Is 6:00 PM right?', why: 'Evening, as you said.',
      action: { step: 'time', kind: 'use-time', label: 'Use 6:00 PM' }, hhmm: '18:00',
      label: '6:00 PM', proposed: true }); // label + proposed feed the source line (TD1)
  });
  test('our derived time: "Is 3:00 PM right?" and "Yes, 3:00 PM is right"', () => {
    const q = dayStartQuestion({ ...base, startTime: '15:00', startTimeSource: 'derived', startTimeWhy: 'From your “afternoon”.' }, null);
    expect(q).toMatchObject({ k: 'start-time', ask: 'Is 3:00 PM right?', why: 'From your “afternoon”.',
      action: { kind: 'confirm-time', label: 'Yes, 3:00 PM is right' } });
  });
  test('her own time: no question', () => {
    expect(dayStartQuestion({ ...base, startTime: '18:00', startTimeSource: 'host' }, null)).toBe(null);
  });
  // A READ HOUR SAYS WHAT WE READ (coordinator, 12/3/2026, (b)): she typed "5",
  // we stored 5:00 PM. The question's why is the approved sentence naming what
  // she said and what we made of it (lib/startTimeFieldsToPersist
  // startTimeReading), never a silent guess (aReadClockIsNotHerClock).
  test('a read hour: the why says "You said 5 — we read it as PM"', () => {
    const q = dayStartQuestion({ ...base, startTime: '5:00 PM', startTimeSource: 'derived', startTimeBasis: 'said-hour-only' }, null);
    expect(q).toMatchObject({ ask: 'Is 5:00 PM right?',
      why: 'You said 5 — we read it as PM. Confirm it, or set the time yourself.' });
  });
  test('nothing to propose and no time: no question (never invented)', () => {
    expect(dayStartQuestion(base, null)).toBe(null);
  });
  test('no date: Date & time asks for the day first, so The Day asks nothing', () => {
    expect(dayStartQuestion({ id: 'q', type: 'Birthday' }, { hhmm: '18:00', label: '6:00 PM' })).toBe(null);
  });
});

// ── ONE NAME FOR THE DAY-OF LIST (orchestrator, 12/2/2026) ──────────────────
// The path's step and the card it opens are one list with one name.
import { DAY_OF_LIST_LABEL } from '../partPathsDay';

test('the day-of list has one name, and the path step reads it', () => {
  expect(DAY_OF_LIST_LABEL).toBe('Before guests arrive');
  expect(DAY_PART.steps.find((s) => s.k === 'before').label).toBe(DAY_OF_LIST_LABEL);
});

// ── ONE DERIVATION FOR THE SPINE AND THE PATH (orchestrator, 12/2/2026) ─────
// The preview's phase spine read rows that carry no _min, so it bucketed by
// kind alone: the host's own rows all landed in "The event" and the spine hid.
// daySpine is the path's reader: minutes from each row's own time and day,
// anchored on her start time.
import { daySpine } from '../partPathsDay';

describe('daySpine: the spine reads the phases the path reads', () => {
  const bare = ROS.map(({ _min, type, ...r }) => r);
  test('host rows with times: Setup · Doors · The event', () => {
    const { phases, programme } = daySpine(ev(), bare);
    expect(phases.map((p) => [p.id, p.total])).toEqual([['setup', 2], ['doors', 1], ['program', 3]]);
    expect(programme).toHaveLength(1);
  });
  test('the same phases the path shows', () => {
    const p = path(dayPathState(ev(), bare, now(null, false), { live: false, list: null }));
    expect(daySpine(ev(), bare).phases.map((x) => x.id)).toEqual(p.steps.map((x) => x.k));
  });
  test('done comes from the record', () => {
    const { phases } = daySpine(ev({ rosDone: { a: true } }), bare);
    expect(phases.find((p) => p.id === 'setup')).toMatchObject({ done: 1, total: 2 });
  });
});

// ── SAID ONCE (coordinator, 12/2/2026) ──────────────────────────────────────
// A settled day-of list's count lives on its folded card ("All 8 confirmed");
// the path's step reads "Done", the way a finished phase does.
test('a settled day-of step reads Done, not its count', () => {
  const p = path(dayPathState(ev(), ROS, now(ROS[0], false), { live: false, list: list(8, 8) }));
  expect(p.steps.find((x) => x.k === 'before')).toMatchObject({ state: 'done', val: 'Done' });
  const open = path(dayPathState(ev(), ROS, now(ROS[0], false), { live: false, list: list(3, 8) }));
  expect(open.steps.find((x) => x.k === 'before').val).toBe('3 of 8');
});
