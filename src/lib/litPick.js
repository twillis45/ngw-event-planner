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
// PURE: no I/O, no clock, no storage.

// WORDING — OPUS-REVIEW (STANDARDS 12): host-visible, drafted 12/24/2026.
export const NOT_SURE_YET = 'Not sure yet';
// The receipt of a "Not sure yet" tap (a plan-for-now says its own: meanwhile.done).
export const HELD_RECEIPT = 'Held for now';
// Your plan's line under a call on hold, and the caterer step's reminder that the question is still open.
export const NOT_ANSWERED_YET = 'Not answered yet.';
export const checkBeforeBooking = (name) => `Check with ${name} before you book.`;

/** The lit key of a NormalizedDecision, or null when it has none (answered, or no options). */
export function litPickFor(nd) {
  if (!nd || !Array.isArray(nd.options) || !nd.options.length || nd.selected != null) return null;
  const proposed = nd.proposed ? nd.options.find((o) => o && o.value === nd.proposed.value) : null;
  if (proposed) return { kind: 'pick', value: proposed.value, label: proposed.label, why: nd.proposed.why || null };
  const m = nd.meanwhile;
  if (m && m.label) return { kind: 'meanwhile', label: m.label, why: m.why || null, done: m.done || m.label, runsOn: m.runsOn || null };
  return { kind: 'hold', label: NOT_SURE_YET, why: null, done: HELD_RECEIPT };
}

const holdsOf = (event) => ((event && event.callHolds && typeof event.callHolds === 'object') ? event.callHolds : {});

/** Is this call on hold? An answer outranks a hold (foodChoices is where answers live). */
export function isHeld(event, id) {
  if (!event || !id || !holdsOf(event)[id]) return false;
  const a = (event.foodChoices && typeof event.foodChoices === 'object') ? event.foodChoices[id] : null;
  return a == null || a === '';
}

/** The event patch that puts a call on hold (on) or takes it off (Undo). Never touches foodChoices. */
export function holdPatch(event, id, on) {
  const next = { ...holdsOf(event) };
  if (on) next[id] = true; else delete next[id];
  return { callHolds: next };
}
