// A RETIRED STEP IS NOT ON THE CALENDAR. The checklist reconcile (2026-08-21)
// marks a step `retired` when the decision that authored it changes ("steam
// them myself" retires the crab-house pickup). helperResponsibility.js learned
// that the hard way and left a note: "Anything else reading `timeline` owes the
// same check." The calendar didn't: a retired step stayed on its day, in the
// exported file and in the subscription feed. Made-up plan.
import { calendarItems, calendarIcs, calendarFeedItems } from '../planCalendar';

const NOW = new Date(2026, 10, 29, 12);
const EV = {
  id: 'cust-retired', name: 'Crab feast', date: '2026-12-17', guests: [], vendors: [], budget: [],
  timeline: [
    { id: 'a', task: 'Pick up the crabs at the crab house', leadDays: -1, retired: true },
    { id: 'b', task: 'Set up the steaming pots', leadDays: -1 },
  ],
};

test('a retired step is nowhere on the calendar, the file or the feed', () => {
  const labels = calendarItems(EV, NOW).items.map((x) => x.label);
  expect(labels).toContain('Set up the steaming pots');
  expect(labels).not.toContain('Pick up the crabs at the crab house');
  expect(calendarIcs(EV, NOW)).not.toContain('crab house');
  expect(calendarFeedItems(EV, NOW).map((x) => x.label)).not.toContain('Pick up the crabs at the crab house');
});

test('a retired step with no date is not counted as undated either', () => {
  const r = calendarItems({ ...EV, date: '' }, NOW);
  expect(r.undated).toBe(1);
});
