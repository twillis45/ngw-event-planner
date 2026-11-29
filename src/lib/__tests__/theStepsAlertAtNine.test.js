// THE STEPS ALERT AT NINE (owner, 11/29/2026: "Approve the renders, go with
// your recommendations", call 1): in the exported file and in the feed, each
// open dated thing to do alerts at 9:00 AM on its day; three or more on one day
// become ONE alert with the count. The rule lives here (lib/planCalendar); the
// server's feed only formats the alert text it is given. A day that has passed
// gets no alert (it would ring the moment she adds it). Made-up plan.
import { calendarIcs, calendarFeedItems } from '../planCalendar';

const NOW = new Date(2026, 10, 29, 12);   // Sunday, November 29
const EV = {
  id: 'cust-alerts', name: 'Pie night at ours', date: '2026-12-17', startTime: '18:00', startTimeSource: 'host',
  guests: [], vendors: [], budget: [],
  timeline: [
    { id: 'a1', task: 'Order the pies', leadDays: -16 },        // Dec 1: alone
    { id: 'b1', task: 'Borrow the chairs', leadDays: -10 },     // Dec 7: three that day
    { id: 'b2', task: 'Buy the candles', leadDays: -10 },
    { id: 'b3', task: 'Iron the tablecloth', leadDays: -10 },
    { id: 'b4', task: 'Already done', leadDays: -10, done: true },
    { id: 'p1', task: 'Pick the date', leadDays: -30 },         // Nov 17: passed
  ],
};

const events = (ics) => ics.split('BEGIN:VEVENT').slice(1).map((v) => v.split('END:VEVENT')[0]);
const summary = (v) => (v.match(/SUMMARY:(.*)/) || [])[1];
const alarms = (v) => v.split('BEGIN:VALARM').slice(1).map((a) => a.split('END:VALARM')[0]);

test('a step alone on its day alerts at 9:00 AM with its own name', () => {
  const v = events(calendarIcs(EV, NOW)).find((x) => /Order the pies/.test(summary(x)));
  const [a] = alarms(v);
  expect(alarms(v)).toHaveLength(1);
  expect(a).toMatch(/TRIGGER:PT9H\r?\n/);
  expect(a).toMatch(/ACTION:DISPLAY/);
  expect(a).toMatch(/DESCRIPTION:To do: Order the pies/);
});

test('three on one day ring once, with the count', () => {
  const day = events(calendarIcs(EV, NOW)).filter((x) => /chairs|candles|tablecloth/.test(summary(x)));
  expect(day).toHaveLength(3);
  const rung = day.flatMap(alarms);
  expect(rung).toHaveLength(1);
  expect(rung[0]).toMatch(/DESCRIPTION:3 things due today for Pie night at ours/);
});

test('a passed day and the event itself carry no step alert', () => {
  const all = events(calendarIcs(EV, NOW));
  const passed = all.find((x) => /Pick the date/.test(summary(x)));
  expect(passed && alarms(passed)).toEqual([]);
  const ev = all.find((x) => /DTSTART:20261217T180000/.test(x));
  expect(ev).toBeTruthy();
  expect(alarms(ev)).toEqual([]);
});

test('the feed carries the same alerts for the server to format', () => {
  const feed = calendarFeedItems(EV, NOW);
  const alerted = feed.filter((it) => it.alert);
  // The plan's suggested send rings too: it is a thing to do on its day.
  expect(alerted.map((it) => it.alert).sort()).toEqual(['3 things due today for Pie night at ours', 'Send: the day’s details', 'To do: Order the pies']);
  expect(feed.find((it) => /Pick the date/.test(it.label)).alert).toBeUndefined();
});
