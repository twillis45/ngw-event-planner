// ─── THE CONTACT LINE NAMES WHO SEES IT (owner, 12/3/2026, wording A) ───────
// The reply page's "How to reach you — optional" said "Only your host sees
// it", which is wrong when there are co-hosts. The owner chose:
//   "Optional. {Host} will use this to send you updates and day-of details.
//    Only {Host} and anyone hosting with them can see it."
// with the host's first name, and with no host name:
//   "Optional. Your host will use this to send you updates and day-of details.
//    Only your hosts can see it."
import { rsvpContactLine, rsvpReplyNote } from '../rsvpContactLine';

test('with the host’s first name', () => {
  expect(rsvpContactLine('Vida')).toBe('Optional. Vida will use this to send you updates and day-of details. Only Vida and anyone hosting with them can see it.');
});

test('with no host name', () => {
  const fallback = 'Optional. Your host will use this to send you updates and day-of details. Only your hosts can see it.';
  expect(rsvpContactLine('')).toBe(fallback);
  expect(rsvpContactLine(null)).toBe(fallback);
  expect(rsvpContactLine('   ')).toBe(fallback);
});

// The note under "Send my reply" said the same wrong thing ("Only your host
// sees it"); the coordinator, 12/3/2026, following the owner's choice A: only
// that clause changes.
test('the reply note: with the host’s first name', () => {
  expect(rsvpReplyNote('Vida')).toBe('Your reply goes straight to your host’s plan — nothing to install, no account. Only Vida and anyone hosting with them see it; the guest list stays private.');
});

test('the reply note: with no host name', () => {
  const fallback = 'Your reply goes straight to your host’s plan — nothing to install, no account. Only your hosts see it; the guest list stays private.';
  expect(rsvpReplyNote('')).toBe(fallback);
  expect(rsvpReplyNote(undefined)).toBe(fallback);
});
