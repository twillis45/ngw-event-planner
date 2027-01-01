// The rain date (words approved 1/1/2027): named, never moved on its own.
import { rainDayWords, rainRow, rainDateError, canHaveRainDate, moveEdit, moveQuestion, keepWords, rainVendorLine } from '../rainDate';
import { withToldFacts, lateChangeText, lateChange } from '../lateChange';
import { eventFromSentence } from '../eventFromSentence';
import { parseSmartEventText } from '../smartParseEvent';

const ev = { id: 'e1', name: 'Maya’s birthday', type: 'Birthday', date: '2027-06-12', startTime: '15:00', startTimeSource: 'host', endTime: '19:00', venue: 'Cheesman Park', indoorOutdoor: 'outdoor', hostName: 'Casey' };

test('words', () => {
  expect(rainRow('2027-06-13')).toBe('Rain date: Sunday, June 13');
  expect(rainVendorLine({ ...ev, rainDate: '2027-06-13' })).toBe('The rain date is Sunday, June 13.');
  expect(rainVendorLine(ev)).toBe('');
  expect(moveQuestion({ ...ev, rainDate: '2027-06-13' })).toBe('Move your party to Sunday, June 13?');
  expect(keepWords(ev)).toBe('Keep Saturday, June 12');
});

test('outdoor plans only, and a day after the party', () => {
  expect(canHaveRainDate(ev)).toBe(true);
  expect(canHaveRainDate({ ...ev, indoorOutdoor: 'indoor' })).toBe(false);
  expect(canHaveRainDate({ ...ev, date: '' })).toBe(false);
  expect(rainDateError(ev, '2027-06-13')).toBe('');
  expect(rainDateError(ev, '2027-06-12')).toBe('Pick a day after Saturday, June 12, the day of your party.');
  expect(rainDayWords('')).toBe('');
});

test('moving changes the date once, and guests get the rain-date text', () => {
  const sent = { ...ev, rainDate: '2027-06-13', invitesSentAt: '2027-01-02T00:00:00Z', guests: [] };
  const patch = moveEdit(sent);
  expect(patch).toMatchObject({ date: '2027-06-13', rainDate: '', movedToRainDate: '2027-06-13' });
  const moved = { ...sent, ...withToldFacts(sent, patch) };
  expect(lateChange(moved).words).toContain('day');
  expect(lateChangeText(moved)).toBe("we're moving Maya's birthday to the rain date. It's now Sunday, June 13, 3:00 PM to 7:00 PM, Cheesman Park. Can you still make it? Just text me back.\n- Casey");
});

test('a rain date said at creation is kept, never the party day', () => {
  const text = 'Cookout in the park May 24, rain date May 31';
  const now = new Date('2027-01-02T12:00:00');
  const e = eventFromSentence({ text, parsed: parseSmartEventText(text, { now }), id: 'cust-r', rsvpCode: 'r', now });
  expect(e.date).toBe('2027-05-24');
  expect(e.rainDate).toBe('2027-05-31');
});
