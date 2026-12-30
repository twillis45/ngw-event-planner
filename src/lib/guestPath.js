// THE GUESTS PATH, start to finish (owner, 11/26/2026: "Bring the path back").
// Shared by hostv4 and hostv2 since 11/27/2026 ("Guests design approved, build
// it"): the questions still to ask, the plan as the path reads it, the five
// steps and the one bottom button, and the line summing up the answers.
// One source for both the step list and the bottom button, so the lit step and
// the button can never disagree. The order of the checks is the button's order
// from #272: a question, then names, the invite, the count after the reply-by
// date, then nudging whoever hasn't replied.
import { proposeReplyBy } from './replyBy';
import { nudgeRecipients, nudgeCount, wasInvited, nudgeWaitLine } from './replyNudge';
import { rsvpState } from './rsvp';
import { guestCountFor, guestCountNotice, lockedHeadcount } from './guestCountFor';
import { partPath, partQuestions, answerLabel } from './partPath';
import { invitesOut, lateRecipients } from './invitesOut';
import { nudgeLabel } from './guestTally';
import { tripKind, tripWord } from './tripCopy';

const day = (iso) => { try { return new Date(String(iso).slice(0, 10) + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); } catch { return ''; } };

// THE GUESTS PART, declared for the shared engine (lib/partPath, 11/29/2026).
// The order `now` is checked is the button's order: the count is checked
// before the replies, so "Lock the count" wins once the reply-by date passes.
export const GUESTS_PART = {
  key: 'guests',
  steps: [
    { k: 'answers', label: 'Your answers', now: (s) => s.qs.length > 0, value: (s) => ((s.open || s.qs).length ? (s.open || s.qs).length + ' to answer' : ''), done: (s) => !(s.open || s.qs).length },   // a question left for later is still to answer (12/30/2026)
    { k: 'names', label: 'Names', now: (s) => s.byName && !s.named, value: (s) => (!s.byName ? 'Count only' : s.named ? s.named + ' named' : 'None yet') },
    // Current until it is out, and again while guests added since haven't had it
    // (lib/guestRows lateInvite reads the same list; F-10, 12/3/2026).
    { k: 'invite', label: 'Your invite', when: (s) => !s.pair, now: (s) => !s.sent || s.lateCount > 0, value: (s) => s.sentLabel || (s.sent ? 'Not marked sent' : 'Not sent yet') },   // out only by a reply: no send is recorded, so none is claimed (12/29/2026)
    { k: 'replies', label: 'Replies', when: (s) => !s.pair, now: (s) => !!s.toNudge || !s.replyByPassed, value: (s) => (s.sent ? s.replied + ' of ' + s.invited + ' replied' : 'After the invite') },   // "of 5 replied": the plate's other "of 5" counts steps (owner 12/15/2026)
    { k: 'count', label: 'The count', when: (s) => !s.pair, now: (s) => s.replyByPassed && !s.locked, done: (s) => !!s.locked,
      value: (s) => (s.locked ? 'Locked at ' + s.locked : s.replyByPassed ? 'Not locked' : s.deadline ? 'After ' + day(s.deadline) : 'After the reply-by date') },
  ],
  order: ['answers', 'names', 'invite', 'count', 'replies'],
  action: (s, current, planLabel) => (current === 'answers' ? (s.qs[0] === 'count' ? { step: 'answers', kind: 'plan', label: planLabel } : null)
    : current === 'names' ? { step: 'names', kind: 'add', label: 'Add names' }
      : current === 'invite' ? { step: 'invite', kind: 'invite', label: 'Send your invite' }
        : current === 'count' ? { step: 'count', kind: 'lock', label: 'Lock the count' }
          : current === 'replies' && s.toNudge ? { step: 'replies', kind: 'nudge', label: nudgeLabel(s.toNudge) }
            // No one to nudge because no phone or email is on file (owner, 11/26/2026: "Yes add button").
            : current === 'replies' && s.noReach ? { step: 'replies', kind: 'reach', label: 'Add how to reach them' }
              // Everyone still out was nudged lately: the wait, said, not a button (2a, 12/3/2026).
              : current === 'replies' && s.nudgeWait ? { step: 'replies', kind: 'wait', label: s.nudgeWait }
              : null),
};

/** Guests' open answers, by the step's own count ("Your answers · 3 to answer"). A trip has travelers, not guests (tripCopyLeak, 12/16/2026): the trip's word comes from tripWord. */
export const guestAskKey = (n, ev = null) => answerLabel(n, tripWord(ev, 'askerWord', 'guest'));

export function guestPath(s, planLabel = '') {
  return partPath(GUESTS_PART, s, planLabel);
}

// THE GUESTS QUESTIONS, in the prototype's order. An answer is a saved field.
const replyByTooClose = (ev) => { try { const p = proposeReplyBy(ev); return !!(p && p.tooClose); } catch { return false; } };
GUESTS_PART.questions = [
  // A typical count the app supplied is still asked, with one tap to take it (audit G5, owner-approved 12/29/2026).
  { k: 'count', ask: (ev) => (!(Number(ev.guestEstimate) > 0) && ev.guestCountSource !== 'host') || !!guestCountNotice(ev) },
  // Unanswered, or only Create's default (guestModeSource 'default', 11/29/2026).
  { k: 'mode', ask: (ev) => !ev.guestMode || ev.guestModeSource === 'default' },
  // Unset or cleared (Undo writes null back) is unanswered: the question returns.
  { k: 'plus', ask: (ev) => ev.plusOnePolicy == null },
  { k: 'kids', ask: (ev) => ev.kidsPolicy == null },
  // How many are kids: a headcount plan with kids welcome (owner, 11/28/2026,
  // call A). The field the old sheet's stepper wrote; the food engine reads it.
  { k: 'kidsCount', ask: (ev) => ev.guestMode === 'count' && ev.kidsPolicy === 'kids_welcome' && ev.kidsCount == null },
  // Too close for an honest reply-by date (owner's Thanksgiving, 11/25/2026:
  // the party was the next day), the question has no answer, so it isn't asked.
  { k: 'replyBy', ask: (ev) => !String(ev.rsvpDeadline || '').trim() && !replyByTooClose(ev) },
];

// DECIDE LATER (owner 12/30/2026: the page never holds her). `guestAsksLater` names the questions she left: they are not asked on the
// page, nothing is saved as their answer, and they stay open (counted, and asked again under "Your answers").
export const asksLater = (ev) => (ev && Array.isArray(ev.guestAsksLater) ? ev.guestAsksLater : []);
/** Every question with no answer yet, the ones left for later too. */
export function guestOpenQuestions(ev) {
  return partQuestions(GUESTS_PART, ev);
}
/** The questions the page asks now, in the prototype's order. An answer is a saved field. */
export function guestQuestions(ev) {
  const later = asksLater(ev);
  return guestOpenQuestions(ev).filter((k) => !later.includes(k));
}
/** Every question this plan can hold an answer to, in order: what "Your answers" lists. */
export const guestAnswerKeys = (ev) => GUESTS_PART.questions.map((q) => q.k).filter((k) => k !== 'kidsCount' || (ev.guestMode === 'count' && ev.kidsPolicy === 'kids_welcome'));

// The count is the plan's own number (guestCountFor, the canonical reader); with
// none the clause is left out (the approved render read "about —", 11/27/2026).
const ANSWER = {
  count: (ev) => { const c = guestCountFor(ev); return c.known ? 'about ' + c.count : ''; },
  mode: (ev) => (ev.guestMode === 'count' ? 'by headcount' : 'by name'),
  plus: (ev) => (ev.plusOnePolicy === 'plus_one_ok' ? '+1s welcome' : 'no +1s'),
  kids: (ev) => (ev.kidsPolicy === 'kids_welcome' ? 'kids welcome' : 'adults only'),
  kidsCount: (ev) => (ev.guestMode === 'count' && ev.kidsPolicy === 'kids_welcome' && ev.kidsCount != null ? (Number(ev.kidsCount) ? ev.kidsCount + ' kids' : 'no kids') : ''),
  replyBy: (ev) => (String(ev.rsvpDeadline || '').trim() ? 'replies by ' + new Date(String(ev.rsvpDeadline).slice(0, 10) + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'no reply-by date'),
};
/** The answers in one line. `skip` names the ones said somewhere else on the screen (the tablet's head says the reply-by day), so no fact is printed twice. */
// An open question is never worded as an answer.
export const answersLine = (ev, skip = []) => Object.keys(ANSWER).filter((k) => !skip.includes(k) && !guestOpenQuestions(ev).includes(k)).map((k) => ANSWER[k](ev)).filter(Boolean).join(' · ');

/**
 * The plan as the path reads it. `now` is the phone's clock: the reply-by date
 * passes at the end of that day where the host is. `waiting` is the count of
 * guest questions waiting (fetched by the shell).
 */
/**
 * How the invite went out, in words that never claim more than happened (UX_07,
 * UX_08; owner, 12/1/2026). The one reader of invitesSentVia (lib/inviteSend):
 *   guests with a delivery record (invitedAt) -> "Sent to N"
 *   the host's own mark                       -> "You marked it sent"
 *   the reply link, or an old plan with no channel and no one recorded -> "Link shared"
 * null while it has not gone out.
 */
export function inviteSentLabel(ev) {
  const e = ev || {};
  const reached = (Array.isArray(e.guests) ? e.guests : []).filter((g) => g && g.invitedAt).length;
  // A delivery record is the invite out (lib/invitesOut, F-10, 12/3/2026), with
  // or without the plan-level stamp.
  if (reached) return 'Sent to ' + reached;
  if (!e.invitesSentAt) return null;
  return e.invitesSentVia === 'marked' ? 'You marked it sent' : 'Link shared';
}

/** The claim with a surface's own date: "Link shared on Dec 1". One wording for
 *  every surface (the invite row, the calendar, What went out). */
export function sentLineFor(label, dateText) {
  return (label || 'Link shared') + (dateText ? ' on ' + dateText : '');
}
/** inviteSentLabel with a date, for a surface that shows one. */
export function inviteSentLine(ev, dateText) {
  return sentLineFor(inviteSentLabel(ev), dateText);
}

export function guestPathState(ev, { now = new Date(), waiting = 0 } = {}) {
  const guests = Array.isArray(ev.guests) ? ev.guests : [];
  // Who had the invite (live signed-in check, 11/28/2026: "Replies 0 of 0" beside
  // "Coming 1"). A guest who replied had it. An invite that went out with no
  // per-guest record at all (the link, shared) went to the whole list.
  const answered = (g) => rsvpState(g) !== 'pending';
  const anyRecord = guests.some((g) => wasInvited(ev, g));
  // Out by the one reader (lib/invitesOut): a reply with no stamp and no
  // record went out by the link too, so the whole list had it (12/3/2026).
  const outByLink = invitesOut(ev) && !anyRecord;
  const hadIt = (g) => wasInvited(ev, g) || answered(g) || outByLink;
  const named = guests.length;
  const pad = (n) => String(n).padStart(2, '0');
  const today = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
  const reach = nudgeRecipients(ev, now);
  // Sent another way (a shared link, no per-guest record): every guest had it,
  // and the nudge list now reads that too (lib/replyNudge, 12/3/2026), so those
  // who haven't replied and can't be reached come from it (live check, 11/29/2026).
  // The ids, not just the count: "Add how to reach them" opens the first of
  // these, so the button and the guest it opens read one list (11/29/2026).
  // A shared-link guest with only an email can't be nudged yet (texts only,
  // owner 12/3/2026), so she is one to add a phone for, beside the unreachable.
  const noReachIds = [...reach.unreachable, ...(reach.linkEmailOnly || [])].map((g) => g.id);
  return {
    // A trip for two invites no one and counts no replies: Your invite, Replies and The count are not its steps (lib/tripCopy).
    pair: tripKind(ev) === 'pair',
    qs: guestQuestions(ev),
    open: guestOpenQuestions(ev),
    // Names stay on the page once there are any, even after the count is locked
    // (locking writes guestMode 'count', as hostv2's lock does).
    byName: ev.guestMode !== 'count' || named > 0,
    named,
    // The one reader (lib/invitesOut): the invite page and the path agree (F-10).
    sent: invitesOut(ev),
    // Reachable guests added after the invite went out, never invited: the
    // invite page's "Invite N new guests" (lib/guestRows lateInvite).
    lateCount: (() => { const r = lateRecipients(ev); return r ? r.email.length + r.text.length : 0; })(),
    sentLabel: inviteSentLabel(ev),
    replyByPassed: !!ev.rsvpDeadline && String(ev.rsvpDeadline).slice(0, 10) < today,
    // Locked only when she locked it (guestCountLocked, the field the engine's turnout band already reads).
    locked: lockedHeadcount(ev),
    toNudge: nudgeCount(reach),
    nudgeWait: nudgeWaitLine(reach, now),
    noReach: noReachIds.length,
    noReachIds,
    replied: guests.filter((g) => hadIt(g) && answered(g)).length,
    invited: guests.filter(hadIt).length,
    waiting,
    deadline: ev.rsvpDeadline,
  };
}
