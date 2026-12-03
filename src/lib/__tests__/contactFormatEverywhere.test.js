// ─── CONTACT FORMAT, EVERYWHERE (owner, 12/2/2026, on a raw 10-digit number
// under Your invite → "How guests reach you": "Format verification
// everywhere.") ────────────────────────────────────────────────────────────────
// One lib (lib/contactFormat) for every phone and email a host or guest types.
// Sample numbers only: 555-01XX, @example.com.
import {
  parsePhone, formatPhoneUS, phoneForStore, phoneHref, phoneProblem,
  cleanEmail, emailProblem, isValidEmail,
} from '../contactFormat';

describe('a US phone, however it is typed', () => {
  it.each([
    '2405550123', '240-555-0123', '240.555.0123', '(240) 555-0123', '240 555 0123',
    '1 240 555 0123', '12405550123', '+1 (240) 555-0123', '+12405550123', ' 240 555 0123 ',
  ])('%s reads (240) 555-0123', (raw) => {
    expect(formatPhoneUS(raw)).toBe('(240) 555-0123');
    expect(phoneForStore(raw)).toBe('(240) 555-0123');
    expect(phoneProblem(raw)).toBeNull();
    expect(parsePhone(raw)).toMatchObject({ kind: 'us', e164: '+12405550123' });
  });
  it('links dial the full number', () => {
    expect(phoneHref('(240) 555-0123', 'tel')).toBe('tel:+12405550123');
    expect(phoneHref('240.555.0123', 'sms')).toBe('sms:+12405550123');
    expect(phoneHref('555-01', 'tel')).toBeNull();
    expect(phoneHref('', 'sms')).toBeNull();
  });
});

describe('a phone says plainly what is wrong, and keeps what was typed', () => {
  it('blank is fine (the field is optional)', () => {
    expect(phoneProblem('')).toBeNull();
    expect(phoneForStore('')).toBe('');
  });
  it('short', () => {
    expect(phoneProblem('240 555 01')).toBe('That number looks short; it needs 10 digits.');
    expect(phoneForStore('240 555 01')).toBe('240 555 01');
    expect(formatPhoneUS('240 555 01')).toBe('240 555 01');
  });
  it('long', () => {
    expect(phoneProblem('240 555 0123 45')).toBe('That number has too many digits. For a number outside the US, start with + and the country code.');
    expect(phoneForStore('240 555 0123 45')).toBe('240 555 0123 45');
  });
  it('an area code that cannot exist', () => {
    expect(phoneProblem('040 555 0123')).toBe('A US area code can’t start with 0 or 1.');
    expect(phoneProblem('140 555 0123')).toBe('A US area code can’t start with 0 or 1.');
  });
  it('letters', () => {
    expect(phoneProblem('240 555 01ab')).toBe('Use numbers only.');
  });
});

describe('a number outside the US is kept as typed, never reshaped', () => {
  it('starts with + and a country code other than 1', () => {
    expect(parsePhone('+44 20 7946 0958')).toMatchObject({ kind: 'intl', e164: '+442079460958' });
    expect(formatPhoneUS('+44 20 7946 0958')).toBe('+44 20 7946 0958');
    expect(phoneForStore('  +44  20 7946 0958 ')).toBe('+44 20 7946 0958');
    expect(phoneProblem('+44 20 7946 0958')).toBeNull();
    expect(phoneHref('+44 20 7946 0958', 'tel')).toBe('tel:+442079460958');
  });
  it('too short to be a real number', () => {
    expect(phoneProblem('+44 20')).toBe('That number looks short for a number outside the US.');
  });
});

describe('an email', () => {
  it('is saved trimmed, with the part after the @ in lowercase', () => {
    expect(cleanEmail('  Rosa.Diaz@Example.COM ')).toBe('Rosa.Diaz@example.com');
    expect(cleanEmail('')).toBe('');
  });
  it('blank and well-formed are fine', () => {
    for (const v of ['', 'rosa@example.com', 'r.d+party@mail.example.com', 'Rosa@EXAMPLE.com']) expect(emailProblem(v)).toBeNull();
  });
  it.each([
    ['rosaexample.com', 'That email is missing the @.'],
    ['rosa@example', 'That email needs an ending, like .com.'],
    ['rosa@example.c', 'That email needs an ending, like .com.'],
    ['rosa @example.com', 'Emails can’t have spaces.'],
    ['rosa@@example.com', 'That email has more than one @.'],
    ['@example.com', 'That email needs a name before the @.'],
    ['rosa@.com', 'That doesn’t look like a full email, like name@example.com.'],
    ['rosa@example..com', 'That doesn’t look like a full email, like name@example.com.'],
    ['rosa@example.com.', 'That doesn’t look like a full email, like name@example.com.'],
  ])('%s → %s', (raw, msg) => {
    expect(emailProblem(raw)).toBe(msg);
    expect(isValidEmail(raw)).toBe(false);
  });
});

// "How guests reach you" on the invite takes a phone OR an email (the owner's
// screenshot: a 10-digit number saved and shown unformatted).
describe('a phone-or-email field', () => {
  // eslint-disable-next-line global-require
  const { contactForStore, contactProblem } = require('../contactFormat');
  it('a number reads as a phone; an address reads as an email', () => {
    expect(contactForStore('2405550123')).toBe('(240) 555-0123');
    expect(contactForStore(' +1 240.555.0123 ')).toBe('(240) 555-0123');
    expect(contactForStore(' Rosa@Example.COM ')).toBe('Rosa@example.com');
    expect(contactForStore('')).toBe('');
  });
  it('says what is wrong with whichever it is', () => {
    expect(contactProblem('')).toBeNull();
    expect(contactProblem('(240) 555-0123')).toBeNull();
    expect(contactProblem('rosa@example.com')).toBeNull();
    expect(contactProblem('240 555')).toBe('That number looks short; it needs 10 digits.');
    expect(contactProblem('rosa@example')).toBe('That email needs an ending, like .com.');
    expect(contactProblem('call me')).toBe('Add a phone number or an email address, or leave it empty.');
  });
  it('keeps what was typed when it is wrong', () => {
    expect(contactForStore('240 555')).toBe('240 555');
    expect(contactForStore('call me')).toBe('call me');
  });
});

// The bureau and lodging "Call …" lines, and the lodging note drafted for
// guests, print the number through lib/cvbIntel.
describe('a saved bureau or hotel number reads one way', () => {
  // eslint-disable-next-line global-require
  const { normalizeCvbContact } = require('../cvbIntel');
  it('formats on the way out, without rewriting what was saved', () => {
    const c = normalizeCvbContact({ name: 'Visit Elm County', phone: '2405550123' });
    expect(c.phone).toBe('(240) 555-0123');
    expect(c.telHref).toBe('tel:+12405550123');
    expect(normalizeCvbContact({ phone: '555-0123' })).toMatchObject({ phone: '555-0123', telHref: 'tel:5550123' });
  });
});
