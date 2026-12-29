// A guest who pressed stop can tick the box again; the stop is kept, so the page must not say "Saved." (audit 12/19 re-review, R2-4).
import { emailSavedLine } from '../api/guestMessages';

test('an opt-in says only what is true with or without a stop; turning it off is saved', () => {
  expect(emailSavedLine(true)).toBe('Saved. Answers always show here, even if no email arrives.');
  expect(emailSavedLine(false)).toBe('Saved.');
});
