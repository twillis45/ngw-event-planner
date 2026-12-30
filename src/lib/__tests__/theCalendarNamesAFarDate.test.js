// "Nothing due today — next is Tuesday" over a step eleven months away (owner 12/30/2026). A weekday names a date only
// within the coming week; past that the date is named, with its year when it is not this year.
import fs from 'node:fs';
import path from 'node:path';
import { nextDueWords } from '../planCalendar';

test('tomorrow and the coming week keep their plain words', () => {
  expect(nextDueWords('2026-12-31', '2026-12-30')).toBe('tomorrow');
  expect(nextDueWords('2027-01-05', '2026-12-30')).toBe('Tuesday');
});

test('a week or more out names the date, so the same weekday is never read as this one', () => {
  expect(nextDueWords('2027-01-06', '2026-12-30')).toBe('January 6, 2027');
  expect(nextDueWords('2027-11-30', '2026-12-30')).toBe('November 30, 2027');
  expect(nextDueWords('2026-11-30', '2026-09-01')).toBe('November 30');
});

test('the calendar rail reads it here', () => {
  const rail = fs.readFileSync(path.join(process.cwd(), 'hostv2/src/NeuCalendarRail.jsx'), 'utf8');
  expect(rail).toContain('nextDueWords(nextOpen.date, today)');
  expect(rail).not.toMatch(/weekday: 'long' \}\)/);
});
