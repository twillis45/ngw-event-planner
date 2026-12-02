// THE DAY'S PATH (Wave 3 spec §4a, frozen 12/1/2026; owner: "Build The Day").
// The Day reads like every part page: start to finish, one step lit, and the
// lit step is where the page's one button acts. The steps are the day's own
// phases (lib/dayPhases), never authored; the lit one is the phase of the cue
// the clock is on (lib/dayState), never a second ranker.
import { dayPath, dayAnchorMin } from '../dayPath';

// A wedding's day: two prep beats, doors at 4:00 PM, the event, a send-off.
const ROS = [
  { id: 'a', time: '14:00', _min: 14 * 60, type: 'prep', segment: 'Florist arrives' },
  { id: 'b', time: '15:00', _min: 15 * 60, type: 'prep', segment: 'Photos' },
  { id: 'c', time: '16:00', _min: 16 * 60, type: 'program', segment: 'Guests arrive' },
  { id: 'd', time: '17:00', _min: 17 * 60, type: 'program', segment: 'Ceremony' },
  { id: 'e', time: '21:00', _min: 21 * 60, type: 'prep', segment: 'Load out' },
];
const anchor = 16 * 60; // the day's opener, as the stage computes it from event.startTime's row

describe('the day’s path', () => {
  it('has one step per phase the day actually has, in order, with what is left', () => {
    const p = dayPath({ ros: ROS, anchorMin: anchor, done: {}, live: false });
    expect(p.steps.map((s) => s.k)).toEqual(['setup', 'doors', 'program', 'wrap']);
    expect(p.steps.map((s) => s.label)).toEqual(['Setup', 'Doors', 'The event', 'Send-off']);
    expect(p.steps.find((s) => s.k === 'setup').val).toBe('2 to go');
  });

  it('a phase is done only when every cue in it is ticked', () => {
    const p = dayPath({ ros: ROS, anchorMin: anchor, done: { a: true, b: true }, live: false });
    expect(p.steps.find((s) => s.k === 'setup').state).toBe('done');
    expect(p.steps.find((s) => s.k === 'setup').val).toBe('Done');
    expect(p.steps.find((s) => s.k === 'doors').state).not.toBe('done');
  });

  it('live, the lit step is the phase holding the cue the clock is on', () => {
    const p = dayPath({ ros: ROS, anchorMin: anchor, done: { a: true, b: true, c: true }, live: true, nowCue: ROS[3] });
    expect(p.current).toBe('program');
    expect(p.steps.filter((s) => s.state === 'now').map((s) => s.k)).toEqual(['program']);
  });

  it('not live (a preview, or the day after), nothing is lit as now', () => {
    const p = dayPath({ ros: ROS, anchorMin: anchor, done: {}, live: false, nowCue: ROS[0] });
    expect(p.current).toBe(null);
    expect(p.steps.some((s) => s.state === 'now')).toBe(false);
  });

  it('the day-of list leads as its own step, done only when every item is checked', () => {
    const open = dayPath({ ros: ROS, anchorMin: anchor, done: {}, live: true, nowCue: ROS[0], dayOf: { done: 3, total: 5 } });
    expect(open.steps[0]).toMatchObject({ k: 'before', label: 'Before guests arrive', val: '3 of 5' });
    expect(open.steps[0].state).not.toBe('done');
    // The lit step is still the clock's: the now card's button acts on a cue, not the list.
    expect(open.current).toBe('setup');
    const all = dayPath({ ros: ROS, anchorMin: anchor, done: {}, live: true, nowCue: ROS[0], dayOf: { done: 5, total: 5 } });
    expect(all.steps[0].state).toBe('done');
  });

  it('a day with no day-of list has no such step', () => {
    const p = dayPath({ ros: ROS, anchorMin: anchor, done: {}, live: false, dayOf: null });
    expect(p.steps.some((s) => s.k === 'before')).toBe(false);
  });

  it('a phase with no rows is not drawn (two prep beats only: one step)', () => {
    const p = dayPath({ ros: ROS.slice(0, 2), anchorMin: anchor, done: {}, live: false });
    expect(p.steps.map((s) => s.k)).toEqual(['setup']);
  });

  it('a multi-day run of show is one step per day', () => {
    const trip = [
      { id: 'x1', day: 1, time: '10:00', _min: 10 * 60, type: 'program', segment: 'Check in' },
      { id: 'x2', day: 2, time: '09:00', _min: 1440 + 9 * 60, type: 'program', segment: 'Hike' },
      { id: 'x3', day: 2, time: '19:00', _min: 1440 + 19 * 60, type: 'program', segment: 'Dinner' },
    ];
    const p = dayPath({ ros: trip, anchorMin: 10 * 60, done: { x1: true }, live: true, nowCue: trip[1], multiDay: true });
    expect(p.steps.map((s) => s.k)).toEqual(['day-1', 'day-2']);
    expect(p.steps.map((s) => s.label)).toEqual(['Day 1', 'Day 2']);
    expect(p.steps[0].state).toBe('done');
    expect(p.steps[1].val).toBe('2 to go');
    expect(p.current).toBe('day-2');
  });

  it('no run of show: no steps and nothing lit', () => {
    const p = dayPath({ ros: [], anchorMin: null, done: {}, live: true });
    expect(p.steps).toEqual([]);
    expect(p.current).toBe(null);
  });

  it('the anchor is the first timed row’s minute, as the stage’s spine reads it', () => {
    expect(dayAnchorMin(ROS)).toBe(14 * 60);
    expect(dayAnchorMin([{ id: 'n', segment: 'untimed' }])).toBe(null);
  });
});
