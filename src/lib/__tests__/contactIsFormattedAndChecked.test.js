// CONTACT IS FORMATTED AND CHECKED (owner, 11/26/2026: "Make sure we are auto
// formatting contact info. Phone and email in both versions. Also add
// verification for those values."; 12/2/2026: "Format verification
// everywhere."). One rule set in lib/contactFormat for hostv2 and hostv4: a
// phone reads "(240) 555-0123"; an email is saved trimmed; each says, in one
// plain line, what's wrong with it. Blank is fine (optional). The lines were
// reworded 12/3/2026 to say what to fix, not only that something is wrong.
import { formatPhoneUS, cleanEmail, phoneProblem, emailProblem } from '../contactFormat';

describe('a phone reads one way', () => {
  it.each([['2405550123', '(240) 555-0123'], ['240.555.0123', '(240) 555-0123'], ['1 240 555 0123', '(240) 555-0123'], ['240', '240']])('%s → %s', (raw, out) => {
    expect(formatPhoneUS(raw)).toBe(out);
  });
});

describe('a phone says what is wrong', () => {
  it('blank and complete numbers are fine', () => {
    for (const v of ['', '(240) 555-0123', '1 (240) 555-0123']) expect(phoneProblem(v)).toBeNull();
  });
  it('a short number asks for the rest', () => {
    expect(phoneProblem('(240) 555-01')).toBe('That number looks short; it needs 10 digits.');
  });
  it('a long number says so', () => {
    expect(phoneProblem('240555012345')).toBe('That number has too many digits. For a number outside the US, start with + and the country code.');
  });
});

describe('an email is saved clean and says what is wrong', () => {
  it('trims spaces around it', () => {
    expect(cleanEmail('  ana@example.com ')).toBe('ana@example.com');
  });
  it('blank and well-formed are fine', () => {
    for (const v of ['', 'ana@example.com', 'a.b+c@mail.example.org']) expect(emailProblem(v)).toBeNull();
  });
  it.each([
    ['ana', 'That email is missing the @.'],
    ['ana@', 'That doesn’t look like a full email, like name@example.com.'],
    ['ana@example', 'That email needs an ending, like .com.'],
    ['ana example@x.com', 'Emails can’t have spaces.'],
    ['@example.com', 'That email needs a name before the @.'],
  ])('%s is flagged: %s', (v, msg) => {
    expect(emailProblem(v)).toBe(msg);
  });
});
