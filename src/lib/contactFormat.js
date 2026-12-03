// ─── contactFormat — one place for phone + email formatting/validation ────────
//
// The app collected phones and emails in a dozen inputs with no consistent
// format or validation: a host could type "1234567890", "123.456.7890", or
// "(123) 456-7890" and each stored differently, so the same number read three
// ways across the vendor card, the day-of contact line, and the brief.
//
// This module is the single source for every phone and email a host or guest
// types (owner, 11/26/2026; again 12/2/2026: "Format verification
// everywhere."). PURE.
//
// PHONES
//   - A US number is accepted however it is typed (spaces, dashes, dots,
//     parens, a leading 1 or +1), checked (10 digits; an area code can't
//     start with 0 or 1), and saved and shown as
//     "(240) 555-0123". That shape is what every phone field already saved
//     (the backend keeps a phone as the text it is given, clipped, and sends
//     nothing by SMS), so a saved number needs no migration. tel:/sms: links
//     dial the E.164 form, "+12405550123".
//   - A number that starts with + and a country code other than 1 is kept as
//     typed (spaces tidied), never reshaped into a US pattern: 8 to 15 digits,
//     the E.164 range. Guests and vendors abroad are real; mangling their
//     number is worse than not formatting it.
//   - Anything invalid is kept exactly as typed, with one plain line saying
//     what's wrong. Nothing is ever dropped or blocked.
// EMAILS
//   - Saved trimmed, with the part after the @ lowercased (domains are not
//     case-sensitive; the name part can be, so it is left alone). Checked with
//     a sane pattern that catches the obvious typos, not an RFC parser.

const str = (v) => String(v == null ? '' : v);

// Digits only — the compared form.
export function normalizePhone(v) {
  return str(v).replace(/\D/g, '');
}

const TYPED_PHONE = /^[\d\s().+\-]*$/;

/**
 * What a typed phone is: { kind: 'empty' | 'us' | 'intl' | 'bad', digits, e164, problem }.
 */
export function parsePhone(v) {
  const s = str(v).trim();
  if (!s) return { kind: 'empty', digits: '', e164: null, problem: null };
  if (!TYPED_PHONE.test(s)) return { kind: 'bad', digits: normalizePhone(s), e164: null, problem: 'Use numbers only.' };
  const digits = normalizePhone(s);
  const plus = s.startsWith('+');
  if (plus && digits[0] !== '1') {
    if (digits.length < 8) return { kind: 'bad', digits, e164: null, problem: 'That number looks short for a number outside the US.' };
    if (digits.length > 15) return { kind: 'bad', digits, e164: null, problem: 'That number has too many digits.' };
    return { kind: 'intl', digits, e164: '+' + digits, problem: null };
  }
  const ten = digits.length === 11 && digits[0] === '1' ? digits.slice(1) : digits;
  if (ten.length < 10) return { kind: 'bad', digits, e164: null, problem: 'That number looks short; it needs 10 digits.' };
  if (ten.length > 10) return { kind: 'bad', digits, e164: null, problem: 'That number has too many digits. For a number outside the US, start with + and the country code.' };
  if (!/^[2-9]/.test(ten)) return { kind: 'bad', digits, e164: null, problem: 'A US area code can’t start with 0 or 1.' };
  return { kind: 'us', digits: ten, e164: '+1' + ten, problem: null };
}

const tidy = (s) => str(s).trim().replace(/\s+/g, ' ');

/**
 * How a phone reads anywhere it is shown: "(240) 555-0123" for a US number,
 * a number outside the US as typed (spaces tidied), and anything else exactly
 * as it was typed. Empty → "".
 */
export function formatPhoneUS(v) {
  const p = parsePhone(v);
  if (p.kind === 'us') return `(${p.digits.slice(0, 3)}) ${p.digits.slice(3, 6)}-${p.digits.slice(6)}`;
  if (p.kind === 'intl') return tidy(v);
  return p.kind === 'empty' ? '' : str(v).trim();
}

/** What a phone field saves: the shown form when valid, else what was typed. */
export function phoneForStore(v) {
  return formatPhoneUS(v);
}

/** A tel: or sms: link for a valid number, else null. */
export function phoneHref(v, scheme = 'tel') {
  const p = parsePhone(v);
  return p.e164 ? `${scheme === 'sms' ? 'sms' : 'tel'}:${p.e164}` : null;
}

// Blank is valid (optional field) — callers decide whether a field is required.
export function isValidPhone(v) {
  const k = parsePhone(v).kind;
  return k === 'empty' || k === 'us' || k === 'intl';
}

// Some digits, but not a usable number — for a hint that never nags an empty field.
export function isIncompletePhone(v) {
  return parsePhone(v).kind === 'bad';
}

/** ONE PLAIN LINE about what's wrong with a phone, or null. */
export function phoneProblem(v) {
  return parsePhone(v).problem;
}

// ── Emails ───────────────────────────────────────────────────────────────────
const EMAIL_RE = /^[^@\s]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i;

/** ONE PLAIN LINE about what's wrong with an email, or null. */
export function emailProblem(v) {
  const s = str(v).trim();
  if (!s) return null;
  if (/\s/.test(s)) return 'Emails can’t have spaces.';
  const at = (s.match(/@/g) || []).length;
  if (at === 0) return 'That email is missing the @.';
  if (at > 1) return 'That email has more than one @.';
  const [name, domain] = s.split('@');
  if (!name) return 'That email needs a name before the @.';
  if (/^[a-z0-9-]+(\.[a-z0-9-]{0,1})?$/i.test(domain)) return 'That email needs an ending, like .com.';
  if (!EMAIL_RE.test(s)) return 'That doesn’t look like a full email, like name@example.com.';
  return null;
}

// Blank is valid (optional); a non-empty value must look like an email.
export function isValidEmail(v) {
  return emailProblem(v) == null;
}

// Non-empty AND malformed.
export function isMalformedEmail(v) {
  return emailProblem(v) != null;
}

/** Saved form of an email: trimmed, the part after the @ in lowercase. */
export function cleanEmail(v) {
  const s = str(v).trim();
  const i = s.lastIndexOf('@');
  return i > 0 && s.indexOf('@') === i ? s.slice(0, i + 1) + s.slice(i + 1).toLowerCase() : s;
}

// ── A phone OR an email (the invite's "How guests reach you") ────────────────
const CONTACT_PROBLEM = 'Add a phone number or an email address, or leave it empty.';
const contactKind = (s) => (s.includes('@') ? 'email' : TYPED_PHONE.test(s) ? 'phone' : 'other');

/** What a phone-or-email field saves: whichever it is, in its saved form. */
export function contactForStore(v) {
  const s = str(v).trim();
  const k = contactKind(s);
  return k === 'email' ? cleanEmail(s) : k === 'phone' ? phoneForStore(s) : s;
}

/** ONE PLAIN LINE about what's wrong with a phone-or-email, or null. */
export function contactProblem(v) {
  const s = str(v).trim();
  if (!s) return null;
  const k = contactKind(s);
  return k === 'email' ? emailProblem(s) : k === 'phone' ? phoneProblem(s) : CONTACT_PROBLEM;
}

export default { contactForStore, contactProblem, normalizePhone, parsePhone, formatPhoneUS, phoneForStore, phoneHref, isValidPhone, isIncompletePhone, phoneProblem, isValidEmail, isMalformedEmail, cleanEmail, emailProblem };
