// ─── SENDING THE INVITE — one way, for both host shells (11/25/2026) ─────────
// Owner: "Use the hostv2 sign-in for sending in hostv4." Both shells run on one
// origin, so the account session hostv2 signed in is the one commApi reads for
// either. What leaves the device is defined once, here:
//   - the reply link: the public page a guest opens, checked against that
//     same public lookup before anything goes out (api/rsvp checkRsvpCapability);
//   - the email to one guest: the invite, from the host, replies to the host,
//     with every refusal said in words;
//   - what a send records on the plan.
import { checkRsvpCapability } from './api/rsvp';
import { isSignedIn } from './apiAuth';
import { NOT_SAVED_PHRASE } from '../guestsKit/linkNotReady';
import { commApi } from './commApi';
import { publicAppUrl } from './publicAppUrl';
import { markInvited } from './inviteBatch';
import { settleClaim, STATUS_BASIS_FIELD } from './statusBasis';
import { markNudged } from './replyNudge';
import { messageEmailResult } from './appEmail';
import { isSendGated, GATE_RETRYABLE } from './sendGated';
import { trackInviteSentUndone, trackNudgeTextUndone } from './flowAnalytics';

// ─── EACH REFUSAL SAYS WHAT TO DO (Guests path audit 12/3/2026, F-11) ───────
// A 403 is one of two refusals (backend communication.py): the guest's address
// is not in the saved plan yet (its edit is still on its way), or this account
// can't send from the plan. The server's detail says which; without it nothing
// is guessed. Each is a phrase that follows "<Name> didn't get it: ".
export const SEND_WORDS = Object.freeze({
  address: 'their new email is still saving — try again in a moment',
  access: 'this account can’t send from this plan — sign in as its host or a co-host',
  unknown: 'the email didn’t go — try again',
  signin: 'sign in to send it — your plan comes with you',
  // Signed in, a 409 is not a sign-in: the plan itself isn't in the account yet (the chooser's one clause).
  notSaved: NOT_SAVED_PHRASE,
});
const refused403 = (e) => {
  const d = String((e && e.detail) || '');
  if (/address saved on this event/i.test(d)) return SEND_WORDS.address;
  if (/access to this event|no studio|identity required/i.test(d)) return SEND_WORDS.access;
  return SEND_WORDS.unknown;
};
// What a second try can fix: a save still on its way, the connection, a hiccup.
const RETRY = new Set([SEND_WORDS.address, SEND_WORDS.unknown, SEND_WORDS.notSaved, 'no connection', 'request failed',
  'the saved copy of your event is missing the day, time or place — give it a moment to save, then try again']);
/** True when sending to this failed guest again can work ("Try again"). */
export const isRetryable = (f) => !!f && (f.gated ? GATE_RETRYABLE.has(f.gated) : RETRY.has(String(f.error || '')));

/** The public reply page for this plan. */
export const replyLinkUrl = (event) => publicAppUrl() + '?rsvp=' + encodeURIComponent((event && (event.rsvpCode || event.id)) || '');

/** The checked reply link: { url, reason }. No url means nothing may go out; reason says why. */
export async function replyLinkFor(event) {
  const r = await checkRsvpCapability(event);
  if (!r || !r.ready) return { url: '', reason: (r && r.reason) || 'unavailable' };
  try { return { url: replyLinkUrl(event), reason: null }; } catch { return { url: '', reason: 'unavailable' }; }
}

/**
 * Email the invite to one guest. Resolves { ok:true }, { ok:false, capped:true }
 * (the day's cap: stop the run), or { ok:false, error } in words a host reads.
 */
export async function emailInviteTo(event, guest, { subject, body, hostName, replyTo, cardVersion } = {}) {
  try {
    const res = await commApi.createMessage(event.id, 'CLIENT', {
      // The picture uploaded for this card, by version: the server uses a stored
      // card only when it is THIS one, so a stale picture never goes out.
      ...(cardVersion ? { invite_card_version: cardVersion } : {}),
      message_type: 'standard', author_role: 'planner',
      author_name: hostName || 'Your host',
      // invite: the email IS the invitation, its facts from the saved event (backend invite_email).
      body, deliver_email: true, invite: true, recipient_email: guest.email, recipient_name: guest.name || undefined, subject,
      // Her row: the server gives her her own reply link (migration 036).
      ...(guest.id ? { guest_id: String(guest.id) } : {}),
      ...(String(replyTo || '').trim() ? { reply_to: String(replyTo).trim() } : {}),
    });
    const d = res && res.metadata && res.metadata.delivery;
    return d && d.status === 'accepted' ? { ok: true } : { ok: false, error: (d && d.error) || 'no delivery confirmation' };
  } catch (e) {
    if (isSendGated(e)) return { ok: false, gated: e.gate.kind, error: e.message };
    const m = String((e && e.message) || '');
    if (/→ 429/.test(m)) return { ok: false, capped: true };
    // 403 says which refusal it is (refused403); 409: the plan itself is not in
    // the account yet (communication.py). Each said with what to do.
    if (/→ 403/.test(m)) return { ok: false, error: refused403(e) };
    if (/→ 409/.test(m)) {
      let signedIn = false; try { signedIn = await isSignedIn(); } catch { signedIn = false; }
      return { ok: false, error: signedIn ? SEND_WORDS.notSaved : SEND_WORDS.signin };
    }
    if (/→ 410/.test(m)) return { ok: false, error: 'they asked not to get emails about this event — text them instead' };
    // The server read the SAVED event and found no day, hour or place (backend
    // invite_gaps). The app checked its own copy first, so the saved copy lags.
    if (/→ 422/.test(m)) return { ok: false, error: 'the saved copy of your event is missing the day, time or place — give it a moment to save, then try again' };
    return { ok: false, error: 'request failed' };
  }
}

// UNDO A MARK (coordinator ruling, 12/4/2026): the touched guests get back the
// fields the edit wrote, as they were (absent stays absent); every other field,
// and every other guest, keeps what changed since.
const restoreGuestFields = (guests, was, keys) => (guests || []).map((g) => {
  const w = g && was.get(g.id);
  if (!w) return g;
  const out = { ...g };
  for (const k of keys) { if (k in w) out[k] = w[k]; else delete out[k]; }
  return out;
});
const touched = (guests, reached) => {
  const ids = new Set((reached || []).map((x) => x && x.id));
  return new Map((guests || []).filter((g) => g && ids.has(g.id)).map((g) => [g.id, g]));
};

// WHAT THE FIRST SEND RESTS ON (38 S5), stored in the same patch. "delivered" only means the server took it: inferred,
// never act or evidence. A shared link or her own mark is her word. A later send records nothing.
const firstSend = (event, via, at) => settleClaim(event, 'invite', at, via === 'delivered' ? 'inferred' : 'host_claim', undefined,
  { at, valuePatch: { invitesSentAt: at, invitesSentVia: via } });
// Undo of the first send: the invite's earlier basis back (or none), every other entry as it is now.
const basisBack = (current, before) => {
  const map = { ...(current[STATUS_BASIS_FIELD] || {}) };
  const was = (before[STATUS_BASIS_FIELD] || {})['invite:event'];
  if (was) map['invite:event'] = was; else delete map['invite:event'];
  return { [STATUS_BASIS_FIELD]: map };
};

/**
 * Guests the invite reached, by email or text: on each guest, the first send's
 * date, and what went out. `undo(current)` is the patch that takes this mark
 * back (a text marked Sent, then Undo; renders frame r2-7b, 12/4/2026): each
 * guest's invitedAt and invitedVia as they were, and the first-send fields if
 * this mark set them. What changed on a guest since (a name) stays.
 */
export function invitesReachedEdit(event, reached, via, at, snapshot) {
  const ev = event || {};
  const was = touched(ev.guests, reached);
  const first = !ev.invitesSentAt;
  const patch = {
    guests: markInvited(ev.guests || [], reached, via, at),
    ...(first ? firstSend(ev, 'delivered', at) : {}),
    ...(reached && reached.length ? { invitesSentMessage: snapshot } : {}),
  };
  const undo = (current) => {
    const cur = current || {};
    const back = { guests: restoreGuestFields(cur.guests, was, ['invitedAt', 'invitedVia']) };
    if (first && cur.invitesSentAt === at) Object.assign(back, { invitesSentAt: null, invitesSentVia: null }, basisBack(cur, ev));
    if ('invitesSentMessage' in patch && JSON.stringify(cur.invitesSentMessage) === JSON.stringify(snapshot)) back.invitesSentMessage = ev.invitesSentMessage ?? null;
    // The one undo path counts it back (coordinator ruling, 12/4/2026).
    trackInviteSentUndone(via, (reached || []).length);
    return back;
  };
  return { patch, msg: null, undo };
}

/**
 * The invite fields a host-recorded send writes ("Mark it sent", Share, Text,
 * WhatsApp): the first send's date and the words that went out. Copying is not
 * a send: the clipboard proves a draft, not delivery.
 */
export function inviteSentFields(event, channel, snapshot, at) {
  if (channel === 'copy') return {};
  // "Another way" is the host's word that it went out; Share, Text, WhatsApp
  // and a post put the reply link in front of guests.
  const via = channel === 'other' ? 'marked' : 'link';
  return { ...((event && event.invitesSentAt) ? {} : firstSend(event, via, at)), invitesSentMessage: snapshot };
}

/**
 * Email the RSVP nudge to one guest (the reviewed words, its reply link checked
 * when the sheet opened). Same answers as the invite: ok, capped, or an error
 * in words.
 */
export async function emailNudgeTo(event, guest, { subject, body, hostName, replyTo } = {}) {
  try {
    const res = await commApi.createMessage(event.id, 'CLIENT', {
      message_type: 'standard', author_role: 'planner',
      author_name: hostName || 'Your host',
      body, deliver_email: true, recipient_email: guest.email, recipient_name: guest.name || undefined, subject,
      // Her row (owner bug 12/4/2026): the nudge's reply link becomes her own,
      // as the invite's is, so a reply from the nudge lands on her row too.
      ...(guest.id ? { guest_id: String(guest.id) } : {}),
      ...(String(replyTo || '').trim() ? { reply_to: String(replyTo).trim() } : {}),
    });
    const r = messageEmailResult(res, null);
    return r.ok ? { ok: true } : { ok: false, error: 'the email service didn’t take it' };
  } catch (e) {
    if (isSendGated(e)) return { ok: false, gated: e.gate.kind, error: e.message };
    const r = messageEmailResult(null, e);
    if (r.kind === 'capped') return { ok: false, capped: true };
    if (r.kind === 'stopped') return { ok: false, error: 'they asked not to get emails about this event — text them instead' };
    if (r.kind === 'refused') return { ok: false, error: refused403(e) };
    return { ok: false, error: r.kind === 'network' ? 'no connection' : 'request failed' };
  }
}

/** The nudge on each guest it reached: when, and how. Never a delivery claim. */
export function nudgedEdit(event, reached, via, at) {
  const was = touched(event && event.guests, reached);
  const undo = (current) => {
    if (via === 'text') trackNudgeTextUndone();   // the one undo path counts it back
    return { guests: restoreGuestFields((current || {}).guests, was, ['nudgedAt', 'nudgedVia']) };
  };
  return { patch: { guests: markNudged((event && event.guests) || [], reached, via, at) }, msg: null, undo };
}

/** A completed share of the reply link is the invite going out; the first share's date stays. */
export function linkSharedFields(event, at) {
  return (event && event.invitesSentAt) ? {} : firstSend(event, 'link', at);
}

/** "I sent it" / "Mark it sent": the host's word, not a delivery. The first send's date stays. */
export function markedSentFields(event, at) {
  return (event && event.invitesSentAt) ? {} : firstSend(event, 'marked', at);
}

// HOW THE INVITE WENT OUT (owner, 12/1/2026: "Your invite · Sent" with no one
// named). Every writer above records it with the first send, in
// invitesSentVia: 'delivered' (an email or text reached named guests), 'link'
// (the reply link was shared, posted or sent in a message), 'marked' (the host
// said so). lib/guestPath inviteSentLabel is the one reader.
