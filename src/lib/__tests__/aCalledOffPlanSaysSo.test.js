// Called off (owner-approved wording 1/1/2027, audit batch 4): one state, one reader.
import { isCalledOff, occasionWord, offHeadline, offQuestion, callOffEdit, backOnEdit, offGuestText, backOnGuestText } from '../calledOff';

const ev = { name: 'Maya’s birthday', type: 'Birthday', date: '2027-06-12', startTime: '15:00', startTimeSource: 'host', endTime: '19:00', venue: 'Cheesman Park', hostName: 'Casey' };

test.each([
  ['Birthday', 'party'], ['Repast', 'gathering'], ['Couples Trip', 'trip'], ['Group Trip', 'trip'], ['Wedding', 'event'],
  ['Vow Renewal', 'event'], ['Elopement', 'event'], ['Board Meeting', 'event'], ['Conference', 'event'], ['Team Retreat', 'event'], ['Client Dinner', 'event'], ['Holiday Party', 'party'],
])('%s is called a %s', (type, word) => expect(occasionWord({ type })).toBe(word));

test('off and back on are one field', () => {
  expect(isCalledOff(ev)).toBe(false);
  const off = { ...ev, ...callOffEdit('  We’ll find another day.  ', '2027-01-01T10:00:00Z') };
  expect(isCalledOff(off)).toBe(true);
  expect(off.calledOff).toEqual({ at: '2027-01-01T10:00:00Z', words: 'We’ll find another day.' });
  expect(offHeadline(off)).toBe('This party is off.');
  expect(offQuestion(off)).toBe('Call off “Maya’s birthday”?');
  expect(isCalledOff({ ...off, ...backOnEdit() })).toBe(false);
});

// Texts are plain, as every draft she sends is (inviteMessageDraft.plainText).
test('the messages she sends', () => {
  const off = { ...ev, ...callOffEdit('We\'ll find another day.') };
  expect(offGuestText(off)).toBe('Maya\'s birthday is off. It was set for Saturday, June 12. We\'ll find another day. No need to reply.\n- Casey');
  expect(offGuestText({ ...ev, ...callOffEdit('') })).toBe('Maya\'s birthday is off. It was set for Saturday, June 12. No need to reply.\n- Casey');
  expect(offGuestText({ ...off, type: 'Repast', name: 'Ada\'s repast' })).toBe('we won\'t be gathering on Saturday, June 12 for Ada\'s repast. We\'ll find another day. No need to reply.\n- Casey');
  expect(backOnGuestText(ev)).toBe('Maya\'s birthday is back on: Saturday, June 12, 3:00 PM to 7:00 PM, Cheesman Park. Can you make it? Just text me back.\n- Casey');
});

test('a reply from a page left open is told why', () => {
  const { isRefusedReply, refusedReplyLine } = require('../api/rsvp');
  expect(isRefusedReply({ status: 409 })).toBe(true);
  expect(refusedReplyLine({ status: 409 }, { type: 'Birthday' })).toBe('This party is off, so there’s no need to reply.');
});
