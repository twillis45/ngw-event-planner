// ─── THE "ASK YOUR HOST" LINE NAMES WHO SEES IT (live check, 12/3/2026) ─────
// The guest page's "Ask your host" card said "Only Vida sees it". A claimed
// co-host and the event's studio read the questions too: every host route in
// backend/app/routers/guest_messages.py authorizes with
// rsvp._assert_event_studio_read, which grants studio members and accepted
// per-event co-hosts. The line follows the owner-approved contact-line pattern
// (12/3/2026, wording A): "Only {Host} and anyone hosting with them can see
// it."; with no host name, "Only your hosts can see it."
import { guestAskLine, openedLine } from '../rsvpContactLine';

test('with the host’s first name', () => {
  expect(guestAskLine('Vida')).toBe('A question about the day — parking, timing, what to bring. Only Vida and anyone hosting with them can see it.');
});

test('with no host name', () => {
  const fallback = 'A question about the day — parking, timing, what to bring. Only your hosts can see it.';
  expect(guestAskLine('')).toBe(fallback);
  expect(guestAskLine(null)).toBe(fallback);
  expect(guestAskLine('   ')).toBe(fallback);
});

// The footer's "opened" disclosure said "Your host can see when you last
// opened this invite." host_invite_opens authorizes the same way, so co-hosts
// see opens too (owner, 12/4/2026: reword it the same way).
test('the opened line: with the host’s first name', () => {
  expect(openedLine('Vida')).toBe('Vida and anyone hosting with them can see when you last opened this invite.');
});

test('the opened line: with no host name', () => {
  const fallback = 'Your hosts can see when you last opened this invite.';
  expect(openedLine('')).toBe(fallback);
  expect(openedLine(null)).toBe(fallback);
  expect(openedLine('   ')).toBe(fallback);
});
