// ─── THE INVITE TO THE WHOLE LIST (owner, 11/19/2026) ─────────────────────────
//
// "Build the invite email batch and text queue." This overturns the earlier
// "never bulk" line for ONE thing, the invite, and keeps what that line was
// protecting:
//   * one email PER GUEST (no shared To:, nobody sees another guest's address),
//     each through the app's existing guarded send: the address must be saved
//     on the event, sends are capped per event per day in the database, and the
//     real delivery answer is recorded;
//   * texts are never sent by the app. A web page cannot, and a texting service
//     means carrier registration and consent rules this product does not take
//     on yet. The queue opens one prefilled text per guest; the host taps send;
//     the hand-off is recorded as the host's word, not as a delivery;
//   * nobody is invited twice: a guest with a good email gets the email, a guest
//     with only a phone goes in the queue, and a guest already invited is
//     skipped by the next batch.
//
// PURE except for the `send` function handed to sendInviteEmails.
import { isMalformedEmail } from './contactFormat';
import { isTold, guestToldMap } from './guestTold';

const digitsOf = (p) => String(p || '').replace(/[^+\d]/g, '');
/** A number a text can go to. */
export const canBeTexted = (phone) => digitsOf(phone).replace(/\D/g, '').length >= 7;

/**
 * THE ONE RULE for "was this guest invited?" (owner, 11/24/2026): the batch
 * wrote `invitedAt`, or the host marked them told ("I sent it myself",
 * lib/guestTold recordTold). The invite batch and the nudge (replyNudge.wasInvited)
 * both read this, so "Invite your guest list (N)" never re-invites a told guest.
 */
export function guestWasInvited(guest, toldMap) {
  if (!guest) return false;
  if (guest.invitedAt) return true;
  return guest.id != null && isTold(toldMap, guest.id);
}

/**
 * Who the invite can go to, and how. Declined guests are in no list. `toldMap`
 * is the event's `guestTold` (guestTold.guestToldMap); a told guest counts as
 * already invited.
 */
export function inviteRecipients(guests, toldMap) {
  // noContact: no email and no phone at all (owner report 12/2/2026: such a
  // guest fell out of every list, so the sheet could not name them).
  const out = { email: [], text: [], unreachable: [], noContact: [], alreadyInvited: 0 };
  for (const g of Array.isArray(guests) ? guests : []) {
    if (!g || g.rsvp === 'No') continue;
    if (guestWasInvited(g, toldMap)) { out.alreadyInvited += 1; continue; }
    const email = String(g.email || '').trim();
    const phone = digitsOf(g.phone);
    const who = { id: g.id, name: String(g.name || '').trim() };
    if (email && !isMalformedEmail(email)) out.email.push({ ...who, email });
    else if (canBeTexted(phone)) out.text.push({ ...who, phone });
    else if (email || phone) out.unreachable.push(who);
    else out.noContact.push(who);
  }
  return out;
}

/** GI4: how the invite goes out, said once: "To 9 guests · 6 by email, 2 by text, 1 to reach" (empty when nobody is left to invite).
 *  One home: the Next step card (hostv2 NeuInviteStep) and the Your invite page (guestsKit InvitePage) both read it here. */
export function routeLine(ev) {
  const r = inviteRecipients(ev && ev.guests, guestToldMap(ev));
  const reach = r.unreachable.length + r.noContact.length;
  const n = r.email.length + r.text.length + reach;
  if (!n) return '';
  const bits = [r.email.length && r.email.length + ' by email', r.text.length && r.text.length + ' by text', reach && reach + ' to reach'].filter(Boolean);
  return 'To ' + n + (n === 1 ? ' guest' : ' guests') + ' · ' + bits.join(', ');
}

/**
 * Send one email per guest, one after another, and keep every answer.
 * `send(guest)` resolves { ok } or { ok:false, error } or { ok:false, capped:true }.
 * A capped answer stops the run: that guest and the rest are left untried.
 */
export async function sendInviteEmails(list, send, onProgress) {
  const out = { sent: [], failed: [], notTried: [], capped: false };
  const items = Array.isArray(list) ? list : [];
  for (let i = 0; i < items.length; i++) {
    const g = items[i];
    let r;
    try { r = await send(g); } catch (e) { r = { ok: false, error: (e && e.message) || 'request failed' }; }
    if (r && r.capped) { out.capped = true; out.notTried = items.slice(i); break; }
    // The send gate said no: nothing can go until it says yes, so the run stops
    // and every guest left carries the gate's one sentence.
    if (r && r.gated) {
      for (const left of items.slice(i)) out.failed.push({ ...left, error: r.error, gated: r.gated });
      if (onProgress) onProgress(items.length, items.length);
      break;
    }
    if (r && r.ok) out.sent.push(g);
    else out.failed.push({ ...g, error: (r && r.error) || 'not sent' });
    if (onProgress) onProgress(i + 1, items.length);
  }
  return out;
}

/**
 * A second try ("Try again for N", audit F-11) sent to the guests that failed
 * and could pass: what it sent joins the first run's, the guests it tried
 * leave the failed list (back in only if they failed again), and the ones it
 * didn't try (a refusal a retry can't fix) stay.
 */
export function mergeRun(prev, again) {
  const p = prev || { sent: [], failed: [], notTried: [], capped: false };
  const a = again || { sent: [], failed: [], notTried: [], capped: false };
  const tried = new Set([...a.sent, ...a.failed, ...a.notTried].map((g) => g && g.id));
  return {
    sent: [...p.sent, ...a.sent],
    failed: [...p.failed.filter((g) => !tried.has(g && g.id)), ...a.failed],
    notTried: a.notTried,
    capped: a.capped,
  };
}

// A TEXT IS HER MARK, IN WORDS (coordinator ruling, 12/4/2026): a text invite
// or nudge is recorded when she marks it sent, so a row says "texted by you",
// never that the phone opened. The one phrase, read by invitedRowLine here and
// nudgeRowLine (lib/replyNudge).
export const TEXTED_BY_YOU = 'texted by you';

/** A guest row's invite line: "Invited by email", "Invited · texted by you", "Invited by email · texted by you"; null when not invited. */
export function invitedRowLine(guest) {
  const ways = String((guest && guest.invitedVia) || '').split('+').filter(Boolean);
  if (!ways.length) return null;
  const email = ways.some((w) => w !== 'text');
  return (email ? 'Invited by email' : 'Invited') + (ways.includes('text') ? ' · ' + TEXTED_BY_YOU : '');
}

/** Write the invite onto each guest it reached. Same array back when none did. */
export function markInvited(guests, reached, via, at) {
  const ids = new Set((reached || []).map((x) => x && x.id));
  if (!ids.size) return guests;
  return (guests || []).map((g) => {
    if (!g || !ids.has(g.id)) return g;
    // A guest emailed and then texted (or the other way) keeps both, in order,
    // and the first invite stays the first.
    const ways = String(g.invitedVia || '').split('+').filter(Boolean);
    if (!ways.includes(via)) ways.push(via);
    return { ...g, invitedAt: g.invitedAt || at, invitedVia: ways.join('+') };
  });
}

/**
 * One row per guest who has not declined, with every way they can be reached
 * (owner, 11/19/2026: the host sends email AND text to individual guests).
 * `email` is '' unless the address looks right; `phone` is digits or ''.
 */
export function inviteContacts(guests) {
  return (Array.isArray(guests) ? guests : [])
    .filter((g) => g && g.rsvp !== 'No')
    .map((g) => {
      const email = String(g.email || '').trim();
      const phone = digitsOf(g.phone);
      return {
        id: g.id, name: String(g.name || '').trim(),
        email: email && !isMalformedEmail(email) ? email : '',
        // A mistyped address is kept as mistyped, not as missing (audit F-07):
        // "Check the address", never "No email or phone yet".
        emailBad: !!email && isMalformedEmail(email),
        phone: phone.replace(/\D/g, '').length >= 7 ? phone : '',
        invitedVia: g.invitedVia || '',
      };
    });
}

/**
 * EACH GUEST GETS ONE REASON (Guests path audit 12/3/2026, F-07 / F-08): why a
 * one-guest row (inviteContacts) has no way to send from here, or null when it
 * has one. Both send sheets say the same thing about the same guest.
 */
export function reachReason(row, { canEmail } = {}) {
  if (!row) return null;
  if (row.phone || (row.email && canEmail)) return null;
  if (row.email) return 'Sign in to email them from here.';
  if (row.emailBad) return 'Check the address — fix it in Guests.';
  return 'No email or phone yet — add how to reach them in Guests.';
}

/**
 * What a text calls a guest: the first name, or a family title with it
 * ("Aunt Rosa", never "Hi Aunt,"). Owner, 11/24/2026.
 */
export function greetingName(name) {
  const w = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!w.length) return '';
  return /^(aunt|auntie|uncle|grandma|grandpa|granny|nana|papa|cousin|dr\.?|mr\.?|mrs\.?|ms\.?)$/i.test(w[0]) && w[1] ? w[0] + ' ' + w[1] : w[0];
}

/** The invite code in a checked reply link (?rsvp=<code>), or ''. */
export function rsvpCodeOf(url) {
  const m = /[?&]rsvp=([A-Za-z0-9_-]+)/.exec(String(url || ''));
  return m ? m[1] : '';
}

const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * The words with THIS event's shared reply link made hers: every ?rsvp=<code>
 * without a guest token gains &g=<token>. The twin of the server's
 * guest_links.her_link_in, which does the same for her emails. Another
 * event's link, a longer code, a link already carrying a token, or no token:
 * left as it is.
 */
export function herLinkIn(text, code, token) {
  const c = String(code || ''), t = String(token || ''), s = String(text || '');
  if (!c || !t) return s;
  const pat = new RegExp('\\?rsvp=' + reEsc(c) + '(?![A-Za-z0-9_\\-%])(?!&(?:amp;)?g=)', 'g');
  return s.replace(pat, () => `?rsvp=${c}&g=${t}`);
}

/**
 * The text for one guest, greeted by first name. `own` ({ code, links }, from
 * the send sheet's useGuestLinks) makes the reply link hers (owner GO,
 * 12/5/2026): a reply from her text lands on her row, as one from her email
 * does. Without her token it is the shared link, as before.
 */
export function smsHref(guest, body, own) {
  const hi = greetingName(guest && guest.name);
  const token = own && own.links && guest && guest.id != null ? own.links[String(guest.id)] : '';
  const words = herLinkIn(String(body || ''), own && own.code, token);
  // With no name to greet, the words open the text themselves (never a bare link).
  const text = hi ? `Hi ${hi}, ${words}` : /^https?:/.test(words) ? words : words.charAt(0).toUpperCase() + words.slice(1);
  return 'sms:' + digitsOf(guest && guest.phone) + '?&body=' + encodeURIComponent(text);
}

/** The draft as an email: the subject on the envelope, not repeated as line one. */
export function inviteSubjectAndBody(draft, subject) {
  const text = String(draft || '').trim();
  const s = String(subject || '').trim();
  const [first, ...rest] = text.split(/\n\s*\n/);
  if (s && first && first.trim() === s && rest.length) return { subject: s, body: rest.join('\n\n').trim() };
  return { subject: s, body: text };
}

/**
 * What didn't go out, and why, in one line (real-delivery check, 11/28/2026: a
 * dropped connection read "try their phone instead, or fix the address"). Each
 * failure carries its own reason from lib/inviteSend; a reason shared by all of
 * them is said once.
 */
export function sendFailedLine(failed) {
  const list = Array.isArray(failed) ? failed.filter(Boolean) : [];
  if (!list.length) return '';
  // The send gate's refusal is one whole sentence for the run, said once.
  if (list.every((f) => f.gated) && new Set(list.map((f) => f.error)).size === 1) return String(list[0].error);
  const who = (f) => f.name || f.email || 'A guest';
  const why = (f) => String(f.error || 'not sent');
  const and = (xs) => (xs.length <= 2 ? xs.join(' and ') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1]);
  if (list.length === 1) return who(list[0]) + ' didn’t get it: ' + why(list[0]) + '.';
  const reasons = [...new Set(list.map(why))];
  if (reasons.length === 1) return list.length + ' didn’t get it — ' + and(list.map(who)) + ': ' + reasons[0] + '.';
  return list.length + ' didn’t get it — ' + list.map((f) => who(f) + ': ' + why(f)).join('; ') + '.';
}
