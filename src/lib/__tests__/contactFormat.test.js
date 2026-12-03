// lib/contactFormat. Rewritten 12/3/2026 for the owner's "Format verification
// everywhere." (12/2/2026): a leading 1 or +1 now reads like any US number,
// "(240) 555-0123", not "1 (240) …"; an area code that can't exist (starting
// 0 or 1, as "123" did here before) is flagged; a half-typed number is kept as
// typed, not shaped as it is typed (the field formats when she leaves it).
// Sample numbers only: 555-01XX, @example.com.
import { formatPhoneUS, normalizePhone, isValidPhone, isIncompletePhone, isValidEmail, isMalformedEmail } from '../contactFormat';

describe('formatPhoneUS', () => {
  test('the headline case: 2405550123 → (240) 555-0123', () => {
    expect(formatPhoneUS('2405550123')).toBe('(240) 555-0123');
  });
  test('normalizes any input shape to the one format', () => {
    for (const v of ['240.555.0123', '(240) 555-0123', '240-555-0123', '240 555 0123', '+1 (240) 555-0123', '1 240 555 0123', '12405550123']) {
      expect(formatPhoneUS(v)).toBe('(240) 555-0123');
    }
  });
  test('a half-typed number is shown as typed', () => {
    expect(formatPhoneUS('24')).toBe('24');
    expect(formatPhoneUS('2405')).toBe('2405');
  });
  test('empty stays empty; extra digits are kept, not dropped', () => {
    expect(formatPhoneUS('')).toBe('');
    expect(formatPhoneUS(null)).toBe('');
    expect(normalizePhone(formatPhoneUS('24055501234567'))).toBe('24055501234567'); // no silent truncation
  });
});

describe('phone validity', () => {
  test('10 digits or 11 with leading 1 are complete; blank is allowed', () => {
    expect(isValidPhone('2405550123')).toBe(true);
    expect(isValidPhone('(240) 555-0123')).toBe(true);
    expect(isValidPhone('12405550123')).toBe(true);
    expect(isValidPhone('')).toBe(true);
    expect(isValidPhone('24055')).toBe(false);
    expect(isValidPhone('1234567890')).toBe(false); // area code 123 can't exist
  });
  test('isIncompletePhone flags a partial number but not an empty one', () => {
    expect(isIncompletePhone('24055')).toBe(true);
    expect(isIncompletePhone('')).toBe(false);
    expect(isIncompletePhone('2405550123')).toBe(false);
  });
});

describe('email validity', () => {
  test('blank is allowed; a real address passes; junk fails', () => {
    expect(isValidEmail('')).toBe(true);
    expect(isValidEmail('a@b.co')).toBe(true);
    expect(isValidEmail('rosa.diaz@example.com')).toBe(true);
    expect(isValidEmail('not-an-email')).toBe(false);
    expect(isValidEmail('a@b')).toBe(false);
    expect(isValidEmail('a b@c.com')).toBe(false);
  });
  test('isMalformedEmail flags only non-empty bad input', () => {
    expect(isMalformedEmail('')).toBe(false);
    expect(isMalformedEmail('nope')).toBe(true);
    expect(isMalformedEmail('a@b.co')).toBe(false);
  });
  test('normalizePhone strips everything but digits', () => {
    expect(normalizePhone('+1 (240) 555-0123 ext')).toBe('12405550123');
  });
});
