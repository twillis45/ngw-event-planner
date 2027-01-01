// ─── THE PLANNING CALENDAR (owner, 11/16/2026: "yes to the calendar view.
// Week and month toggle") ────────────────────────────────────────────────────
//
// The checklist and the vendors' open promises, laid out by date. It is a VIEW
// of what the plan already holds — nothing is typed into a calendar, so it can
// never disagree with the checklist:
//   · a checklist step is due on the event date plus its lead (taskLeadDays,
//     the one lead policy), done/overdue by the same rules the checklist uses;
//   · a vendor's open promise is due on its own dueDate (vendorAccountability);
//   · the event day itself (each day of a multi-day event).
// A step with no lead has no date; it is COUNTED, never placed on a guessed day.
//
// Dates are local YYYY-MM-DD strings and all arithmetic runs on local midnights
// (the dates.js convention), so a calendar never shifts a day across a time
// zone. PURE except for the optional `now`.
import { isCalledOff } from './offState';
import { eventClock } from './eventWhen';
import { localISO, getToday, daysUntil, rsvpDeadlineFor, spanEnd } from './dates';
import { parseClock } from './clock';
import { taskLeadDays, taskIsOpenPastWindow } from './taskLead';
import { stepIsLate } from './openSteps';
import { inferPromisesFromVendor, promiseNeedsHost } from './vendorAccountability/derive';
import { typicalDurationHours } from './startTime';
import { getPlaybook, effectiveRos, playbookDecisionBoard, stepCalls } from './playbooks';
import { parseMin } from './dayAlerts';
import { inviteSentLabel } from './guestPath';
import { isVendorBooked } from './workstreams';
import { vendorDisplayName } from './vendorDisplayName';
import { stepTitle } from './dayOfEdits';
import { deriveHelperResponsibilities } from './helperResponsibility';
import { moneyDatesFor } from './moneyDates';
import { isPairTrip, isHostBookedRental } from './lodgingIntel';
import { wasInvited } from './replyNudge';
import { stepIsDone, timelineStepResolved } from './taskEngine';
import { vendorBalanceAfterDeposit } from './vendorMoney';
import { recordHandoff, sendStateFor, wentOut } from './sendLedger';
import { settleClaim, sendFact, sendValuePatch } from './statusBasis';
import { arrivalTimeOf } from './vendorKinds';

const DAY = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
};
const plus = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

// THE EVENT'S HOUR (owner, 11/18/2026: "Calendar should show on day and time
// of event"). startTime is "16:00" (the app's own clock) or what the host typed
// ("4:00 PM", "4 pm"). Anything that is not a clock gives no hour — never a guess.
const clockMinutes = (s) => {
  const m = /^(\d{1,2})(?::(\d{2}))?\s*([ap])\.?\s*m?\.?$/i.exec(String(s || '').trim()) || /^(\d{1,2}):(\d{2})()$/.exec(String(s || '').trim());
  if (!m) return null;
  let h = Number(m[1]); const min = Number(m[2] || 0);
  if (min > 59) return null;
  if (m[3]) { if (h < 1 || h > 12) return null; h = (h % 12) + (/p/i.test(m[3]) ? 12 : 0); } else if (h > 23) return null;
  return h * 60 + min;
};
const pad2 = (n) => String(n).padStart(2, '0');
const clockLabel = (mins) => `${(Math.floor(mins / 60) % 12) || 12}:${pad2(mins % 60)} ${mins >= 720 ? 'PM' : 'AM'}`;
// Start in minutes, and whether the host set it (a 'derived' hour is the app's
// suggestion: shown in the app as one, never written into a calendar as fact).
const eventStart = (ev) => {
  // The calendar entry starts when guests arrive (lib/eventWhen.eventClock, cause 5).
  const typed = clockMinutes(ev.startTime);
  const c = eventClock(ev);
  const mins = typed == null ? null : (c.arrivalMin != null ? c.arrivalMin : typed);
  return mins == null ? null : { mins, suggested: String(ev.startTimeSource || '') === 'derived' };
};

/**
 * @returns {{ items: Array<{date,kind,label,done,overdue,id}>, undated: number }}
 *   kind: 'event' | 'task' | 'vendor'. Sorted by date, the event first on its day.
 */
// ─── HER OWN DATES (owner, 11/29/2026, gap 17) ───────────────────────────────
// A cake tasting, a walkthrough, "pick up chairs Saturday 10 AM": a title, a
// day, an optional time and note, saved in the plan as `ownDates`. Only a real
// day and a title count; a bad time is dropped rather than guessed.
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;
const minsOf = (hm) => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5));
const OWN_HOURS = 1;   // a timed one is put in her calendar as an hour
function ownDatesOf(ev) {
  return (Array.isArray(ev.ownDates) ? ev.ownDates : [])
    .filter((o) => o && String(o.title || '').trim() && ISO_DAY.test(String(o.date || '')) && DAY(o.date))
    .map((o) => ({ id: String(o.id || o.title), title: String(o.title).trim(), date: o.date,
      time: CLOCK.test(String(o.time || '')) ? o.time : '', note: String(o.note || '').trim(), who: String(o.who || '').trim() }));
}

/** Add one of her own dates: the plan patch, or null when the title or day isn't real. */
export function addOwnDate(event, { title, date, time, note, who } = {}, makeId = () => 'own-' + Date.now().toString(36)) {
  const t = String(title || '').trim();
  const d = String(date || '');
  const hm = String(time || '');
  if (!t || !ISO_DAY.test(d) || !DAY(d) || (hm && !CLOCK.test(hm))) return null;
  const n = String(note || '').trim();
  const w = String(who || '').trim();
  const row = { id: makeId(), title: t, date: d, ...(hm ? { time: hm } : {}), ...(n ? { note: n } : {}), ...(w ? { who: w } : {}) };
  return { ownDates: [...(Array.isArray((event || {}).ownDates) ? event.ownDates : []), row] };
}

/** Remove one of her own dates by id: the plan patch. */
export function removeOwnDate(event, id) {
  return { ownDates: (Array.isArray((event || {}).ownDates) ? event.ownDates : []).filter((o) => !o || String(o.id) !== String(id)) };
}

// A call's row in the Calendar names the act, in the planner's voice ("Decide: where"), not the board's bare label ("Where").
const callLabel = (d) => {
  const w = String(d.label || d.title || '').replace(/[.?]+$/, '').trim();
  return 'Decide: ' + (/^[A-Z][a-z]/.test(w) ? w.charAt(0).toLowerCase() + w.slice(1) : w);
};

// ─── LATE (one reader, beside the flag). Each kind of item sets `overdue` by its own rule in calendarItems; every screen that
// counts, lists, rings or names a late row reads it here. A row with no flag falls back to its date.
const isLate = (i, today) => !!i && !i.done && i.kind !== 'event' && (typeof i.overdue === 'boolean' ? i.overdue : !!today && i.date < today);
/** The late rows, oldest first (calendarItems' own order). */
export function lateItems(items, today) {
  return (Array.isArray(items) ? items : []).filter((i) => i && i.date && isLate(i, today));
}

// THE DAY'S DETAILS, the one suggested send the host can mark herself from the Calendar (owner report 12/29/2026: if she told guests
// another way, nothing let her say so). Nudges and thank-yous are tracked guest by guest, so they only get their door.
export const GUEST_BRIEF = 'The guest brief';   // the send ledger's key for it, and the draft's title
export const DETAILS_SEND_ID = 'send-details';
/** The plan patch for "Marked sent by you": the host's own attestation, never "Sent". */
export function markDetailsSent(event, nowIso) {
  const valuePatch = sendValuePatch(recordHandoff((event || {}).sendLedger, GUEST_BRIEF, 'other', nowIso, { kind: 'guests' }));
  return settleClaim(event, sendFact(GUEST_BRIEF), null, 'host_claim', undefined, { at: nowIso, valuePatch });
}

// A vendor row's door: the vendor's own section, else the vendors page (a vendor saved with no id still has one).
const vendorDoor = (v, section) => ({ tab: 'Vendors', ...(v.id ? { vendorId: v.id, vendorSection: section } : {}) });

/** The next dated thing in words: "tomorrow", a weekday within the coming week, else the date itself ("November 30, 2027").
 * A weekday alone read as this week for a step eleven months away (owner 12/30/2026). */
export function nextDueWords(date, today) {
  const d = daysUntil(date, new Date(today + 'T00:00:00'));
  if (d === 1) return 'tomorrow';
  const opts = d < 7 ? { weekday: 'long' } : { month: 'long', day: 'numeric', ...(date.slice(0, 4) === today.slice(0, 4) ? {} : { year: 'numeric' }) };
  return new Date(date + 'T00:00:00').toLocaleDateString('en-US', opts);
}

/** The calendar item id of a checklist step, built here only. */
export const stepItemId = (t) => 'task-' + (t.id || t.task);

/** A step's lead in words: "3 weeks before", "The day before", "On the day", "2 days after". */
export function leadWords(lead) {
  if (lead == null || !Number.isFinite(Number(lead))) return '';
  const n = Number(lead);
  if (n === 0) return 'On the day';
  if (n === -1) return 'The day before';
  if (n === 1) return 'The day after';
  const d = Math.abs(n);
  const span = d % 7 === 0 ? `${d / 7} week${d === 7 ? '' : 's'}` : `${d} days`;
  return `${span} ${n < 0 ? 'before' : 'after'}`;
}

// A step the checklist shows as handled is handled here too (a trip with its dates was still told to offer date ranges).
const handled = (ev, t) => stepIsDone(ev, t) || timelineStepResolved(ev, t);

export function calendarItems(event, now) {
  const ev = event || {};
  const start = DAY(ev.date);
  const items = [];
  let undated = 0;
  const undatedItems = [];
  if (start) {
    const end = DAY(ev.endDate) && DAY(ev.endDate) > start ? DAY(ev.endDate) : start;
    const at = eventStart(ev);
    for (let d = start, i = 1; d <= end; d = plus(d, 1), i += 1) {
      items.push({ id: 'event-' + i, date: localISO(d), kind: 'event',
        label: end > start ? `${ev.name || 'The event'} — day ${i}` : (ev.name || 'The event'), done: false, overdue: false,
        ...(i === 1 && at ? { time: clockLabel(at.mins), timeSuggested: at.suggested } : {}) });
    }
  }
  // Who has each handed-off step (gap 15), from the one reader of helpers' jobs.
  const helperOf = new Map();
  try {
    for (const r of deriveHelperResponsibilities(ev).responsibilities || []) if (r && r.itemType === 'task') helperOf.set(r.itemId, r.helperName);
  } catch (_e) { /* no helpers read */ }
  const today = localISO(getToday(now));
  for (const t of Array.isArray(ev.timeline) ? ev.timeline : []) {
    // A retired step (a later decision cancelled it) is not work: the same check
    // helperResponsibility.js owes every timeline reader.
    if (!t || !String(t.task || '').trim() || t.retired) continue;
    const lead = taskLeadDays(t);
    if (!start || lead == null) {
      undated += 1;
      undatedItems.push({ id: stepItemId(t), kind: 'task', label: String(t.task).trim(), lead: lead == null ? null : lead, done: handled(ev, t) });
      continue;
    }
    let overdue = false;
    // the checklist's own count of late (lib/openSteps), not the blame policy's smaller one
    try { overdue = stepIsLate(ev, t, now); } catch { overdue = false; }
    // Set aside (gap 14): she extended it (the decision board's Extend), so it is
    // not late until then. Only the step's own snooze counts; a card set down on
    // the home board is not a set-aside step (lib/exhaleGate).
    const until = /^\d{4}-\d{2}-\d{2}$/.test(String(t.snoozedUntil || '')) && t.snoozedUntil > localISO(getToday(now)) ? t.snoozedUntil : null;
    // DUE NOW: the window closed before the plan was made, so it is not late (the one verdict) but it is still work for today.
    let dueNow = false;
    try { dueNow = !overdue && !until && !handled(ev, t) && taskIsOpenPastWindow(t, ev, now); } catch { dueNow = false; }
    // Due now is on TODAY (batch 3): the rail, the month and the picked day then list the same jobs.
    items.push({ id: stepItemId(t), date: dueNow ? today : localISO(plus(start, lead)), kind: 'task',
      label: String(t.task).trim(), done: handled(ev, t), overdue, ...(dueNow ? { dueNow: true } : {}), ...(until ? { setAside: true, until } : {}),
      lead, stepId: t.id != null ? String(t.id) : null, ...(helperOf.get(t.id) ? { who: helperOf.get(t.id) } : {}) });
  }
  for (const v of Array.isArray(ev.vendors) ? ev.vendors : []) {
    let open = [];
    try { open = (inferPromisesFromVendor(v, ev) || []).filter(promiseNeedsHost); } catch { open = []; }
    for (const p of open) {
      if (!p || !p.dueDate) continue;
      items.push({ id: 'vendor-' + (v.id || v.name) + '-' + (p.key || p.promiseText), date: String(p.dueDate).slice(0, 10), kind: 'vendor',
        promiseKey: p.key || null, label: `${v.name || 'Vendor'}: ${p.promiseText || 'follow up'}`, done: false, overdue: String(p.dueDate).slice(0, 10) < today,
        // Where it is done: the vendor's promises block, the route vendorAccountability's own raises use (click audit 12/18/2026).
        route: vendorDoor(v, 'promises') });
    }
  }
  // CALLS (owner 12/18/2026: every date the plan holds is here). A call a checklist step answers has that step's date and
  // is shown by the step; a call no step answers is its own row, on its date, late by the board's own verdict (the same
  // reachability rule as taskIsOverdue: a plan made too late to reach it is not behind).
  if (start) {
    try {
      const answered = new Set();
      for (const t of Array.isArray(ev.timeline) ? ev.timeline : []) { if (t && !t.retired) for (const id of stepCalls(ev, t)) answered.add(id); }
      for (const d of (playbookDecisionBoard(ev, now) || {}).open || []) {
        if (!d || /^f-/.test(String(d.id)) || !d.dueDate || answered.has(d.id)) continue;
        const callNow = d.status !== 'overdue' && d.dueDate < today;
        items.push({ id: 'call-' + d.id, decisionId: d.id, date: callNow ? today : d.dueDate, kind: 'call', label: callLabel(d), done: false, overdue: d.status === 'overdue', route: { tab: 'Decisions', decisionId: d.id },
          ...(callNow ? { dueNow: true } : {}) });
      }
    } catch (_e) { /* no board read, no calls placed */ }
  }
  if (start) items.push(...hostWork(ev, start, today, now));
  // THE STAY'S TYPED DATES (lodging audit 2026-12-14, D2): the booked stage says the refund window, the next payment and
  // the rate deadline are "watched", and the Calendar showed none of them. Each is on its own day, from what the host typed.
  try {
    const stay = ev.lodging && typeof ev.lodging === 'object' ? ev.lodging : {};
    const where = String(stay.hotelName || '').trim();
    const two = isPairTrip(ev);
    const house = isHostBookedRental(ev);   // a rented house has no group rate and no headcount to give a desk
    const rows = [];
    for (const r of (moneyDatesFor(ev, now).rows || [])) {
      if ((two || house) && r.key === 'headcount') continue;
      rows.push({ id: 'stay-' + r.key, date: r.date, label: r.label + (where ? ' · ' + where : ''), detail: r.note, overdue: r.passed, route: { tab: 'Travel', focusField: 'lodging' } });
    }
    const rate = DAY(stay.deadline);
    if (rate) rows.push({ id: 'stay-rate', date: localISO(rate), label: (house ? 'Booking deadline' : two ? 'Rate ends' : 'Group rate ends') + (where ? ' · ' + where : ''), detail: 'the last day to book at that rate', overdue: localISO(rate) < today, route: { tab: 'Travel', focusField: 'lodging-deadline' } });
    for (const r of rows) items.push({ kind: 'money', done: false, ...r });
  } catch (_e) { /* no typed dates, nothing to place */ }
  // Her own dates (gap 17): on their day, with or without the event's date.
  for (const o of ownDatesOf(ev)) {
    items.push({ id: 'own-' + o.id, date: o.date, kind: 'own', label: o.title, done: false, overdue: false,
      ...(o.time ? { time: clockLabel(minsOf(o.time)), clock: o.time } : {}), ...(o.note ? { detail: o.note } : {}), ...(o.who ? { who: o.who } : {}) });
  }
  // CALLED OFF (audit batch 4): reminders stop except money owed or due back,
  // and the day itself says so.
  if (isCalledOff(ev)) {
    const kept = items.filter((i) => i.kind === 'money').map((i) => ({ ...i, overdue: false }));   // kept, never late
    if (start) kept.push({ id: 'event-1', date: localISO(start), kind: 'event', label: `Canceled: ${ev.name || 'The event'}`, done: false, overdue: false });
    items.splice(0, items.length, ...kept);
    undatedItems.length = 0; undated = 0;
  }
  const rank = { event: 0, own: 1, replies: 2, money: 3, vendor: 4, send: 5, call: 6, task: 6, sent: 7 };
  items.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : rank[a.kind] - rank[b.kind]));
  // In order (gaps 8 and 11): the earliest lead first, steps with no lead last.
  undatedItems.sort((a, b) => (a.lead == null) - (b.lead == null) || (a.lead ?? 0) - (b.lead ?? 0));
  return { items, undated, undatedItems };
}

// ─── WHAT THE HOST DOES THAT THE PLAN ALREADY KNOWS (owner, 11/29/2026:
// "Approve the renders, go with your recommendations"; UX_12 "The calendar").
// Every row here reads a field the plan already holds; nothing is a date of the
// calendar's own. kind:
//   replies  the reply-by date, with how many are still out (a list host only:
//            a headcount host is never chased);
//   money    a vendor's deposit and balance due dates, until marked paid;
//   sent     the invite going out, on the day it went (history: never exported);
//   send     a suggestion to send something, on its date. Its `route` opens the
//            place it is sent from and never sends; each leaves once it is done.
const money = (n) => '$' + Math.round(Number(n) || 0).toLocaleString('en-US');
const guestList = (ev) => (Array.isArray(ev.guests) ? ev.guests.filter((g) => g && String(g.name || '').trim()) : []);
const answered = (g) => /^(yes|no|maybe)/i.test(String(g.rsvp || '').trim());
const cameYes = (g) => /^y/i.test(String(g.rsvp || '').trim());

function hostWork(ev, start, today, now) {
  const out = [];
  const listHost = ev.guestMode !== 'count' && !(getPlaybook(ev.type) || {}).noReplies;
  const guests = guestList(ev);
  const waiting = guests.filter((g) => !answered(g));
  // The reply-by Next step chases (rsvpDeadlineFor): the host's own date, else the day 7 before. No firm date, none placed.
  const replyBy = rsvpDeadlineFor(ev, now);
  const deadline = replyBy && replyBy.hard && replyBy.iso ? DAY(replyBy.iso) : null;
  if (listHost && deadline && guests.length) {
    out.push({ id: 'replies', date: localISO(deadline), kind: 'replies', label: 'Replies due',
      detail: `${waiting.length} of ${guests.length} still out`, done: waiting.length === 0, overdue: waiting.length > 0 && daysUntil(localISO(deadline), now) < 0,
      // Where it is done, as Next step's reply chase: the nudge once the invites went out, else the guest list (the resolver has no guest row to land on).
      ...(waiting.length ? { route: guests.some((g) => wasInvited(ev, g)) ? { tab: 'Guests', focusField: 'rsvp-nudge' } : { tab: 'Guests' } } : {}) });
  }
  for (const v of Array.isArray(ev.vendors) ? ev.vendors : []) {
    if (!v) continue;
    const who = vendorDisplayName(v) || v.name || 'A vendor';
    const dep = DAY(v.depositDueDate);
    if (dep && !v.depositPaid && Number(v.depositAmt) > 0) {
      out.push({ id: 'deposit-' + (v.id || who), date: localISO(dep), kind: 'money', label: 'Deposit due · ' + who,
        detail: money(v.depositAmt), done: false, overdue: localISO(dep) < today,
        // Where it is paid: the vendor's payment section, the route Next step's money card uses.
        route: vendorDoor(v, 'payment') });
    }
    const bal = DAY(v.payDueDate);
    // The second payment: what stays owed once the deposit is in. Until it is, the words say so (Next step shows the whole amount).
    const owed = vendorBalanceAfterDeposit(v);
    const after = !v.depositPaid && Number(v.depositAmt) > 0 ? ' after the deposit' : '';
    if (bal && !v.balancePaid && owed > 0) {
      out.push({ id: 'balance-' + (v.id || who), date: localISO(bal), kind: 'money', label: 'Balance due' + after + ' · ' + who,
        detail: money(owed), done: false, overdue: localISO(bal) < today,
        route: vendorDoor(v, 'payment') });
    }
  }
  const sentDay = DAY(String(ev.invitesSentAt || '').slice(0, 10));
  if (sentDay) out.push({ id: 'sent-invite', date: localISO(sentDay), kind: 'sent', label: 'Invite · ' + (inviteSentLabel(ev) || 'Link shared'), done: true, overdue: false });
  // Suggested sends. A nudge is due three days before the reply-by; once that
  // day has passed with the reply-by still ahead, it comes to today.
  if (listHost && deadline && sentDay && waiting.length && localISO(deadline) >= today) {
    const at = localISO(plus(deadline, -3));
    out.push({ id: 'send-nudge', date: at < today ? today : at, kind: 'send', route: { tab: 'Guests', focusField: 'rsvp-nudge' },
      label: `Send: nudge the ${waiting.length} who haven’t replied`, done: false, overdue: false });
  }
  const plan = getPlaybook(ev.type) || {};
  const ledger = ev.sendLedger && typeof ev.sendLedger === 'object' ? ev.sendLedger : {};
  if (!wentOut(sendStateFor(ledger, GUEST_BRIEF))) {
    const at = localISO(plus(start, -2));
    out.push({ id: DETAILS_SEND_ID, date: at, kind: 'send', route: { tab: 'Guests', focusField: 'draft-guest-brief' },
      label: 'Send: the day’s details', done: false, overdue: at < today && !plan.neverLate });
  }
  const came = plan.noThankYous ? [] : guests.filter(cameYes);
  if (came.length && came.some((g) => !g.thankYouSent && !g.thankYouSkipped)) {
    const at = localISO(plus(start, 1));
    out.push({ id: 'send-thanks', date: at, kind: 'send', route: { focusField: 'after-gifts' },
      label: 'Send: thank-yous', done: false, overdue: at < today });
  }
  return out;
}

/** Days from `today` to the event's day, for every countdown on the calendar. Null with no date, and on a
 *  called-off plan (owner, 1/1/2027: "no days left"). */
export function daysToGo(event, today) {
  const ev = event || {};
  return !ev.date || isCalledOff(ev) ? null : daysUntil(ev.date, new Date(today + 'T00:00:00'));
}

// ─── TODAY (owner, 11/29/2026, gap 1) ─────────────────────────────────────────
// What she does today, from the same items: late (open, its day passed), today,
// the rest of this week (the next six days), and on an event day the timed run
// (dayReminders, every moment of the day, passed ones too). Sent rows are
// history and never land in any group.
export function calendarToday(event, now) {
  const ev = event || {};
  const today = localISO(getToday(now));
  const weekEnd = localISO(plus(DAY(today), 6));
  const all = calendarItems(ev, now).items.filter((it) => !it.done && it.kind !== 'sent');
  const setAside = all.filter((it) => it.setAside).sort((a, b) => (a.until < b.until ? -1 : a.until > b.until ? 1 : 0));
  const open = all.filter((it) => !it.setAside);
  const late = lateItems(open, today);
  const due = open.filter((it) => (it.date === today || (it.dueNow && it.date < today)) && it.kind !== 'event');
  const week = open.filter((it) => it.date > today && it.date <= weekEnd && it.kind !== 'event');
  let run = [];
  const first = DAY(ev.date);
  const last = DAY(ev.endDate) && DAY(ev.endDate) > first ? DAY(ev.endDate) : first;
  if (first && !isCalledOff(ev) && today >= localISO(first) && today <= localISO(last)) {   // off: no run of day
    try { run = dayReminders(ev).filter((r) => r.date === today); } catch (_e) { run = []; }
  }
  // Replies since the start of yesterday (gap C3), by each guest's own reply
  // time; a reply with no time is never guessed in.
  const since = plus(DAY(today), -1).getTime();
  const repliesSince = (Array.isArray(ev.guests) ? ev.guests : [])
    .filter((g) => g && Number.isFinite(Date.parse(g.repliedAt)) && Date.parse(g.repliedAt) >= since).length;
  return { date: today, late, today: due, week, run, setAside, repliesSince };
}

/**
 * One Month day's marks (owner, 11/29/2026: the calendar renders, "what the
 * dots mean"): one dot per open thing due, up to three, then "+N". Late comes
 * first, so an amber dot is never the one hidden in +N. Done and "sent" rows
 * make no dot; the event day is marked on its own. A day carries no item
 * names: at every width it shows dots, and the picked day is listed in full
 * under the month (owner, 12/6/2026, option C).
 */
export function monthDayMarks(dayItems) {
  const list = Array.isArray(dayItems) ? dayItems : [];
  const open = list.filter((x) => x && !x.done && x.kind !== 'sent' && x.kind !== 'event')
    .map((x, i) => ({ x, i }))
    .sort((a, b) => (isLate(b.x) - isLate(a.x)) || (a.i - b.i))
    .map(({ x }) => x);
  return {
    dots: open.slice(0, 3).map((x) => ({ kind: x.kind, late: isLate(x) })),
    more: Math.max(0, open.length - 3),
    count: open.length,
    late: open.some((x) => isLate(x)),
    event: list.some((x) => x && x.kind === 'event'),
  };
}

/** The 7 days (Sunday first) of the week holding `anchor`. */
export function weekDays(anchor) {
  const d = DAY(anchor) || getToday();
  const sun = plus(d, -d.getDay());
  return Array.from({ length: 7 }, (_, i) => localISO(plus(sun, i)));
}

/** The month holding `anchor`, as whole weeks (Sunday first); days outside the month are flagged. */
export function monthWeeks(anchor) {
  const d = DAY(anchor) || getToday();
  const first = new Date(d.getFullYear(), d.getMonth(), 1);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
  const weeks = [];
  for (let s = plus(first, -first.getDay()); s <= last; s = plus(s, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => {
      const day = plus(s, i);
      return { date: localISO(day), inMonth: day.getMonth() === first.getMonth() };
    }));
  }
  return weeks;
}

/** Move an anchor by whole weeks or months. Month moves land on the 1st. */
export function shiftAnchor(anchor, view, n) {
  const d = DAY(anchor) || getToday();
  if (view === 'month') return localISO(new Date(d.getFullYear(), d.getMonth() + n, 1));
  return localISO(plus(d, 7 * n));
}

/** "November 2026" or "Nov 15 – 21, 2026". */
export function rangeLabel(anchor, view) {
  const d = DAY(anchor) || getToday();
  if (view === 'month') return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const days = weekDays(anchor).map(DAY);
  const a = days[0]; const b = days[6];
  const sameMonth = a.getMonth() === b.getMonth();
  const left = a.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const right = sameMonth ? String(b.getDate()) : b.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${left} – ${right}, ${b.getFullYear()}`;
}

// ─── ADD TO MY CALENDAR (owner, 11/16/2026: "calendar needs likely app
// integration") ──────────────────────────────────────────────────────────────
// A standard .ics file (RFC 5545) the host opens in Apple, Google or Outlook
// Calendar: the event day(s), every dated step not yet done, and vendors' open
// promises, each an all-day entry. A ONE-TIME COPY: the words on the button say
// so, because a calendar file cannot update itself when the plan changes.
// Stable UIDs, so an app that recognizes them updates rather than duplicates.
const icsText = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const fold = (line) => {
  // Lines longer than 75 octets are folded (RFC 5545 §3.1).
  const out = []; let rest = line;
  while (rest.length > 74) { out.push(rest.slice(0, 74)); rest = ' ' + rest.slice(74); }
  out.push(rest);
  return out.join('\r\n');
};
const compact = (iso) => String(iso).slice(0, 10).replace(/-/g, '');

// The event day at the hour the HOST set (a suggested hour stays all-day), as a
// floating local time — the calendar shows it at that clock time wherever the
// host's calendar is. It ends after the playbook's authored run length; with
// none authored it has a start and no end, rather than an invented length.
function timedEntry(ev, it) {
  if (it.kind === 'own') {
    const day = DAY(it.date);
    if (!it.clock || !day) return null;
    const m = minsOf(it.clock);
    const begin = new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(m / 60), m % 60);
    const st = (d) => `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}T${pad2(d.getHours())}${pad2(d.getMinutes())}00`;
    return { lines: ['DTSTART:' + st(begin), 'DTEND:' + st(new Date(begin.getTime() + OWN_HOURS * 3600000))], start: it.clock, minutes: OWN_HOURS * 60 };
  }
  if (it.kind !== 'event' || !it.time || it.timeSuggested) return null;
  const at = eventStart(ev); const day = DAY(it.date);
  if (!at || !day) return null;
  const stampOf = (d) => `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}T${pad2(d.getHours())}${pad2(d.getMinutes())}00`;
  const begin = new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(at.mins / 60), at.mins % 60);
  // Her end wins, on the next day when it is past midnight; a span of days keeps the authored length.
  const end = spanEnd(ev) > String(ev.date).slice(0, 10) ? null : parseClock(ev.endTime);
  const hours = end == null ? typicalDurationHours(ev) : ((end - at.mins + 1440) % 1440 || 1440) / 60;
  const lines = ['DTSTART:' + stampOf(begin)];
  if (hours) lines.push('DTEND:' + stampOf(new Date(begin.getTime() + hours * 3600000)));
  return { lines, start: `${pad2(Math.floor(at.mins / 60))}:${pad2(at.mins % 60)}`, minutes: hours ? Math.round(hours * 60) : null };
}

// STEP ALERTS (owner, 11/29/2026, call 1): each open dated thing to do alerts
// at 9:00 AM on its day; three or more on one day ring once, with the count. A
// day that has passed gets none (it would ring the moment she adds it), and the
// event itself keeps its own time. One rule for the file and the feed: the
// server only formats the alert text it is given.
const ALERT_KINDS = ['task', 'vendor', 'replies', 'money', 'send'];
const summaryOf = (it) => (it.kind === 'vendor' ? 'Vendor: ' + it.label : it.kind === 'task' ? 'To do: ' + it.label : it.label);
function stepAlerts(items, event, now) {
  const today = localISO(getToday(now));
  const name = String((event && event.name) || 'your event').trim();
  const byDay = new Map();
  for (const it of items) {
    if (it.done || !ALERT_KINDS.includes(it.kind) || !it.date || it.date < today) continue;
    (byDay.get(it.date) || byDay.set(it.date, []).get(it.date)).push(it);
  }
  const out = new Map();
  for (const day of byDay.values()) {
    if (day.length >= 3) out.set(day[0].id, `${day.length} things due today for ${name}`);
    else for (const it of day) out.set(it.id, summaryOf(it));
  }
  return out;
}
const alarmLines = (text) => (text ? ['BEGIN:VALARM', 'TRIGGER:PT9H', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsText(text), 'END:VALARM'] : []);

export function calendarIcs(event, now) {
  const ev = event || {};
  const { items } = calendarItems(ev, now);
  const alerts = stepAlerts(items, ev, now);
  const name = String(ev.name || 'The event').trim();
  const stamp = new Date(now || Date.now()).toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//No Guesswork//Plan Calendar//EN', 'CALSCALE:GREGORIAN',
    // Non-standard, and apps disagree on unescaping it: drop , and ; instead.
    'X-WR-CALNAME:' + name.replace(/[,;\\]/g, ' ').split(/\s+/).filter(Boolean).join(' ') + ' — plan'];
  for (const it of items) {
    if (it.done || it.kind === 'sent' || it.kind === 'call') continue;   // history stays in the app; so do calls (the app's own prompts, not dates she asked to carry out)
    const day = DAY(it.date);
    if (!day) continue;
    const next = localISO(plus(day, 1));
    const when = timedEntry(ev, it);
    lines.push('BEGIN:VEVENT',
      'UID:' + icsText(`${ev.id || 'event'}-${it.id}@ngw-plan`),
      'DTSTAMP:' + stamp,
      ...(when ? when.lines : ['DTSTART;VALUE=DATE:' + compact(it.date), 'DTEND;VALUE=DATE:' + compact(next)]),
      'SUMMARY:' + icsText(summaryOf(it)),
      'DESCRIPTION:' + icsText(it.kind === 'own' && it.detail ? it.detail : `From your plan for ${name}.`),
      'TRANSP:TRANSPARENT',
      ...(when ? [] : alarmLines(alerts.get(it.id))),
      'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

// ─── THE SUBSCRIPTION FEED'S DATA (owner, 11/16/2026: "need subscription
// calendar") ─────────────────────────────────────────────────────────────────
// While the host's feed is on (`calendarCode` set), every save carries the
// dated items the Calendar view shows, so the server's .ics route only
// formats them and never re-derives a date (backend/app/routers/calendar_feed.py).
// Feed off: the list is dropped from the saved plan.
export function calendarFeedItems(event, now) {
  const { items } = calendarItems(event, now);
  const alerts = stepAlerts(items, event, now);
  return items
    .filter((it) => !it.done && it.kind !== 'sent' && it.kind !== 'call')
    .map((it) => {
      const when = timedEntry(event || {}, it);
      const alert = when ? null : alerts.get(it.id);
      return { id: it.id, date: it.date, kind: it.kind, label: it.label,
        ...(when ? { start: when.start, ...(when.minutes ? { minutes: when.minutes } : {}) } : {}),
        ...(alert ? { alert } : {}) };
    });
}

/**
 * The plan as it should be saved: a plan with a date carries its open dated
 * items (owner, 11/29/2026, call 3). Two readers, one list: the feed serves it
 * only behind its private code, and the Monday "This week" note lists from it;
 * the server derives nothing. No date, no list.
 */
export function withCalendarFeed(data, now) {
  if (!data || typeof data !== 'object') return data;
  const { calendarDay, ...base } = data;
  if (!DAY(base.date)) {
    if (!('calendarFeed' in base)) return calendarDay ? base : data;
    const { calendarFeed: _drop, ...rest } = base;
    return rest;
  }
  try {
    const day = calendarDayItems(base);
    return { ...base, calendarFeed: calendarFeedItems(base, now), ...(day.length ? { calendarDay: day } : {}) };
  } catch { return data; }
}

// THE DAY'S TIMES, SUBSCRIBED (owner, 12/28/2026): the reminders file is a
// one-time copy, so a moved time left the old alert ringing. While the
// subscription is on, the same rows (dayReminders) ride the feed, each under a
// stable id, and a moved time moves them. Their own key: the Monday note reads
// calendarFeed and must not list the run of the day.
export function calendarDayItems(event) {
  if (isCalledOff(event)) return [];
  if (!String((event && event.calendarCode) || '').trim()) return [];
  return dayReminders(event).map((r) => ({ id: r.id, date: r.date, start: r.time, label: r.label, lead: REMIND_LEAD_MIN }));
}

// ─── THE DAY IN HER CALENDAR (owner, 11/26/2026: "Yes" to calendar reminders;
// "As rendered is fine") ─────────────────────────────────────────────────────
// Nothing reached her with the app closed on the day. These are the day's
// timed moments as calendar entries, each with its own alarm, so the phone's
// calendar reminds her: every timed step on the run, each booked vendor's
// arrival, and the guests' arrival (her own start time, never a suggested one).
// A reminder says what is DUE, never that it is late: the calendar cannot know
// whether the caterer came. That stays the app's alert. A step with no time has
// no reminder. Times are floating local, like the rest of this file.
const hm = (mins) => `${pad2(Math.floor(mins / 60))}:${pad2(mins % 60)}`;

/** Minutes before a day-of moment that its alert rings, unless she picks "At the time". */
export const REMIND_LEAD_MIN = 10;

/** @returns {Array<{id, date, time, label, detail?}>} in date and time order. label is the short title. */
/**
 * @param {Date} [now] when given, reminders at or before it are left out (owner,
 *   11/27/2026): a calendar entry for a step already done is noise. Compared in
 *   the phone's own zone, like the times themselves (they float: the host travels
 *   with the event).
 */
const NIGHT_BEFORE_MIN = 19 * 60;   // 7:00 PM the evening before
const parseDay = (iso) => new Date(iso + 'T12:00:00');

export function dayReminders(event, now) {
  const ev = event || {};
  const first = DAY(ev.date);
  if (!first) return [];
  const dayIso = (n) => localISO(plus(first, Math.max(0, (Number(n) || 1) - 1)));
  const out = [];
  let ros = [];
  try { ros = effectiveRos(ev) || []; } catch (_e) { ros = Array.isArray(ev.ros) ? ev.ros : []; }
  ros.forEach((r, i) => {
    // A job moved to the night before is reminded that evening; a row past midnight belongs to the next date.
    const m = r && r.nightBefore ? NIGHT_BEFORE_MIN : r && r.time ? parseMin(r.time) : null;
    if (m == null || !String(r.segment || '').trim()) return;
    const date = r.nightBefore ? localISO(plus(first, -1)) : localISO(plus(parseDay(dayIso(r.day)), Number(r.dayShift) || 0));
    out.push({ id: 'ros-' + (r.id || i), date, time: hm(m), label: stepTitle(r) || String(r.segment).trim(), detail: String(r.segment).trim() });
  });
  (Array.isArray(ev.vendors) ? ev.vendors : []).forEach((v) => {
    if (!v || !arrivalTimeOf(v) || !isVendorBooked(v)) return;
    const m = parseMin(v.arrivalTime);
    if (m == null) return;
    out.push({ id: 'vendor-' + v.id, date: dayIso(v.day), time: hm(m), label: (vendorDisplayName(v) || 'A vendor') + ' due' });
  });
  const at = eventStart(ev);
  if (at && !at.suggested && !out.some((x) => x.date === dayIso(1) && x.time === hm(at.mins) && /arriv|guest/i.test(x.label))) {
    out.push({ id: 'guests', date: dayIso(1), time: hm(at.mins), label: 'Guests arrive' });
  }
  const t = now instanceof Date && !Number.isNaN(now.getTime()) ? now.getTime() : null;
  const ahead = t == null ? out : out.filter((x) => {
    const [y, mo, d] = x.date.split('-').map(Number); const [h, mi] = x.time.split(':').map(Number);
    return new Date(y, mo - 1, d, h, mi).getTime() > t;
  });
  return ahead.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

/**
 * Where "Add N reminders" comes from (Wave 2 group D: every number says its
 * source): the run's timed steps, booked vendors' arrivals and the guests'
 * arrival, counted from dayReminders' rows by their ids. '' when there are none.
 */
export function dayRemindersSource(rows) {
  const list = Array.isArray(rows) ? rows : [];
  const n = (p) => list.filter((r) => r && String(r.id).startsWith(p)).length;
  const steps = n('ros-');
  const vendors = n('vendor-');
  const guests = list.some((r) => r && r.id === 'guests');
  const parts = [
    steps ? `${steps} timed step${steps === 1 ? '' : 's'} on your day` : '',
    vendors ? (vendors === 1 ? '1 booked vendor’s arrival' : `${vendors} booked vendors’ arrivals`) : '',
    guests ? 'when guests arrive' : '',
  ].filter(Boolean);
  if (!parts.length) return '';
  const said = parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] : parts[0];
  return 'From your plan: ' + said + '.';
}

/** The reminders as one calendar file. lead: minutes before (10) or 0 for at the time. */
export function dayRemindersIcs(event, opts, now) {
  const ev = event || {};
  const lead = Math.max(0, Number(opts && opts.lead) || 0);
  const name = String(ev.name || 'The event').trim();
  const stamp = new Date(now || Date.now()).toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//No Guesswork//Day Reminders//EN', 'CALSCALE:GREGORIAN'];
  for (const r of dayReminders(ev, now ? new Date(now) : undefined)) {
    lines.push('BEGIN:VEVENT',
      'UID:' + icsText(`${ev.id || 'event'}-${r.id}-${r.date}@ngw-day`),
      'DTSTAMP:' + stamp,
      'DTSTART:' + compact(r.date) + 'T' + r.time.replace(':', '') + '00',
      'SUMMARY:' + icsText(r.label),
      'DESCRIPTION:' + icsText(r.detail && r.detail !== r.label ? r.detail + '\n' + name : name),
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsText(r.label), 'TRIGGER:' + (lead ? `-PT${lead}M` : 'PT0M'), 'END:VALARM',
      'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
