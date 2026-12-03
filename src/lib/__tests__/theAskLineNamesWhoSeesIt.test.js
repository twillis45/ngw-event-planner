// ─── THE "ASK YOUR HOST" LINE NAMES WHO SEES IT (live check, 12/3/2026) ─────
// The guest page's "Ask your host" card said "Only Vida sees it". A claimed
// co-host and the event's studio read the questions too: every host route in
// backend/app/routers/guest_messages.py authorizes with
// rsvp._assert_event_studio_read, which grants studio members and accepted
// per-event co-hosts. The line follows the owner-approved contact-line pattern
// (12/3/2026, wording A): "Only {Host} and anyone hosting with them can see
// it."; with no host name, "Only your hosts can see it."
import { guestAskLine } from '../rsvpContactLine';

test('with the host’s first name', () => {
  expect(guestAskLine('Vida')).toBe('A question about the day — parking, timing, what to bring. Only Vida and anyone hosting with them can see it.');
});

test('with no host name', () => {
  const fallback = 'A question about the day — parking, timing, what to bring. Only your hosts can see it.';
  expect(guestAskLine('')).toBe(fallback);
  expect(guestAskLine(null)).toBe(fallback);
  expect(guestAskLine('   ')).toBe(fallback);
});
