// ─── "Send the details" — the text a host sends a vendor from their own phone ─
//
// Owner + host board ruling, 11/15/2026: hosts keep texting from their own
// phones; the app makes that one tap and records the host's word. No Twilio.
// This module only WRITES THE WORDS. It sends nothing, and the shell never
// claims a text went out: an sms: tap proves only that the composer opened.
//
// Who/what/why, in the host's voice:
//   "Hi Marco, it's Vida Reyes. I'm hosting Vida's Game Night on Saturday,
//    November 28 at 6:30 PM at Fort Ward Park, 40 guests (3 vegetarian,
//    1 nut allergy). You're doing the catering. Here's everything in one
//    place — please tap to confirm, or tell me if anything's off: <link>"
//
// EVERY CLAUSE IS OPTIONAL. A clause whose data is missing is left out whole —
// never "undefined", never "TBD", never a number the app made up:
//   - headcount: only a count the HOST gave (briefGuestCount — the same outward
//     gate as the brief), to EVERY vendor (owner ruling 11/15/2026: a DJ and a
//     photographer plan around the size of the room too).
//   - diet counts: only the fixed-vocabulary aggregate the brief already ships
//     (briefDietCounts), and only to a vendor who feeds guests.
//   - the hour: only one the host set (startTimeIsConfirmed); our derived
//     default never leaves, exactly as the brief strips it. The host's own
//     part-of-day ("in the evening") stands in when there is no hour.
//   - the host's name: the event's host name (what the brief signs with), else
//     the profile name.
// PURE: no I/O, no clock, no storage.
import { rainVendorLine } from './rainDate';
import { venueFor } from './venueFor';
import { fmtLongDate } from './doItForMe';
import { startTimeIsConfirmed, parseClock } from './startTime';
import { briefGuestCount, briefDietCounts, briefFeedsGuests, dietParts } from './vendorBrief';
import { hostNameFor } from './hostNameFor';
import { getsHeadCount, savedTimeOf, timeLabelOf } from './vendorKinds';

const HOMEISH = /^(backyard|back\s?yard|home|house|my place|host'?s home|our (place|home|backyard))$/i;
const clean = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();

// "18:30" or "6:30 PM" → "6:30 PM"; anything unreadable → ''.
function clock12(raw) {
  const min = parseClock(clean(raw));
  if (min == null || min < 0 || min >= 24 * 60) return '';
  const h24 = Math.floor(min / 60), mm = String(min % 60).padStart(2, '0');
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${mm} ${h24 >= 12 ? 'PM' : 'AM'}`;
}

function whenClause(e) {
  const date = fmtLongDate(e.date);
  if (!date) return '';
  const t = startTimeIsConfirmed(e) ? clock12(e.startTime) : '';
  if (t) return `on ${date} at ${t}`;
  const tod = clean(e.timeOfDay).toLowerCase();
  if (['morning', 'afternoon', 'evening', 'night'].includes(tod)) return `on ${date} in the ${tod}`;
  return `on ${date}`;
}

function whereClause(e) {
  const vf = venueFor(e);
  const name = clean(vf.name);
  // A street typed as the venue is the address: say it whole, with its town,
  // state and ZIP (formatVenueAddress; owner report 11/21/2026).
  if (name && !HOMEISH.test(name) && name !== clean(vf.address)) return `at ${name}`;
  const addr = clean(vf.fullAddress);
  if (addr) return `at ${addr}`;
  if (vf.isHome || (name && HOMEISH.test(name))) return 'at my place';
  return '';
}

// "3 vegetarian, 1 nut allergy" — the brief's own words, comma-joined for prose.
export function dietPhrase(dietCounts) {
  return dietParts(dietCounts, 'me').join(', ');   // the text is from the host
}

// "Catering" → "catering"; "DJ" stays "DJ"; "Pitmaster / BBQ caterer" →
// "pitmaster / BBQ caterer": each word keeps its capitals when it is an
// acronym (all capitals), so "BBQ" never reads "bbq" (owner, 12/11/2026).
function categoryWord(cat) {
  const c = clean(cat);
  if (!c) return '';
  if (c === c.toUpperCase()) return c;
  return c.split(/(\s+|\/)/).map((w) => (w.length > 1 && w === w.toUpperCase() && /[A-Z]/.test(w) ? w : w.toLowerCase())).join('');
}

// A category that names a PERSON ("caterer", "photographer", "pitmaster") is
// who they are, not a thing they do: "You’re booked as our pitmaster / BBQ
// caterer.", not "You’re doing the pitmaster / bbq caterer." (owner, 12/11/2026).
const PERSON_WORD = /(?:er|or|ist|master)$/i;
function roleSentence(word) {
  if (!word) return '';
  const last = word.split(/[\s/]+/).filter(Boolean).pop() || '';
  return PERSON_WORD.test(last) ? `You’re booked as our ${word}.` : `You’re doing the ${word}.`;
}

/** The closing sentence that carries their link — the one part a polish never touches. */
export function detailsLinkSentence(url) {
  return `Here’s everything in one place — please tap to confirm, or tell me if anything’s off: ${clean(url)}`;
}

// Who the text greets: the vendor's contact person's first name, else the business.
// A contact entered as a role ("Post Quartermaster", "Events Manager") is not a
// person: its first word is not a first name (owner's demo, 11/16/2026: "Send
// Post the details"). Greet the role whole.
const ROLE_WORD = /\b(?:quartermaster|manager|coordinator|director|office|desk|team|staff|sales|events?|booking|bookings|reservations?|front|catering|admin|reception|commander|secretary|steward|host)\b/i;
export function vendorGreetingName(vendor) {
  const v = vendor || {};
  const contact = clean(v.contactName);
  if (contact && ROLE_WORD.test(contact)) return contact;
  const first = contact.split(' ')[0];
  return first || clean(v.name);
}

/**
 * The pre-written "send the details" message.
 * @returns {{ subject: string, body: string }}
 */
export function buildVendorDetailsMessage({ vendor, event, profile, link } = {}) {
  const v = vendor || {}, e = event || {};
  const sentences = [];

  const greet = vendorGreetingName(v);
  const host = hostNameFor(e, profile);   // the one reader (lib/hostNameFor)
  if (greet && host) sentences.push(`Hi ${greet}, it’s ${host}.`);
  else if (greet) sentences.push(`Hi ${greet}!`);
  else if (host) sentences.push(`Hi, it’s ${host}.`);
  else sentences.push('Hi!');

  const eventName = clean(e.name);
  const what = eventName || (clean(e.type) ? `a ${clean(e.type).toLowerCase()}` : '');
  const when = whenClause(e);
  const where = whereClause(e);
  let hosting = '';
  if (what || when || where) hosting = ['I’m hosting', what, when, where].filter(Boolean).join(' ');
  if (!what && hosting) hosting = ['I’m hosting', 'an event', when, where].filter(Boolean).join(' ');

  const cat = v.category;
  // Every vendor gets the host's guest count (owner ruling 11/15/2026); diet
  // counts stay with vendors who feed guests.
  const count = getsHeadCount(v) ? briefGuestCount(e) : null;
  let guests = '';
  if (count && count > 0) {
    const diet = briefFeedsGuests(cat) ? dietPhrase(briefDietCounts(e)) : '';
    guests = `${count} ${count === 1 ? 'guest' : 'guests'}${diet ? ` (${diet})` : ''}`;
  }
  if (hosting) sentences.push(`${hosting}${guests ? ', ' + guests : ''}.`);
  else if (guests) sentences.push(`It’s ${guests}.`);
  const rain = rainVendorLine(e);
  if (rain) sentences.push(rain);

  // Their time in the kind's own word, and when it ends (5.10). Only what she saved.
  const theirs = clock12(savedTimeOf(v));
  if (theirs) sentences.push(timeLabelOf(v) === 'Arrives' ? `You arrive at ${theirs}.` : `${timeLabelOf(v)}: ${theirs}.`);
  const ends = clock12(e.endTime);
  if (ends) sentences.push(`It ends at ${ends}.`);

  const word = categoryWord(cat);
  if (word) sentences.push(roleSentence(word));

  const url = clean(link);
  if (url) sentences.push(detailsLinkSentence(url));

  const subject = eventName
    ? `${eventName} — the details${word ? ' for the ' + word : ''}`
    : `The details${word ? ' for the ' + word : ''}`;
  return { subject, body: sentences.join(' ') };
}

// ── The channels: the host's own phone apps, never ours ───────────────────────
// The digits a text goes to — the same rail the guest list uses.
export function textDigits(phone) {
  return String(phone || '').replace(/[^+\d]/g, '');
}

export function detailsSmsHref(phone, body) {
  const digits = textDigits(phone);
  if (!digits) return null;
  return 'sms:' + digits + '?&body=' + encodeURIComponent(String(body || ''));
}

// A drafted message's "Text it": straight to the vendor when the draft is for
// one with a number on file; otherwise the composer opens with no recipient
// and the host picks one (owner, 11/20/2026).
export function draftSmsHref(vendor, body) {
  const v = vendor || {};
  return detailsSmsHref(v.phone || v.dayOfPhone, body) || 'sms:?&body=' + encodeURIComponent(String(body || ''));
}

export function detailsMailtoHref(email, subject, body) {
  const to = clean(email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return null;
  return 'mailto:' + encodeURIComponent(to) + '?subject=' + encodeURIComponent(String(subject || '')) + '&body=' + encodeURIComponent(String(body || ''));
}
