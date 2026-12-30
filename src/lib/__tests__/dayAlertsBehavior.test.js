// Behavioral coverage for the day-of alert engine BOTH shells (App.js host
// stack and the V2 Day stage) read. Exercises the real computeDayAlerts on a
// same-day event under a frozen clock — vendor-overdue criticals, the
// guest-mode gate on RSVP chasing, and the exported parseMin contract.
import { computeDayAlerts, parseMin } from '../dayAlerts';
import { raiseAll } from '../surfaceRegistry';

// Freeze the clock at local noon so "past" and "future" arrival times are deterministic.
//
// UPDATED 2026-07-14. This used to derive the event date with `toISOString()` — "the same
// way the module derives today" — which meant the test faithfully reproduced the module's
// bug instead of catching it. `today8601()` was a UTC date compared against a LOCAL event
// date, so east of UTC-0 the whole day-of alert stack switched off during the event
// evening (8pm ET). The test agreed with it because it made the same mistake.
//
// The event date is now the LOCAL calendar date, which is what a host's event date is.
const NOON = new Date(2026, 6, 8, 12, 0, 0);
const localDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const freezeAtNoon = () => {
  jest.useFakeTimers();
  jest.setSystemTime(NOON);
  return localDate(NOON);
};

afterEach(() => { jest.useRealTimers(); });

const vendor = (over = {}) => ({
  id: 'v1', name: 'Smokehouse Catering', category: 'Catering',
  status: 'Confirmed', arrivalTime: '10:00', arrivalStatus: 'pending',
  ...over,
});

describe('computeDayAlerts — vendor arrival on event day', () => {
  test('vendor past arrivalTime and not arrived → critical/warning alert naming the vendor', () => {
    const td = freezeAtNoon();
    const alerts = computeDayAlerts({ id: 'e1', date: td, vendors: [vendor()] });
    const hit = alerts.filter(a => a.headline.includes('Smokehouse Catering')
      && (a.tier === 'critical' || a.tier === 'warning'));
    expect(hit.length).toBeGreaterThan(0);
    // It is specifically the overdue alert, amber (owner, 12/26/2026), with the sev alias intact.
    const overdue = hit.find(a => a.id === 'ov-v1');
    expect(overdue).toBeTruthy();
    expect(overdue.tier).toBe('warning');
    expect(overdue.sev).toBe('warning');
    expect(overdue.headline).toBe('Smokehouse Catering isn’t here yet');
    expect(overdue.move).toContain('10:00 AM');
  });

  test('same vendor marked arrived → no alert names the vendor', () => {
    const td = freezeAtNoon();
    const alerts = computeDayAlerts({ id: 'e1', date: td, vendors: [vendor({ arrivalStatus: 'arrived' })] });
    expect(alerts.filter(a => a.headline.includes('Smokehouse Catering'))).toHaveLength(0);
  });

  test('not event day → no overdue-arrival alert even when the time is past', () => {
    freezeAtNoon();
    const alerts = computeDayAlerts({ id: 'e1', date: '2026-08-01', vendors: [vendor()] });
    expect(alerts.find(a => a.id === 'ov-v1')).toBeUndefined();
  });
});

describe('computeDayAlerts — rsvp-pending gated by guest mode', () => {
  const guests = [
    { id: 'g1', name: 'Ada Byron', rsvp: 'Yes' },
    { id: 'g2', name: 'Sam Hill', rsvp: '' },      // never replied
    { id: 'g3', name: 'Max Ray', rsvp: 'Maybe' },  // soft reply
  ];

  test('list-mode event with blank rsvps → rsvp-pending warning appears', () => {
    const td = freezeAtNoon();
    const alerts = computeDayAlerts({ id: 'e1', date: td, guestMode: 'list', guests });
    const rsvp = alerts.find(a => a.id === 'rsvp-pending');
    expect(rsvp).toBeTruthy();
    expect(rsvp.tier).toBe('warning');
    // Host word "replied", one phrase with Guests & invite (live check of
    // 19841da0, 11/25/2026; rsvp.js notRepliedYet).
    expect(rsvp.headline).toBe('2 haven’t replied');
    // yesCount > 0 → the "plan for N" move variant
    expect(rsvp.move).toContain('plan for 1');
  });

  test("guestMode 'count' (headcount host) → never chased about replies", () => {
    const td = freezeAtNoon();
    const alerts = computeDayAlerts({ id: 'e1', date: td, guestMode: 'count', guests });
    expect(alerts.find(a => a.id === 'rsvp-pending')).toBeUndefined();
  });
});

describe('parseMin — exported time parser, actual contract', () => {
  test('24-hour strings parse to minutes since midnight', () => {
    expect(parseMin('14:05')).toBe(845);
    expect(parseMin('15:30')).toBe(930);
    expect(parseMin('0:00')).toBe(0);
    expect(parseMin('9')).toBe(540); // missing minutes → 0
  });

  test('12-hour display strings parse correctly — "3:30 PM" is 930 minutes', () => {
    // Documented limitation: Number('30 PM') is NaN and (m || 0) coerces it to
    // 0 minutes, so the PM half is silently dropped. Callers must normalize
    // mixed-format times to 24h before parsing (see fmtTime12's comment about
    // the cookout-at-3am bug). If this assertion ever fails, the contract
    // changed — update the doc comment on parseMin too.
    expect(parseMin('3:30 PM')).toBe(930);
  });

  test('falsy or non-numeric input → null', () => {
    expect(parseMin(null)).toBeNull();
    expect(parseMin(undefined)).toBeNull();
    expect(parseMin('')).toBeNull();
    expect(parseMin('garbage')).toBeNull();
    expect(parseMin('noon')).toBeNull();
  });
});

// A STEP CHECKED OFF IS NEVER ANNOUNCED (12/26/2026): the heads-up cues picked by the clock alone.
describe('computeDayAlerts — a checked-off step is never announced', () => {
  const ros = [
    { id: 'r1', time: '12:30', segment: 'Food out' },
    { id: 'r2', time: '13:00', segment: 'Kickoff' },
    { id: 'r3', time: '17:00', segment: 'Golden hour photo' },
    { id: 'r4', time: '18:00', segment: 'Sunset portraits' },
  ];
  const headsUps = (rosDone, rows = ros) => computeDayAlerts({ id: 'e1', date: freezeAtNoon(), ros: rows, rosEdited: true, rosDone })
    .filter(a => a.tier === 'heads-up');

  test('"Next up" skips a step on the day’s ledger, and a row flagged done', () => {
    const rows = ros.slice(0, 2);
    expect(headsUps({ r1: true }, rows).map(a => a.headline)).toEqual([expect.stringContaining('Kickoff')]);
    expect(headsUps({}, [{ ...rows[0], done: true }, rows[1]]).map(a => a.headline)).toEqual([expect.stringContaining('Kickoff')]);
    expect(headsUps({ r1: true, r2: true }, rows)).toEqual([]);
  });

  test('the golden-hour cue skips a checked-off photo step', () => {
    expect(headsUps({ r3: true })[0].headline).toContain('6:00 PM');
    const spent = headsUps({ r3: true, r4: true });
    expect(spent.map(a => a.id)).toEqual(['heads-next']);
    expect(spent[0].headline).toContain('Food out');
  });
});

// A STEP IS SAID ONCE, AND "NEXT" IS STILL AHEAD (owner 12/30/2026: at 1:21 PM Next step read "Next up at 1:15 PM" under "Happening now · started 1:15 PM").
describe('the day’s cues: next is ahead, and a cue is never a to-do', () => {
  const ros = [{ id: 'n1', time: '12:00', segment: 'Plate the fruit' }, { id: 'n2', time: '12:30', segment: 'Start the coffee' }, { id: 'n3', time: '17:00', segment: 'Golden hour photo' }];
  const ev = () => ({ id: 'e1', date: freezeAtNoon(), ros, rosEdited: true });

  test('a step whose minute has come is not "next up"', () => {
    const next = computeDayAlerts(ev()).find(a => a.id === 'heads-photo' || a.id === 'heads-next');
    const only = computeDayAlerts({ ...ev(), ros: ros.slice(0, 2) }).find(a => a.id === 'heads-next');
    expect(next).toBeTruthy();
    expect(only.headline).toContain('12:30 PM');
  });

  test('the to-do list takes no schedule cue: the now card and the day’s run hold the steps', () => {
    for (const rows of [ros, ros.slice(0, 2)]) {
      expect(raiseAll({ ...ev(), ros: rows }).filter(r => r.surface === 'day-of' && /^heads-/.test(r.key || ''))).toEqual([]);
    }
  });
});
