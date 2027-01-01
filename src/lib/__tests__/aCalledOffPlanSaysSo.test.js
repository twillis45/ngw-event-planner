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

describe('what stops and what she is told', () => {
  const { calendarItems, calendarDayItems } = require('../planCalendar');
  const { withToldFacts, lateChange, lateChangeText, lateChangeToast } = require('../lateChange');
  const sent = { ...ev, invitesSentAt: '2027-01-02T00:00:00Z', guests: [], vendors: [{ id: 'v1', name: 'Bay', status: 'Booked', cost: 400, depositAmt: 100, depositDue: '2027-05-01' }],
    timeline: [{ id: 't1', task: 'Buy ice', offsetDays: 2 }] };
  const write = (e, patch) => ({ ...e, ...withToldFacts(e, patch) });

  test('only money stays on the calendar, and the day says it is canceled', () => {
    const off = { ...sent, ...callOffEdit('') };
    const { items } = calendarItems(off, new Date('2027-01-03T12:00:00'));
    expect(items.filter((i) => i.kind !== 'money').map((i) => i.label)).toEqual(['Canceled: Maya’s birthday']);
    expect(calendarDayItems(off)).toEqual([]);
  });

  test('her guests are told, then told it is back', () => {
    const off = write(sent, callOffEdit('We’ll find another day.'));
    expect(lateChange(off).line).toBe('Your guests haven’t been told it’s off.');
    expect(lateChangeText(off)).toBe(offGuestText(off));
    expect(lateChangeToast(sent, callOffEdit(''))).toBe('');
    // not told yet, and back on: nothing to say
    expect(lateChange(write(off, backOnEdit()))).toBeNull();
    // told (Mark everyone told), and back on
    const told = { ...off, guestsToldFacts: null };
    const on = write(told, backOnEdit());
    expect(lateChange(on).line).toBe('Your guests haven’t been told it’s back on.');
    expect(lateChangeText(on)).toBe(backOnGuestText(on));
  });

  test('one guest texted it was off, and back on', () => {
    const { changeTextedEdit } = require('../lateChange');
    const off = write(sent, callOffEdit(''));
    const texted = { ...off, ...changeTextedEdit(off, { id: 'g1' }).patch };
    expect(lateChange(write(texted, backOnEdit())).line).toBe('Your guests haven’t been told it’s back on.');
  });
});
