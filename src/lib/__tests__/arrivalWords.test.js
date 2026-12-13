// ─── A TRIP SAYS WHO ARRIVES, NEVER "DOORS" OR "GUESTS" (owner 12/13/2026: "couples trip talks about doors at 3PM") ───
// The Date & time page said "Doors at 3 PM", the field said "guests arrive:", the Day's list said "Before guests arrive"
// on a trip for two. One leaf names the words by who arrives; every surface reads it.
import { arrivalWords } from '../arrivalWords';
import { startTimeFieldWords } from '../eventWhen';

const couples = { type: 'Couples Trip', date: '2027-06-10', startTime: '15:00' };
const group = { type: 'Group Trip', date: '2027-03-05', startTime: '15:00' };
const party = { type: 'Birthday', date: '2027-03-05', startTime: '15:00' };

test('a trip for two: you arrive', () => {
  expect(arrivalWords(couples)).toMatchObject({ time: 'You arrive', field: 'you arrive:', aria: 'What time you arrive', dayList: 'Before you arrive' });
});
test('a group trip: everyone arrives', () => {
  expect(arrivalWords(group)).toMatchObject({ time: 'Everyone arrives', field: 'everyone arrives:', aria: 'What time everyone arrives', dayList: 'Before everyone arrives' });
});
test('a party keeps its doors and its guests', () => {
  expect(arrivalWords(party)).toMatchObject({ time: 'Doors', field: 'guests arrive:', aria: 'What time guests arrive', dayList: 'Before guests arrive' });
  expect(arrivalWords(null).time).toBe('Doors');
});
test('a destination event outside the US that is not a trip stays a party', () => {
  expect(arrivalWords({ type: 'Wedding', venueCountry: 'MX' }).time).toBe('Doors');
});
test('the start-time field words follow it', () => {
  expect(startTimeFieldWords(couples).label).toBe('you arrive:');
  expect(startTimeFieldWords(group).aria).toBe('What time everyone arrives');
  expect(startTimeFieldWords(party).label).toBe('guests arrive:');
});
