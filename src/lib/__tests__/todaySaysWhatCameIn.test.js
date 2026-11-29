// TODAY SAYS WHAT CAME IN (owner, 11/29/2026: the calendar renders, gap C3;
// "take your recommendations"). Today opens with "3 replies since yesterday",
// counted from each guest's own reply time (guests[].repliedAt, kept since
// 11/29/2026). A reply with no time is never guessed into the count.
import { calendarToday } from '../planCalendar';

const NOW = new Date(2026, 10, 29, 12);   // Sunday, November 29, noon local
const at = (d, h) => new Date(2026, 10, d, h).toISOString();
const EV = { id: 'cust-in', name: 'Pie night', date: '2026-12-17', vendors: [], budget: [], timeline: [],
  guests: [
    { id: 'a', name: 'Ada', rsvp: 'Yes', repliedAt: at(29, 9) },    // today
    { id: 'b', name: 'Bo', rsvp: 'No', repliedAt: at(28, 8) },      // yesterday
    { id: 'c', name: 'Cy', rsvp: 'Yes', repliedAt: at(27, 23) },    // before yesterday
    { id: 'd', name: 'Di', rsvp: 'Yes' },                            // no time: not counted
  ] };

test('replies since the start of yesterday, by their own time', () => {
  expect(calendarToday(EV, NOW).repliesSince).toBe(2);
});

test('no stamps, no count', () => {
  expect(calendarToday({ ...EV, guests: [{ id: 'd', name: 'Di', rsvp: 'Yes' }] }, NOW).repliesSince).toBe(0);
});
