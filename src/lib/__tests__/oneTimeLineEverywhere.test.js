// ─── ONE TIME LINE, EVERY SURFACE (real-delivery run 12/1/2026, live 0c3734ce) ─
//
// A Thanksgiving made through "Start my event" at 3 PM went out with an
// invite email that said "When: Saturday, December 19 · 3:00 PM" on its card
// and "2:00 PM (dinner at 3:00 PM)" in the host's note below it; the guest
// page agreed with the note. Creation was right: it stamped the serve meaning
// (startTimeMeans 'serve', arrivalLeadMin 60). The time it stored was "3:00 PM",
// the way she said it, and the server's reader only read "15:00", so the card
// printed the raw string. The 11/28 fix was tested on "15:00" alone.
//
// Now there is ONE line: lib/eventWhen.eventTimeLine. The invite page, the
// invite card and the helper page call it; backend/app/outward.time_line is
// its line-for-line port for the emails. This fixture is the contract both
// sides pin (backend/tests/test_one_time_line_everywhere.py reads the same
// rows), and its first row IS what creation builds for her sentence.
import { parseSmartEventText } from '../smartParseEvent';
import { eventFromSentence } from '../eventFromSentence';
import { eventTimeLine } from '../eventWhen';
import { timePhrase } from '../doItForMe';

const CASES = require('./fixtures/outwardWhen.fixture.json');

describe.each(CASES.map((c) => [c.id, c]))('%s', (_id, c) => {
  test('the app gives the fixture\'s time line', () => {
    expect(eventTimeLine(c.event)).toBe(c.expect);
  });
});

describe('the exact case: "Start my event" for a Thanksgiving at 3 PM', () => {
  const NOW = new Date(2026, 11, 1, 12, 0, 0);
  beforeEach(() => { jest.useFakeTimers(); jest.setSystemTime(NOW); });
  afterEach(() => { jest.useRealTimers(); });
  const TIME_KEYS = ['startTime', 'startTimeSource', 'startTimeMeans', 'arrivalLeadMin'];
  const build = (text) => eventFromSentence({
    text, parsed: parseSmartEventText(text, { now: NOW }), id: 'cust-test-tg', rsvpCode: 'R'.repeat(22), now: NOW,
  });

  test.each([
    'Thanksgiving on Saturday December 19 at 3pm',
    'Thanksgiving dinner for 14 on December 19 at 3pm',
  ])('%s → the fixture row the server is tested on', (text) => {
    const ev = build(text);
    const row = CASES.find((c) => c.id === 'created-thanksgiving-3pm').event;
    // What creation stores is exactly the row backend/tests reads, so the
    // server's card is tested on the event this sentence makes.
    TIME_KEYS.forEach((k) => expect([k, ev[k]]).toEqual([k, row[k]]));
    expect(ev.type).toBe(row.type);
    expect(ev.date).toBe(row.date);
  });

  test('the card line, the note and the invite page say the same two times', () => {
    const ev = build('Thanksgiving on Saturday December 19 at 3pm');
    expect(eventTimeLine(ev)).toBe('2:00 PM, dinner at 3:00 PM');
    // The host's note (doItForMe.timePhrase) says it the way the page does,
    // from the same reader (owner, 12/1/2026): not "(dinner at 3:00 PM)".
    expect(timePhrase(ev)).toBe('2:00 PM, dinner at 3:00 PM');
    expect(timePhrase(ev)).toBe(eventTimeLine(ev));
  });
});

describe('the host note takes its wording from eventTimeLine, not a copy', () => {
  test.each(CASES.filter((c) => c.event.startTimeMeans === 'serve' && /dinner at/.test(c.expect)).map((c) => [c.id, c]))(
    '%s', (_id, c) => {
      expect(timePhrase(c.event)).toBe(eventTimeLine(c.event));
    });
});
