// ─── THE CONTACT LINE NAMES WHO SEES IT (owner, 12/3/2026, wording A) ───────
// The reply page's "How to reach you — optional" said "Only your host sees
// it", which is wrong when there are co-hosts. The owner chose:
//   "Optional. {Host} will use this to send you updates and day-of details.
//    Only {Host} and anyone hosting with them can see it."
// with the host's first name, and with no host name:
//   "Optional. Your host will use this to send you updates and day-of details.
//    Only your hosts can see it."
import { rsvpContactLine } from '../rsvpContactLine';

test('with the host’s first name', () => {
  expect(rsvpContactLine('Vida')).toBe('Optional. Vida will use this to send you updates and day-of details. Only Vida and anyone hosting with them can see it.');
});

test('with no host name', () => {
  const fallback = 'Optional. Your host will use this to send you updates and day-of details. Only your hosts can see it.';
  expect(rsvpContactLine('')).toBe(fallback);
  expect(rsvpContactLine(null)).toBe(fallback);
  expect(rsvpContactLine('   ')).toBe(fallback);
});
