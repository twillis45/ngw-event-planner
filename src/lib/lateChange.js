// ─── A LATE CHANGE REACHES THE GUESTS (owner, 12/28/2026: "do the recommended") ─
// The day, time or place moved after the invites went out: the guests hold the
// old one. The one reader of that fact, for every surface.
//
// `guestsToldFacts` is what guests were last told. Nothing records it at send
// time: with the invites out, the details from BEFORE a change are what guests
// have, so the first such write keeps them (withToldFacts, called from the one
// write path). That covers every writer of the date, time and place, and plans
// whose invites went out before this existed. Put the details back, or say
// everyone knows, and nothing is flagged.
// A guest's own "email me" tick is on the server and is not tied to a row of
// this list, so nobody is left out of the text list for it. PURE.
import { fmtLongSpan, timePhrase, placeLine } from './doItForMe';
import { hostNameFor } from './hostNameFor';
import { clock12 } from './clock';
import { guestWasInvited, canBeTexted } from './inviteBatch';
import { guestToldMap } from './guestTold';
import { inviteHeard } from './invitesOut';
import { rsvpHasResponded, rsvpState } from './rsvp';
import { plainText, JUST_TEXT_BACK_LINE } from './inviteMessageDraft';
import { shareFigures, shareGuestLines } from './costSharing';

const KEYS = [['day', ['date', 'endDate']], ['time', ['time']], ['place', ['place']]];

/** The day, time, place and share as a guest is told them. */
export function guestFacts(event) {
  const ev = event || {};
  const share = shareFigures(ev);
  return {
    ...(share === undefined ? null : { share }),
    date: String(ev.date || '').slice(0, 10), endDate: String(ev.endDate || '').slice(0, 10),
    time: timePhrase(ev), place: placeLine(ev),
  };
}
// A time is compared as a clock time: "3:00 PM" typed and "15:00" from the picker are one time.
const same = (v) => String(v || '').replace(/\b\d{1,2}(:\d{2})?\s*([ap]\.?m\.?)?(?![\d:])/gi, (t) => clock12(t.trim()) || t).trim();
const val = (f, k) => (k === 'time' ? same(f[k]) : f[k] || '');
// The share counts only when both sides have a pool (a switch back to "everyone covers their own" removes the line)
// and the invite prints a share now: nothing is flagged for a line that says nothing (review w3-415).
const differs = (a, b) => [
  ...KEYS.filter(([, ks]) => ks.some((k) => val(a, k) !== val(b, k))).map(([w]) => w),
  ...(a.share !== undefined && b.share && a.share !== b.share ? ['share'] : []),
];
const keyOf = (f) => [f.date, f.endDate, same(f.time), f.place, ...(f.share ? [f.share] : [])].join('|');

/** The patch about to be written, with the record a late change needs. */
export function withToldFacts(event, patch) {
  const ev = event || {};
  if (!patch) return patch;
  // "Out" is lib/invitesOut's inviteHeard: the app's send, or someone she told herself or heard back from.
  const out = inviteHeard(ev);
  // A first send, or the first record of one: guests are told what the plan says now.
  if ((patch.invitesSentAt && !ev.invitesSentAt) || (!out && inviteHeard({ ...ev, ...patch }))) return ev.guestsToldFacts ? { ...patch, guestsToldFacts: null } : patch;
  if (!out || ev.guestsToldFacts || 'guestsToldFacts' in patch) return patch;
  const before = guestFacts(ev);
  const after = guestFacts({ ...ev, ...patch });
  // A share that goes quiet is not flagged, but what guests were told is still kept for what is shown next.
  // Only when guests had a share to compare with: a record without one would keep later amounts unflagged.
  const quiet = before.share !== undefined && before.share !== after.share;
  return differs(before, after).length || quiet ? { ...patch, guestsToldFacts: before } : patch;
}

/** null, or { words: ['day', 'time', 'place'], what: 'day and time', line, short }. */
export function lateChange(event) {
  const ev = event || {};
  if (!inviteHeard(ev) || !ev.guestsToldFacts || !ev.date) return null;
  const words = differs(ev.guestsToldFacts, guestFacts(ev));
  if (!words.length) return null;
  const what = words.length > 1 ? words.slice(0, -1).join(', ') + ' and ' + words[words.length - 1] : words[0];
  return {
    words, what,
    line: `The ${what} changed since your invites went out.`,
    short: `Tell them the new ${what}`,
  };
}

/** What a saved edit adds to its own line when it leaves guests with old details; '' when it changes nothing for them. */
export function lateChangeToast(event, patch) {
  const next = { ...(event || {}), ...(patch || {}) };
  const late = lateChange(next);
  if (!late || keyOf(guestFacts(event)) === keyOf(guestFacts(next))) return '';
  return `Your guests haven’t been told the new ${late.what}. Tell them in Updates and questions.`;
}

/** Who had the invite and has not said no: { text: has a phone, noPhone: the rest }. */
export function lateChangeRecipients(event) {
  const told = guestToldMap(event);
  const guests = (Array.isArray(event && event.guests) ? event.guests : []).filter(Boolean);
  // Sent another way (a shared link, no per-guest record): the whole list had it (lib/guestPath's rule).
  const anyRecord = guests.some((g) => guestWasInvited(g, told));
  const had = guests.filter((g) => rsvpState(g) !== 'no' && (!anyRecord || guestWasInvited(g, told) || rsvpHasResponded(g)));
  return { text: had.filter((g) => canBeTexted(g.phone)), noPhone: had.filter((g) => !canBeTexted(g.phone)) };
}

/** The text, without the greeting inviteBatch.smsHref puts on it. */
export function lateChangeText(event, profile) {
  const ev = event || {};
  const time = timePhrase(ev);
  const facts = [fmtLongSpan(ev), clock12(time) || time, placeLine(ev)].filter(Boolean).join(', ');
  const host = hostNameFor(ev, profile);
  const words = (lateChange(ev) || {}).words || [];
  const newShare = words.includes('share');
  const now = newShare && words.length === 1 ? '' : ` It’s now ${facts}.`;
  return plainText([`there’s a change to ${String(ev.name || '').trim() || 'our plans'}.${now}`, ...(newShare ? shareGuestLines(ev, host) : []), `Can you still make it? ${JUST_TEXT_BACK_LINE}`, host ? `— ${host}` : ''].filter(Boolean).join('\n'));
}

export function isChangeTexted(event, guest) {
  const r = event && event.guestsToldFacts;
  return !!(r && r.texted && guest && r.texted[guest.id] && r.texted[guest.id] === keyOf(guestFacts(event)));
}

/** She says this guest's text went: { patch, msg, undo(current) }. */
export function changeTextedEdit(event, guest) {
  const key = keyOf(guestFacts(event));
  const rec = (event && event.guestsToldFacts) || {};
  const was = rec.texted && rec.texted[guest.id];
  const patch = { guestsToldFacts: { ...rec, texted: { ...(rec.texted || {}), [guest.id]: key } } };
  const undo = (current) => {
    const cur = (current && current.guestsToldFacts) || {};
    const texted = { ...(cur.texted || {}) };
    if (was) texted[guest.id] = was; else delete texted[guest.id];
    return { guestsToldFacts: { ...cur, texted } };
  };
  return { patch, msg: null, undo };
}

/** "Everyone knows": the next change compares with the details as they are then. */
export function allToldEdit() {
  return { patch: { guestsToldFacts: null }, msg: 'Marked: everyone has been told.' };
}
