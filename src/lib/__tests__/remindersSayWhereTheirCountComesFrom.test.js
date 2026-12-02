// REMINDERS SAY WHERE THEIR COUNT COMES FROM (Wave 2 group D, owner-approved
// renders 12/1/2026): "Add N reminders" is a number, so the sheet says what it
// is made of — the run's timed steps, booked vendors' arrivals and the guests'
// arrival — with real plurals (coordinator, 12/1/2026: "1 booked vendor's
// arrival", "3 booked vendors' arrivals").
import { dayRemindersSource } from '../planCalendar';

const rows = (steps, vendors, guests) => [
  ...Array.from({ length: steps }, (_, i) => ({ id: 'ros-' + i })),
  ...Array.from({ length: vendors }, (_, i) => ({ id: 'vendor-v' + i })),
  ...(guests ? [{ id: 'guests' }] : []),
];

describe('dayRemindersSource', () => {
  it('one vendor reads as one arrival', () => {
    expect(dayRemindersSource(rows(14, 1, false))).toBe('From your plan: 14 timed steps on your day and 1 booked vendor’s arrival.');
  });
  it('several vendors read as their arrivals', () => {
    expect(dayRemindersSource(rows(2, 3, false))).toBe('From your plan: 2 timed steps on your day and 3 booked vendors’ arrivals.');
  });
  it('one step is singular', () => {
    expect(dayRemindersSource(rows(1, 0, false))).toBe('From your plan: 1 timed step on your day.');
  });
  it('the guests’ arrival joins the list last', () => {
    expect(dayRemindersSource(rows(3, 2, true))).toBe('From your plan: 3 timed steps on your day, 2 booked vendors’ arrivals and when guests arrive.');
  });
  it('nothing to remind is no line', () => {
    expect(dayRemindersSource([])).toBe('');
  });
});
