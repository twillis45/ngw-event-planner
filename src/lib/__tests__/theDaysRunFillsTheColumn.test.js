// THE DAY'S RUN FILLS THE NEW SHELL'S LIST COLUMN ON THE DAY (owner, 11/30/2026,
// "Go with recommendations"). dayRunAfter reads the same run of show as the
// day-of hero and names what comes after the hero's cue. Made-up events.
import { dayOfHero, dayRunAfter } from '../dayOfHero';

const PARTY = {
  id: 'run-party', name: 'Maya’s 40th Birthday', type: 'Birthday', date: '2027-03-06',
  startTime: '18:00', startTimeSource: 'host', guestMode: 'count', guestCount: 20,
  budget: [], vendors: [], guests: [], timeline: [],
  rosEdited: true,
  ros: [
    { id: 'r1', time: '17:00', segment: 'Set up the room' },
    { id: 'r2', time: '18:00', segment: 'Guests arrive' },
    { id: 'r3', time: '19:00', segment: 'Dinner' },
    { id: 'r4', time: '20:00', segment: 'Cake and toasts' },
    { id: 'r5', time: '21:30', segment: 'Wrap up' },
  ],
};
const at = (h, mi = 0) => new Date(2027, 2, 6, h, mi);

test('after the cue the clock is on: the next three, in time order', () => {
  const hero = dayOfHero(PARTY, at(18, 30));
  expect(hero.cue.segment).toBe('Guests arrive');
  expect(dayRunAfter(PARTY, at(18, 30)).map((r) => r.segment)).toEqual(['Dinner', 'Cake and toasts', 'Wrap up']);
});
test('it never repeats the hero’s cue, and runs out honestly', () => {
  expect(dayRunAfter(PARTY, at(21, 45)).map((r) => r.segment)).toEqual([]);
  expect(dayRunAfter(PARTY, at(20, 10), 1).map((r) => r.segment)).toEqual(['Wrap up']);
});
test('on any other day, nothing', () => {
  expect(dayRunAfter(PARTY, new Date(2027, 2, 5, 12))).toEqual([]);
});
