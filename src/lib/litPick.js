import { daysUntil, getToday, localISO } from './dates';
import { proposedSnoozeUntil } from './snooze';
// ─── THE LIT KEY OF A CHOICES HERO, AND THE HOLD A TAP ON IT WRITES ──────────
//
// Owner rulings 12/24/2026: "App is supposed to make a pick, so next should
// show lit on choices." — and, when the host does not know a fact yet, the lit
// key is the SAFE PLAN for now ("Plan on a caterer"), or "Not sure yet" when
// no plan is safe, with the question kept open. A call's lit key is exactly
// one of three things, said by ONE reader (this file):
//   pick      the option the plan proposes, with its stated basis (nd.proposed)
//   meanwhile a plan for now, because only the host knows the fact (nd.meanwhile)
//   hold      "Not sure yet": no plan is safe, so the call waits, still open
//
// A HOLD IS NOT AN ANSWER. decisionAnswered (playbooks/index.js) reads anything
// stored in foodChoices as ANSWERED, so a hold lives in its own field,
// event.callHolds, and an answer outranks it. The engine keeps running on its
// assumption (choicePickFor), the call leaves Next step, and it stays on the
// board: Your plan still lists it as not answered.
//
// Reads the clock only through lib/dates and lib/snooze, like every other comeback.

// WORDING — Opus final, 12/24/2026 (STANDARDS 12).
export const NOT_SURE_YET = 'Not sure yet';
// The receipt of a "Not sure yet" tap (a plan-for-now says its own: meanwhile.done).
export const HELD_RECEIPT = 'Still open in Calls to make';
export const HELD_IN_FOOD = 'Still open in Food';
// A foundational blocker (Ceremony Timing, …) is in neither Calls to make nor Food: it comes back in Next step.
export const HELD_LATER = 'We\u2019ll ask again later';
// Your plan's line under a call on hold, and the caterer step's reminder that the question is still open.
export const NOT_ANSWERED_YET = 'You weren\u2019t sure yet.';
export const checkBeforeBooking = (name) => `Check with ${name} before you book.`;

/** The lit key of a NormalizedDecision, or null when it has none (answered, or no options). */
export function litPickFor(nd) {
  if (!nd || !Array.isArray(nd.options) || !nd.options.length || nd.selected != null) return null;
  // A diets list with something on it is not "Not sure yet" (1/2/2027): she has said.
  if (nd.id === 'dietary' && nd.picked && nd.picked.length) return null;
  const proposed = nd.proposed ? nd.options.find((o) => o && o.value === nd.proposed.value) : null;
  if (proposed) return { kind: 'pick', value: proposed.value, label: proposed.label, why: nd.proposed.why || null };
  const m = nd.meanwhile;
  if (m && m.label) return { kind: 'meanwhile', label: m.label, why: m.why || null, done: m.done || m.label, runsOn: m.runsOn || null };
  // The generic food question has no row in Calls to make: its receipt says where it IS (Opus round 2, F2; heldReceiptFor).
  return { kind: 'hold', label: NOT_SURE_YET, why: null, done: heldReceiptFor(nd.id) };
}

/** What a "Not sure yet" tap says, by the call it holds (one place, so every hold key says where the question went). */
export const heldReceiptFor = (id, { callsRow } = {}) => (id === 'phase:food' ? HELD_IN_FOOD : (/^blocker:/.test(String(id)) || callsRow === false) ? HELD_LATER : HELD_RECEIPT);

/** Would a hold on this call come back while the call can still be asked? A hold that returns on or after the event day hides the call for good
 *  (Opus review 12/24/2026): the comeback must fall BEFORE the event day. An event with no date has no such limit. */
export function holdComesBack(event, leadDays) {
  const toEvent = daysUntil(event && event.date);
  if (toEvent == null) return true;
  const toBack = daysUntil(comebackFor(event, leadDays));
  return toBack != null && toBack < toEvent;
}

const holdsOf = (event) => ((event && event.callHolds && typeof event.callHolds === 'object') ? event.callHolds : {});

// A HOLD COMES BACK (Opus review 12/24/2026; lib/snooze.js exists for the same reason): it stores the
// day the call returns to Next step, never a bare flag. The day is snooze's own proposal (half the
// runway); a call whose window already closed, or an event with no date, comes back tomorrow.
function comebackFor(event, leadDays) {
  // The call's own window (leadDays, T-N): a call already late has no day left in it, so snooze
  // refuses (null) and the hold comes back tomorrow, never months out (Opus round 2, F1).
  const proposed = proposedSnoozeUntil(event, Number.isFinite(leadDays) ? { leadDays } : {});
  if (proposed) return proposed;
  const t = getToday(); t.setDate(t.getDate() + 1);
  return localISO(t);
}

/** Is this call on hold today? An answer outranks a hold, and a hold lapses on its comeback day. */
export function isHeld(event, id, now) {
  if (!event || !id) return false;
  const until = holdsOf(event)[id];
  if (typeof until !== 'string' || !until) return false; // an older bare `true` carries no day: it does not hide a call
  const a = (event.foodChoices && typeof event.foodChoices === 'object') ? event.foodChoices[id] : null;
  if (a != null && a !== '') return false;
  const d = daysUntil(until, now);
  return d != null && d > 0;
}

/** The day a held call comes back, or null. */
export function heldUntil(event, id) {
  const until = holdsOf(event)[id];
  return typeof until === 'string' && until ? until : null;
}

/** The event patch that puts a call on hold (on) or takes it off (Undo). Never touches foodChoices. */
export function holdPatch(event, id, on, leadDays) {
  const next = { ...holdsOf(event) };
  if (on) next[id] = comebackFor(event, leadDays); else delete next[id];
  return { callHolds: next };
}

/** The queue's actions less the ones the host put on hold today (a pseudo-action's id is the call's own id). */
export const unheldActions = (actions, event) => (actions || []).filter((a) => !(a && isHeld(event, a.id)));

// ─── THE LIT KEY OF AN INPUT ASK (owner rulings 12/24/2026, "Next step can be an input") ──────────────────
// "Every Next step has one lit key, and it commits the answer: it names our pick or her entry, waits with
// its reason printed when it has neither, and is never a guess about a fact only she knows." The count asks
// read ONE rule here: the lit key sets the confirmed yeses; with no yes yet, the number planned around.
// WORDING — proposed 12/24/2026 for the Opus wording review (STANDARDS 12); not final until it signs off.
export const LOCK_COUNT_WAITING = 'Lock the count';
export const LOCK_COUNT_WHY = 'Pick or type a number first.';
// WORDING — proposed 12/24/2026 (coordinator, Opus review round 2): the start-time key waits while the only proposal is the rule of thumb.
export const CATERING_COUNT_SET = (n) => 'Catering count set at ' + n + '. Let your caterer know.';
export const START_TIME_WAITING = 'Set the start time';
export const START_TIME_WHY = 'Pick a time first.';
// WORDING — proposed 12/24/2026 (coordinator, Opus review round 3). A time the app wrote itself (not her word, not a sunset) is a guess about a fact only she knows.
export const START_TIME_GUESS_WHY = (time) => time + ' is our guess. Pick yours, or tap Yes.';
// Within a day of the event no hold can come back, so the kind of place and the allergies cannot be put off: the lit key waits for her answer.
export const SET_THE_PLACE = 'Set the place';
export const SET_THE_PLACE_WHY = 'Pick one above.';
// WORDING — proposed 12/24/2026 (Opus review round 3, P2-a): the caterer's drift sentence at zero replies (the 0 is the yeses, not her count); composed as "Nobody has said yes yet, but the caterer is set for 30." because the hero shows the first sentence.
export const NO_YESES_YET = 'Nobody has said yes yet';
export const NOTE_THE_ALLERGIES = 'Note the allergies';
export const NOTE_THE_ALLERGIES_WHY = 'Ask your guests first. If nobody has one, tap below.';
/** Whether the start time on the event is grounded (a real sunset or her own bucket) or only our rule of thumb. */
export const START_TIME_GROUNDED_BASES = ['daylight', 'daylight-in-bucket', 'bucket'];
export const startTimeIsGrounded = (event) => START_TIME_GROUNDED_BASES.includes((event || {}).startTimeBasis);
/** Which count a count ask lights: 'yes' (the confirmed yeses, or her own number in headcount mode), else 'planned' when the planned number is HERS (a locked count or a count she
 *  typed), else 'list' (the planned number is the app's own typical, so the safe key is "Check the list first"), else null (no number at all). */
export const litCountFor = (yes, planned, plannedIsHers = true) => ((Number(yes) || 0) > 0 ? 'yes' : (Number(planned) || 0) > 0 ? (plannedIsHers ? 'planned' : 'list') : null);
/** The ONE pick for a count ask that has replies to read (Opus review round 3, 12/24/2026): the covered number lights as 'yes' only when it is a fact she gave us (guests replied "confirmed", or the number is
 *  her own); otherwise it is our own number and the lit key is the safe one ('planned' if the planned number is hers, else 'list'). */
export const litCountPick = (yes, planned, { replied = false, hers = true } = {}) => (((Number(yes) || 0) > 0 && (replied || hers)) ? 'yes' : litCountFor(0, planned, hers));
/** What the covered number is called on its key: "confirmed yeses" only when guests replied, "your count" when it is hers, else "as planned". */
export const countYesWords = ({ replied = false, hers = true } = {}) => (replied ? 'confirmed yeses' : hers ? 'your count' : 'as planned');
