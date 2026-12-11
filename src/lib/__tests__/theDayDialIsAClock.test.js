// THE DAY DIAL IS A CLOCK (owner 12/11/2026): moments sit at their time, hour ticks between, the phase is dayPhases' rule.
import { dialClock } from '../../../hostv2/src/neuMode.js';

const minsOf = (s) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || '')); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };

test('moments sit at their time across 330 degrees', () => {
  const c = dialClock([{ time: '14:00', type: 'prep' }, { time: '16:00' }, { time: '19:00' }], { minsOf });
  expect(c.byTime).toBe(true);
  expect(c.deg).toEqual([0, 132, 330]);
});

test('phases follow the doors: setup before, doors at, the event after, prep after is send-off', () => {
  const c = dialClock([{ time: '14:00', type: 'prep' }, { time: '16:00' }, { time: '17:00' }, { time: '21:00', type: 'prep' }], { minsOf });
  expect(c.phases).toEqual(['setup', 'doors', 'program', 'wrap']);
});

test('hour ticks run from the first hour to the last, labelled on a 12-hour clock', () => {
  const c = dialClock([{ time: '14:30' }, { time: '17:00' }], { minsOf });
  expect(c.ticks.map((t) => t.label)).toEqual(['3p', '4p', '5p']);
});

test('a moment without a time sits between its neighbours; same-time moments stay 6 degrees apart', () => {
  const c = dialClock([{ time: '14:00' }, { segment: 'pencil' }, { time: '18:00' }, { time: '18:00' }], { minsOf });
  expect(c.deg[1] > c.deg[0] && c.deg[1] < c.deg[2]).toBe(true);
  expect(c.deg[3] - c.deg[2] > 5.9).toBe(true);
});

test('no clock to read: even notches, no ticks', () => {
  const c = dialClock([{ segment: 'a' }, { segment: 'b' }, { segment: 'c' }], { minsOf });
  expect(c.byTime).toBe(false);
  expect(c.deg).toEqual([0, 120, 240]);
  expect(c.ticks).toEqual([]);
});

test('the event start time is when guests arrive, not the first cooking step (owner 12/11, "what does doors mean here")', () => {
  const c = dialClock([{ time: '09:45', type: 'food' }, { time: '13:30' }, { time: '14:00' }, { time: '17:00' }], { minsOf, startMin: 14 * 60 });
  expect(c.phases).toEqual(['setup', 'setup', 'doors', 'program']);
});
