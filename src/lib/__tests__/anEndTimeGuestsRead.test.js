// The end time, as guests read it (owner-approved wording 1/1/2027, audit batch 4). Shown only when she gave one.
import { endTimeLine } from '../eventWhen';
import { inviteCardModel } from '../inviteCard';

const day = { date: '2027-06-12', startTime: '15:00', startTimeSource: 'host', endTime: '19:00' };

test.each([
  ['a start and an end', day, '3:00 PM to 7:00 PM'],
  ['dinner has its own time', { ...day, startTimeMeans: 'serve', arrivalLeadMin: 60 }, '2:00 PM, dinner at 3:00 PM, ends at 7:00 PM'],
  ['past midnight', { ...day, startTime: '20:00', endTime: '01:00' }, '8:00 PM to 1:00 AM'],
  ['more than one day', { ...day, endDate: '2027-06-13' }, 'Starts at 3:00 PM, ends at 7:00 PM on the last day'],
  ['no start at all', { date: day.date, endTime: '19:00' }, 'Ends at 7:00 PM'],
  ['only a part of the day', { date: day.date, timeOfDay: 'afternoon', endTime: '19:00' }, 'Ends at 7:00 PM'],
  ['a start we guessed', { ...day, startTimeSource: 'derived' }, 'Ends at 7:00 PM'],
])('%s', (_n, ev, line) => expect(endTimeLine(ev)).toBe(line));

// No approved words for these, so no end is claimed and the time line stays as it was.
test.each([
  ['no end', { ...day, endTime: '' }],
  ['an end that is not a time', { ...day, endTime: 'late' }],
  ['several days with dinner at its own time', { ...day, endDate: '2027-06-13', startTimeMeans: 'serve', arrivalLeadMin: 60 }],
  ['several days and no exact start', { date: day.date, endDate: '2027-06-13', endTime: '19:00' }],
])('%s: no end line', (_n, ev) => expect(endTimeLine(ev)).toBe(''));

test('the invite card she texts reads the same end', () => {
  const when = inviteCardModel({ ...day, name: 'Maya’s birthday', type: 'Birthday' }).facts.find((f) => f.label === 'When');
  expect(when.sub).toBe('3:00 PM to 7:00 PM');
});
