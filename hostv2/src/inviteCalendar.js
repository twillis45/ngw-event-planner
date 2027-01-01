// The guest invite's calendar entry: the Google link and the .ics. Pulled out of
// InviteV2.jsx so a test can run it under any time zone (C2, 12/14/2026).
//
// Dates are the event's own calendar dates ("YYYY-MM-DD" strings) and are never
// pushed through a Date's local-to-UTC conversion: the old end-date arithmetic
// ended in toISOString(), which is UTC, so in a UTC+13 / UTC+14 zone (Auckland
// in summer, Kiritimati) noon local is the day before in UTC and the all-day end
// landed one day early.
import { spanEnd } from '@app/lib/dates';
import { eventStartLabel, eventClock } from '@app/lib/eventWhen';
import { parseClock } from '@app/lib/clock';

// "2027-02-28" -> "20270301": the next calendar day, by UTC arithmetic on the
// date's own digits, so no local zone is involved.
const nextDayCompact = (iso) => {
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10).replace(/-/g, '');
};

// Fold a content line to at most 75 octets, never inside a UTF-8 character
// (RFC 5545 3.1). Continuation lines start with one space, which counts.
// (TextEncoder, not Node's Buffer: this runs in the browser bundle.)
const utf8 = new TextEncoder();
const fold = (line) => {
  const out = [];
  let cur = '', curBytes = 0, limit = 75;
  for (const ch of line) {
    const n = utf8.encode(ch).length;
    if (curBytes + n > limit) { out.push(cur); cur = ' '; curBytes = 1; limit = 75; }
    cur += ch; curBytes += n;
  }
  out.push(cur);
  return out;
};

const pad2 = (n) => String(n).padStart(2, '0');

export function inviteCalendar({ event, code, brand, loc, note, now = new Date() }) {
  const calDate = String(event.date || '').replace(/-/g, '');
  const last = event.date ? (spanEnd(event) || String(event.date).slice(0, 10)) : '';
  const calEnd = event.date ? nextDayCompact(last) : '';

  // The hour the host set, as a floating local time (no zone: the event has none,
  // and a guest's calendar shows it at the same clock hour wherever they are,
  // the same choice the host's own calendar file makes). Only a one-day event
  // that has a confirmed clock time carries it: a multi-day event stays an
  // all-day span, because a start time with no end would collapse the span. A
  // suggested ("derived") hour or a bucket like "Afternoon" is never written as fact.
  const exact = eventStartLabel(event);
  const mins = exact && exact.kind === 'exact' ? eventClock(event).arrivalMin : null;
  const timed = event.date && mins != null && last === String(event.date).slice(0, 10);
  const startStamp = timed ? `${calDate}T${pad2(Math.floor(mins / 60))}${pad2(mins % 60)}00` : '';

  // Her end, when she gave one: past midnight is the next day. None given, none written.
  const end = timed ? parseClock(event.endTime) : null;
  const endStamp = end == null ? '' : `${end > mins ? calDate : calEnd}T${pad2(Math.floor(end / 60))}${pad2(end % 60)}00`;

  const gcalUrl = event.date
    ? 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(event.name || 'Event')
      + '&dates=' + (timed ? startStamp + '/' + (endStamp || startStamp) : calDate + '/' + calEnd)
      + (loc ? '&location=' + encodeURIComponent(loc) : '')
      + (note ? '&details=' + encodeURIComponent(note) : '')
    : null;

  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const icsHref = event.date
    ? 'data:text/calendar;charset=utf-8,' + encodeURIComponent([
      'BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//NGW ${brand}//Guest Invite//EN`,
      'BEGIN:VEVENT', `UID:invite-${event.id}-${code}@ngw-events`, `DTSTAMP:${stamp}`,
      // A timed entry with no end from her has a start and no end (RFC 5545: DTEND must be later than
      // DTSTART, and we do not invent a length); an all-day entry's DTEND is the
      // exclusive next day.
      ...(timed ? [`DTSTART:${startStamp}`, ...(endStamp ? [`DTEND:${endStamp}`] : [])] : [`DTSTART;VALUE=DATE:${calDate}`, `DTEND;VALUE=DATE:${calEnd}`]),
      `SUMMARY:${String(event.name || 'Event').replace(/[,;]/g, ' ')}`,
      // RFC 5545 text: a comma or semicolon is escaped, so the address keeps them.
      ...(loc ? [`LOCATION:${loc.replace(/([\\,;])/g, '\\$1')}`] : []),
      ...(note ? [`DESCRIPTION:${note.replace(/[,;\\]/g, ' ')}`] : []),
      'END:VEVENT', 'END:VCALENDAR'].flatMap(fold).join('\r\n') + '\r\n')
    : null;
  return { gcalUrl, icsHref };
}
