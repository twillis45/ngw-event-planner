// STEPS WITH NO DATE ARE NAMED (owner, 11/29/2026: the calendar renders
// approved, gaps 8 and 11). The calendar only counted them ("3 steps have no
// date"), and a plan with no date showed nothing at all. calendarItems now
// names each undated step with its lead (how long before the day) and whether
// it's done, so the calendar can list them in order: the plan reads before it
// has a date. Made-up plan.
import { calendarItems, leadWords } from '../planCalendar';

const EV = {
  id: 'cust-nodate', name: 'Lake weekend', date: '', guests: [], vendors: [], budget: [],
  timeline: [
    { id: 'a', task: 'Book the rental house', leadDays: -70 },
    { id: 'b', task: 'Send the invite', leadDays: -56, done: true },
    { id: 'c', task: 'Plan the meals', leadDays: -21 },
    { id: 'd', task: 'Pick a date' },                      // no lead at all
  ],
};

test('with no date, every step is named, in order, with its lead and whether it is done', () => {
  const { items, undatedItems } = calendarItems(EV, new Date(2026, 10, 29, 12));
  expect(items.filter((x) => x.kind === 'task')).toEqual([]);
  expect(undatedItems.map((x) => [x.label, x.lead, x.done])).toEqual([
    ['Book the rental house', -70, false],
    ['Send the invite', -56, true],
    ['Plan the meals', -21, false],
    ['Pick a date', null, false],
  ]);
});

test('the lead reads in words', () => {
  expect([-70, -21, -14, -7, -3, -1, 0, 1, 2, null].map(leadWords)).toEqual([
    '10 weeks before', '3 weeks before', '2 weeks before', '1 week before', '3 days before', 'The day before', 'On the day', 'The day after', '2 days after', '',
  ]);
});
