// ─── DUPLICATE AN EVENT — COPY THE PLAN, NEVER THE STATE ──────────────────────
//
// From the competitive read (2026-07-30). Three independent products ship this and
// No Guesswork Events had none of it: Partiful ("Duplicating an event"), Linear (issue and
// document templates), Blink ("template reuse for future events"). For the repeat
// host — the annual crab feast, the yearly birthday, the reunion that rotates
// hosts — starting from nothing every year is the single largest avoidable setup
// cost in the product.
//
// THE WHOLE DESIGN IS ONE DISTINCTION: a plan is what you decided; state is what
// happened. Copying state forward would make the new event lie on its first
// screen — last year's RSVPs shown as this year's replies, last year's paid
// deposits shown as paid, last year's checklist shown as done. The app's honesty
// doctrine is that unknown reads as unknown, and a duplicate that inherits state
// manufactures knowledge it does not have.
//
// So this is an ALLOW-LIST on state, not a blanket clone: every field that records
// something that HAPPENED is named and reset here. New state fields therefore
// carry forward by default, which is the safe direction for a plan field and the
// wrong one for a state field — so anything added to the event model that records
// an occurrence must be added to the resets below. That is the maintenance cost,
// and it is deliberate: the alternative (an allow-list on the plan) silently DROPS
// new plan fields, and a duplicate quietly missing half the plan is harder to
// notice than one that shows a stale flag.
//
// PURE: no React, no storage, no clock. The caller supplies the new id and the
// timestamp, so this is testable and so the shell keeps owning persistence.
import { allergyChoicesOf } from './dietRows';


/** Fields that record what HAPPENED on the occurrence being copied. */
const GUEST_STATE = ['rsvp', 'rsvpAt', 'checkedIn', 'seat', 'seatId', 'tableId', 'plusOneRsvp',
  // The date poll's ticks (11/21/2026) answered last time's ranges.
  'datePicks',
  // The gift log and the thank-yous (11/21/2026) are last time's.
  'giftReceived', 'giftWhat', 'giftCash', 'thankYouSent', 'thankYouSkipped',
  // Where she sat and what reached her were last time's (owner, 12/26/2026): the table, the invite and reminder records, and
  // the "added after the invite went out" stamp, which only means something beside them.
  'table', 'invitedAt', 'invitedVia', 'nudgedAt', 'nudgedVia', 'contactAddedAt',
  // What last time's replies left on the row (12/28/2026): the "which one?" question, their keys and times, and what they differed on.
  'maybeSameAs', 'replyKeys', 'repliedAt', 'repliedAs', 'repliedAsKept', 'contactFromReply'];
const VENDOR_STATE = ['depositPaid', 'balancePaid', 'contractSigned', 'costAgreed', 'coiStatus', 'coiVerified',
  'arrivalTime', 'rideFrom', 'markedSentAt', 'paidAt', 'confirmedAt', 'reconfirmedAt', 'replyText', 'lastReplyAt',
  'toldWas', 'changedAt', 'changedBefore', 'guestsChangedAt'];
const EVENT_STATE = ['id', 'createdAt', 'updatedAt', 'date', 'endDate',
  'rosDone', 'rosEdited', 'photos', 'thanks', 'thanksSent',
  'lodging', 'lodgingOptions', 'lodgingPick',
  // The date poll (11/21/2026): ranges offered for the occurrence being copied.
  'dateOptions', 'dateOptionUsed',
  // The borrowed list (11/21/2026): who lent what, and what went back.
  'borrowed',
  // The room plan (11/21/2026): last trip's rooms and who slept in them.
  'roomPlan',
  // Sponsors (11/21/2026): this occurrence's pledges, receipts and thanks.
  'sponsors',
  // Shopping receipts (12/5/2026): the store runs of the occurrence being copied.
  'foodReceipts',
  // The host's word that THIS occurrence's allergies are noted, and which guest needs it covered: last time's guests are not
  // this time's, so a copy asks about allergies again (12/22/2026). dietaryNoted keeps its existing rule (it carries, with the picks).
  'allergiesNoted', 'dietaryNotedTags',
  'snoozed', 'snoozeUntil', 'callHolds', 'deferred', 'satisfied', 'handled',
  'startTime', 'startTimeSource', 'startTimeWhy',
  // sendLedger records THIS event's handoffs (board ruling 2026-08-21). A copy
  // carrying last year's "Handed off · by text" would claim asks never made.
  'sendLedger',
  // The invite for THIS occurrence (owner, 12/26/2026: a copy said invites had gone out): when, how and what was sent, and
  // who she said she had told.
  'invitesSentAt', 'invitesSentVia', 'invitesSentMessage', 'guestTold', 'guestsToldFacts',
  // That THIS occurrence's list had reached its count (lib/guestTally reachedPatch).
  'listReachedCount',
  // "Lock the menu" was said about this occasion's menu; a copy asks again (owner, 1/1/2027).
  'menuLocked'];

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

/**
 * duplicateEvent(source, { id, now, name }) → a new event object.
 *
 * `id` is required — the caller owns id generation (the shell already has one).
 * `now` is an ISO string for createdAt; injectable so tests do not touch the clock.
 * `name` overrides the copy's name; defaults to the source name unchanged, because
 * a host duplicating "Family Reunion" almost always still wants "Family Reunion" —
 * appending "(copy)" would make them edit it back on every use. The DATE is what
 * distinguishes the two, and the date is deliberately blank.
 */
export function duplicateEvent(source, opts = {}) {
  const src = isObj(source) ? source : {};
  const id = opts.id;
  if (!id) throw new Error('duplicateEvent: an id is required — the caller owns id generation');

  const out = { ...src };
  for (const k of EVENT_STATE) delete out[k];

  out.id = id;
  out.createdAt = opts.now || new Date().toISOString();
  // NO DATE. This is the one field the host must supply, and leaving it unset is
  // what makes every date-relative engine (checklist leads, decision windows, the
  // countdown) honestly say "no date yet" instead of computing against last year's.
  out.date = '';
  if (opts.name) out.name = opts.name;

  // GUESTS: the list is the most valuable thing being copied — names, contacts and
  // dietary notes took the host real effort. Their REPLIES belong to the event that
  // already happened, so every guest returns to not-yet-asked.
  if (Array.isArray(src.guests)) {
    out.guests = src.guests.filter(Boolean).map(g => {
      const copy = { ...g };
      for (const k of GUEST_STATE) delete copy[k];
      return copy;
    });
  }

  // VENDORS: who you hired and what they cost is plan. Whether you PAID them, and
  // whether their insurance is on file, is emphatically not — a duplicate showing
  // a deposit as paid could cost the host the booking.
  if (Array.isArray(src.vendors)) {
    out.vendors = src.vendors.filter(Boolean).map(v => {
      const copy = { ...v };
      for (const k of VENDOR_STATE) delete copy[k];
      return copy;
    });
  }

  // TIMELINE: the tasks are the plan; ticking them off was last year's work.
  if (Array.isArray(src.timeline)) {
    out.timeline = src.timeline.filter(Boolean).map(t => ({ ...t, done: false }));
  }

  // RUN OF SHOW: the shape of the day carries; what got done during it does not.
  // (rosDone is deleted above — this drops any per-row done flag too.)
  if (Array.isArray(src.ros)) {
    out.ros = src.ros.filter(Boolean).map(r => { const c = { ...r }; delete c.done; return c; });
  }

  // BUDGET LINES: the categories and their budgeted amounts are the plan. What was
  // actually bought or spent against them is not.
  if (Array.isArray(src.budget)) {
    out.budget = src.budget.filter(Boolean).map(b => {
      const c = { ...b };
      delete c.spent; delete c.actual; delete c.bought; delete c.paid;
      return c;
    });
  }

  // SETTLED DECISIONS CARRY ON PURPOSE. `picks` is the clearest case of plan-not-
  // state in the model: "we do potluck, assigned by category" is precisely the
  // knowledge a repeat host wants back, and re-answering it every year is the
  // friction this feature exists to remove. They stay editable like any other pick.

  // A COPY ASKS ABOUT THE ALLERGIES AGAIN (owner, 12/22/2026). The picks on the Allergies call (and Thanksgiving's "Nobody") carry and stay
  // visible, as every pick does, but they are last time's guests: allergiesAskAgain makes them answer nothing until she confirms them.
  const _fc = src.foodChoices || {};
  if ((_fc.allergies && (!Array.isArray(_fc.allergies) || _fc.allergies.length)) || _fc.dietary_table || allergyChoicesOf(src).length) out.allergiesAskAgain = true;

  out.duplicatedFrom = src.id || null;   // provenance, so the copy can say where it came from
  return out;
}

/** True when an event is a copy — lets a surface say so rather than guess. */
export function isDuplicate(event) {
  return !!(event && event.duplicatedFrom);
}
