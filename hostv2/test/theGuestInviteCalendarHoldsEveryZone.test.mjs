// C2 (calendars audit, 12/14/2026): the guest invite's .ics and Google link wrote
// the wrong end date in UTC+13 / UTC+14 zones (a toISOString() shifted the date
// into UTC). Each case sets process.env.TZ (Node re-reads it on assignment) and
// asserts the zone really took, so a no-op TZ cannot pass. No iCalendar parser
// is installed (no ical.js / icalendar / vobject in node_modules), so the file
// is hand-parsed.
import { describe, it, expect } from 'vitest';
import { inviteCalendar } from '../src/inviteCalendar.js';

const ZONES = ['Pacific/Auckland', 'Pacific/Kiritimati', 'America/New_York', 'Asia/Tokyo'];
// getTimezoneOffset() of a January and a July date: proof the zone took.
const OFFSETS = { 'Pacific/Auckland': [-780, -720], 'Pacific/Kiritimati': [-840, -840], 'America/New_York': [300, 240], 'Asia/Tokyo': [-540, -540] };

// date, endDate, expected DTSTART, expected exclusive DTEND
const CASES = [
  { name: 'one day', date: '2027-11-07', endDate: '', start: '20271107', end: '20271108' },
  { name: 'multi-day', date: '2027-03-14', endDate: '2027-03-16', start: '20270314', end: '20270317' },
  { name: 'leap day', date: '2028-02-29', endDate: '', start: '20280229', end: '20280301' },
  { name: 'year boundary', date: '2026-12-31', endDate: '2027-01-01', start: '20261231', end: '20270102' },
  { name: 'year boundary, one day', date: '2026-12-31', endDate: '', start: '20261231', end: '20270101' },
];

const run = (tz, { loc = '', note = '', ...event }) => {
  process.env.TZ = tz;
  expect([new Date(2027, 0, 15).getTimezoneOffset(), new Date(2027, 6, 15).getTimezoneOffset()]).toEqual(OFFSETS[tz]);
  return inviteCalendar({ event, code: 'abc', brand: 'Test', loc, note });
};
const unfold = (s) => s.replace(/\r\n[ \t]/g, '');
const prop = (ics, name) => { const m = new RegExp('^' + name + '([;:].*)$', 'm').exec(unfold(ics)); return m ? m[1] : null; };
const icsOf = (href) => decodeURIComponent(href.replace('data:text/calendar;charset=utf-8,', ''));

describe('guest invite calendar entry, all-day', () => {
  for (const tz of ZONES) for (const c of CASES) {
    it(`${tz} | ${c.name}: DTSTART ${c.start}, DTEND ${c.end}, same dates in the Google link`, () => {
      const r = run(tz, { id: 'e1', name: 'Rosa', date: c.date, endDate: c.endDate });
      const ics = icsOf(r.icsHref);
      expect(prop(ics, 'DTSTART')).toBe(';VALUE=DATE:' + c.start);
      expect(prop(ics, 'DTEND')).toBe(';VALUE=DATE:' + c.end);
      expect(new URL(r.gcalUrl).searchParams.get('dates')).toBe(c.start + '/' + c.end);
    });
  }
});

describe('guest invite calendar entry, file shape', () => {
  const ev = { id: 'e1', name: 'Rosa Dinner', date: '2027-03-14', endDate: '2027-03-16',
    venueName: 'x' };
  for (const tz of ZONES) {
    it(`${tz}: DTSTAMP is UTC now, ends in CRLF, every line CRLF-terminated and at most 75 octets`, () => {
      const long = 'A very long place name, 1234567890 Boulevard of the Considerably Long Street Names, Suite 400, Springfield, ST 12345';
      const r = run(tz, { ...ev, loc: long, note: 'x'.repeat(200) });
      const ics = icsOf(r.icsHref);
      expect(ics.endsWith('\r\n')).toBe(true);
      expect(ics.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
      const stamp = /^DTSTAMP:(\d{8}T\d{6}Z)$/m.exec(unfold(ics));
      expect(stamp).not.toBeNull();
      const s = stamp[1];
      const t = Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8), +s.slice(9, 11), +s.slice(11, 13), +s.slice(13, 15));
      expect(Math.abs(Date.now() - t)).toBeLessThan(120000);
      for (const line of ics.split('\r\n').slice(0, -1)) expect(Buffer.byteLength(line, 'utf8')).toBeLessThanOrEqual(75);
      // the long fields survive folding intact
      expect(unfold(ics)).toContain('LOCATION:' + long.replace(/,/g, '\\,'));
      for (const k of ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:', 'BEGIN:VEVENT', 'UID:invite-e1-', 'SUMMARY:Rosa Dinner', 'END:VEVENT', 'END:VCALENDAR']) expect(unfold(ics)).toContain(k);
    });
  }
});

describe('guest invite calendar entry, start time', () => {
  for (const tz of ZONES) {
    it(`${tz}: a one-day event with a time the host set is a floating local time`, () => {
      const r = run(tz, { id: 'e1', name: 'Rosa', date: '2028-02-29', startTime: '18:00' });
      const ics = icsOf(r.icsHref);
      expect(prop(ics, 'DTSTART')).toBe(':20280229T180000');
      expect(prop(ics, 'DTEND')).toBeNull();   // a start and no invented end
      expect(new URL(r.gcalUrl).searchParams.get('dates')).toBe('20280229T180000/20280229T180000');
    });
    it(`${tz}: a time the app suggested (derived) never reaches the file`, () => {
      const r = run(tz, { id: 'e1', name: 'Rosa', date: '2028-02-29', startTime: '18:00', startTimeSource: 'derived' });
      expect(prop(icsOf(r.icsHref), 'DTSTART')).toBe(';VALUE=DATE:20280229');
    });
    it(`${tz}: a multi-day event keeps its whole span even with a time`, () => {
      const r = run(tz, { id: 'e1', name: 'Rosa', date: '2027-03-14', endDate: '2027-03-16', startTime: '18:00' });
      const ics = icsOf(r.icsHref);
      expect(prop(ics, 'DTSTART')).toBe(';VALUE=DATE:20270314');
      expect(prop(ics, 'DTEND')).toBe(';VALUE=DATE:20270317');
    });
  }
});
