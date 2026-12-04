// ─── THE "OPENED" LINE NAMES WHO SEES IT (owner, 12/3/2026) ─────────────────
// The guest page's footer said "Your host can see when you last opened this
// invite." The host route that reads invite opens (host_invite_opens) uses the
// same access check as guest questions, rsvp._assert_event_studio_read, so
// accepted co-hosts and the event's studio see opens too. The owner asked for
// the same wording as the "Ask your host" line (wording A).
import { rsvpOpenedLine } from '../rsvpContactLine';

test('with the host’s first name', () => {
  expect(rsvpOpenedLine('Vida')).toBe('Vida and anyone hosting with them can see when you last opened this invite.');
});

test('with no host name', () => {
  const fallback = 'Your hosts can see when you last opened this invite.';
  expect(rsvpOpenedLine('')).toBe(fallback);
  expect(rsvpOpenedLine(null)).toBe(fallback);
  expect(rsvpOpenedLine('   ')).toBe(fallback);
});

test('never says "read" or "seen" (owner ruling A, 11/16/2026)', () => {
  for (const line of [rsvpOpenedLine('Vida'), rsvpOpenedLine('')]) {
    expect(line).not.toMatch(/\bread\b|\bseen\b/i);
  }
});
