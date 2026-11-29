// HER OWN DATES ARE ON THE CALENDAR (owner, 11/29/2026: the calendar renders
// approved, gap 17). A cake tasting, a walkthrough, "pick up chairs Saturday
// 10 AM": the plan had no field for one. `ownDates` holds them (a title, a day,
// an optional time and note), and the calendar shows them everywhere the plan's
// dates go: the views, the exported file and the feed. They count even before
// the event has a date. Made-up plan.
import { calendarItems, calendarIcs, calendarFeedItems, calendarToday, addOwnDate, removeOwnDate } from '../planCalendar';

const NOW = new Date(2026, 10, 29, 12);   // Sunday, November 29
const EV = {
  id: 'cust-own', name: 'Pie night at ours', date: '2026-12-17', guests: [], vendors: [], budget: [], timeline: [],
  ownDates: [
    { id: 'o1', title: 'Cake tasting', date: '2026-12-02', time: '14:30', note: 'Sweet Crumb, bring the swatches' },
    { id: 'o2', title: 'Pick up the chairs', date: '2026-12-05' },
  ],
};
const own = (items) => items.filter((it) => it.kind === 'own');

test('each one is on its day, with its time and note', () => {
  const got = own(calendarItems(EV, NOW).items);
  expect(got.map((x) => [x.date, x.label, x.time || null, x.detail || null])).toEqual([
    ['2026-12-02', 'Cake tasting', '2:30 PM', 'Sweet Crumb, bring the swatches'],
    ['2026-12-05', 'Pick up the chairs', null, null],
  ]);
});

test('they show before the event has a date', () => {
  expect(own(calendarItems({ ...EV, date: '' }, NOW).items)).toHaveLength(2);
});

test('Today and the rest of the week list them', () => {
  const t = calendarToday(EV, NOW);
  expect(t.week.map((x) => x.label)).toEqual(expect.arrayContaining(['Cake tasting', 'Pick up the chairs']));
});

test('the file puts a timed one at its hour, and an untimed one all day', () => {
  const ics = calendarIcs(EV, NOW);
  expect(ics).toMatch(/DTSTART:20261202T143000\r\nDTEND:20261202T153000\r\nSUMMARY:Cake tasting\r\nDESCRIPTION:Sweet Crumb\\, bring the swatches/);
  expect(ics).toMatch(/DTSTART;VALUE=DATE:20261205\r\nDTEND;VALUE=DATE:20261206\r\nSUMMARY:Pick up the chairs/);
});

test('the feed carries them for the server to format', () => {
  const feed = own(calendarFeedItems(EV, NOW));
  expect(feed.find((x) => x.label === 'Cake tasting')).toMatchObject({ date: '2026-12-02', start: '14:30', minutes: 60 });
  expect(feed.find((x) => x.label === 'Pick up the chairs').start).toBeUndefined();
});

test('adding and removing: a title and a real day are required, nothing else changes', () => {
  expect(addOwnDate(EV, { title: '  ', date: '2026-12-03' })).toBeNull();
  expect(addOwnDate(EV, { title: 'Walkthrough', date: 'soon' })).toBeNull();
  expect(addOwnDate(EV, { title: 'Walkthrough', date: '2026-12-03', time: '25:00' })).toBeNull();
  const added = addOwnDate(EV, { title: ' Walkthrough ', date: '2026-12-03', time: '10:00', note: '' }, () => 'o3');
  expect(added).toEqual({ ownDates: [...EV.ownDates, { id: 'o3', title: 'Walkthrough', date: '2026-12-03', time: '10:00' }] });
  expect(removeOwnDate(EV, 'o1')).toEqual({ ownDates: [EV.ownDates[1]] });
});

// "Who (optional)" (owner's render, 11/29/2026; built once helper names were):
// a date she hands to someone carries their name, like a helper's step.
test('a date can name who has it', () => {
  const ev = { ...EV, ownDates: [{ id: 'o9', title: 'Pick up the chairs', date: '2026-12-05', who: 'Dana Ruiz' }] };
  expect(calendarItems(ev, NOW).items.find((x) => x.kind === 'own')).toMatchObject({ label: 'Pick up the chairs', who: 'Dana Ruiz' });
  expect(addOwnDate(EV, { title: 'Walkthrough', date: '2026-12-03', who: '  Dana Ruiz ' }, () => 'o4').ownDates.pop()).toEqual({ id: 'o4', title: 'Walkthrough', date: '2026-12-03', who: 'Dana Ruiz' });
});
