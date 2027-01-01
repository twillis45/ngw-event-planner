// Audit batch 4, W8 (CHECKS-batch4, 12/31/2026): the end she gave is kept and used; none is made up.
import { TextEncoder } from 'util';
import { eventFromSentence } from '../lib/eventFromSentence';
import { parseSmartEventText } from '../lib/smartParseEvent';
import { calendarIcs } from '../lib/planCalendar';
import { playbookRunOfShow, ALL_PLAYBOOKS } from '../lib/playbooks';
import { getVendorRequiredQuestions as vendorQuestions } from '../lib/vendorQuestions';
import { duplicateEvent } from '../lib/duplicateEvent';
// required below: the module builds a TextEncoder when it loads

if (typeof global.TextEncoder === 'undefined') global.TextEncoder = TextEncoder;
const { inviteCalendar } = require('../../hostv2/src/inviteCalendar');
const say = (text) => { const m = eventFromSentence({ text, parsed: parseSmartEventText(text), said: {}, id: 'e', rsvpCode: 'r', now: new Date('2026-12-31T12:00:00') }); return m.event || m; };

describe('creation keeps the end she said', () => {
  test.each([
    ['3 PM to 7 PM', '3:00 PM', '19:00'],
    ['3pm to 7pm', '3:00 PM', '19:00'],
    ['from 3-7pm', '3:00 PM', '19:00'],
    ['at 8pm until midnight', '8:00 PM', '00:00'],
    ['at 3pm, ends at 9', '3:00 PM', '21:00'],
    ['at 9pm until 1am', '9:00 PM', '01:00'],
  ])('%s', (words, start, end) => {
    const e = say(`Birthday June 12 2027, 40 people, ${words}`);
    expect([e.startTimeSource === 'derived' ? undefined : e.startTime, e.endTime]).toEqual([start, end]);
  });
  test.each(['from 3', 'at 3pm', 'until June 14', 'ends at 9', 'ends at 9pm', 'until the 14th'])('"%s" saves no end', (words) => {
    expect(say(`Birthday June 12 2027, 40 people, ${words}`).endTime).toBeUndefined();
  });
});

const EV = { id: 'e1', type: 'Birthday', name: 'Party', date: '2027-06-12', startTime: '20:00', startTimeSource: 'host' };
const ics = (end) => inviteCalendar({ event: { ...EV, endTime: end }, code: 'c', brand: 'B', loc: '', note: '' });

describe('calendars', () => {
  test('the guest entry carries her end, past midnight on the next day', () => {
    expect(decodeURIComponent(ics('5:00 AM').icsHref)).toContain('DTEND:20270613T050000');
    expect(ics('23:00').gcalUrl).toContain('dates=20270612T200000/20270612T230000');
    expect(decodeURIComponent(ics('').icsHref)).not.toContain('DTEND');
  });
  test('the plan calendar and feed use her end', () => {
    const out = calendarIcs({ ...EV, endTime: '01:00' }, new Date('2027-05-01T12:00:00'));
    expect(out).toContain('DTEND:20270613T010000');
  });
});

describe('the day', () => {
  const rows = (type, more) => playbookRunOfShow({ ...EV, type, startTime: '17:00', ...more }) || [];
  const STOP = /at least an hour before the (end|hard-out|posted end)/i;
  test('every playbook that stops the bar before the end does it an hour before hers', () => {
    const seen = [];
    ALL_PLAYBOOKS.map((p) => p.type).forEach((t) => ['23:30', '01:00'].forEach((end) => rows(t, { endTime: end })
      .filter((r) => STOP.test(r.segment)).forEach((r) => { seen.push(t); expect([t, r.time]).toEqual([t, end === '23:30' ? '22:30' : '00:00']); })));
    expect(new Set(seen).size).toBeGreaterThanOrEqual(1);
  });
  test('rows written against the end follow hers', () => {
    const before = rows('Sweet 16').filter((r) => /picked up/i.test(r.segment)).map((r) => r.time);
    const after = rows('Sweet 16', { endTime: '23:45' }).filter((r) => /picked up/i.test(r.segment)).map((r) => r.time);
    expect(after).not.toEqual(before);
    expect(after[0] >= '23:45').toBe(true);
  });
});

test('a vendor question knows the end she gave', () => {
  const q = (e) => vendorQuestions({ category: 'Venue', name: 'Hall' }, e).find((x) => x.key === 'endTime');
  expect(q({ ...EV, endTime: '22:00' })).toMatchObject({ status: 'answered', value: '10:00 PM' });
  expect(q(EV)).toMatchObject({ status: 'unknown', value: 'Not tracked yet' });
});

test('a copy keeps the end time', () => {
  expect(duplicateEvent({ ...EV, endTime: '22:00' }, { id: 'e2' }).endTime).toBe('22:00');
});
