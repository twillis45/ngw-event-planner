// ─── WHICH IN-PLACE EDITOR A BOARD CARD OPENS (six root causes, cause 1) ─────
//
// Moved out of HostShellV2's `wiredKind`, which chose the editor partly by
// words in the card's title: "dietary" or "allerg" anywhere put the allergy
// counter on the card (the Thanksgiving invite step, P0-2), "venue" or
// "location" the venue editor ("Pay the venue and caterer balances"), "rain
// backup" the rain editor, "catering count" and "final guest count" the count
// editors. And every step routed to the food plan got the who's-cooking editor
// ("Order the turkey", P1-2).
//
// Now the editor comes only from what the card DECLARES:
//   1. `a.editor` — the producer says which editor answers it;
//   2. a checklist step (`taskId`, `stepRowId`, or a route naming a task) —
//      its declared target's editor (lib/stepTarget), null when it has none;
//   3. otherwise the card's own domain and its route's focusField.
// Nothing here reads a title, a label or a CTA. Guard:
// src/lib/__tests__/everyStepDeclaresItsTarget.test.js.

import { vendorBalance } from './vendorMoney';
import { stepTargetKey, targetFor } from './stepTarget';
import { GUEST_COUNT_DECISION, getPlaybook, decisionRelevant } from './playbooks';
import { decisionIdentityFor } from './selectedAction';
import { resolveRoute } from './routeResolver';

const DOMAIN_EDITORS = { date: 'date', guests: 'guests', budget: 'budget', food: 'food', starttime: 'date', datetime: 'date', start: 'guests' };
const FIELD_EDITORS = {
  'rain-plan': 'rain', venue: 'venue', 'event-venue': 'venue',
  'event-date': 'date', 'event-start': 'date', 'guests-entry': 'guests',
  // `food-plan` names the food plan itself, not a row inside it (a step that
  // opens the list declares its own target and never reaches this table).
  'food-plan': 'food', 'hsp-budget': 'budget',
};

/** The checklist row a card stands for, by id (never by its title). */
export function stepRowIdOf(a) {
  if (!a) return null;
  return a.stepRowId || a.taskId || (a.route && a.route.taskId) || null;
}

/** The seating surface's raise ("N confirmed guests still need seats"): its job is who sits where, not how many are coming. */
export function isSeatingAsk(a) {
  return !!a && (a.surface === 'seating' || (a.route && a.route.tab === 'Seating' && a.domain === 'guests'));
}

/** The reply raise ("Nudge the N who haven't replied."): its job is the nudge, not the headcount. It declares the nudge on its route. */
export function isNudgeAsk(a) {
  return !!a && !!a.route && a.route.focusField === 'rsvp-nudge';
}

const decisionsOf = (event) => ((event && getPlaybook(event.type)) || {}).decisions || [];

/** The playbook's call that the menu page answers (`locksOnMenu`), or null. */
export function menuCallOf(event) {
  return decisionsOf(event).find((d) => d && d.locksOnMenu && decisionRelevant(event, d)) || null;
}

/** landingFor(route, event) → resolveRoute, except that Calls on the menu call is the menu page, where its lock key is. */
export function landingFor(route, event) {
  const r = resolveRoute(route);
  const call = r && r.kind === 'decisions' && r.focus != null ? menuCallOf(event) : null;
  return call && call.id === r.focus ? { kind: 'menu-lock', focus: null } : r;
}

// A CALL WITH NO OPTIONS HAS NO FOOD EDITOR (owner, 1/1/2027): that editor asks another call (help, sourcing), so its answer stood under this
// one's name. The call is named by the action's decision identity, or a board row's own id.
function isOptionlessCall(a, event) {
  const id = (decisionIdentityFor(a) || {}).decisionId || a.id;
  return decisionsOf(event).some((d) => d && d.id === id && !(d.options || []).length);
}

/** editorKindFor(action, event) → the in-place editor kind, or null. */
export function editorKindFor(a, event) {
  const kind = a ? declaredEditorOf(a, event) : null;
  return kind === 'food' && isOptionlessCall(a, event) ? null : kind;
}

function declaredEditorOf(a, event) {
  // THE SEATING RAISE IS NOT A HEADCOUNT (owner 12/15/2026, "no dead ends"). Its domain is 'guests', and DOMAIN_EDITORS gave every
  // guests ask the headcount stepper, so "Seat your guests." sat over a stepper and chips with no key to Seats. It has no editor:
  // its door is the route (Seating), the same lit key every routed ask wears.
  if (isSeatingAsk(a)) return null;
  // THE REPLY RAISE IS NOT A HEADCOUNT EITHER (audit R3, F-R3-1): same cause, same fix. Its door is the route (the nudge).
  if (isNudgeAsk(a)) return null;
  // THE FINAL COUNT ON A ROSTER IS LOCKED, NOT TYPED (owner 12/24/2026): on a guest list the roster is the count, so the stepper cannot close
  // "Confirm final guest count"; its editor is the lock, with the yeses and the number planned (the Guests page's own). By the record the ask
  // DECLARES (its decision identity, `decision:guestCount`), never its words; every other guests ask keeps the headcount editor.
  if ((decisionIdentityFor(a) || {}).decisionId === GUEST_COUNT_DECISION && event && event.guestMode === 'list' && ((event.guests || []).length > 0)) return 'lockcount';
  if (typeof a.editor === 'string' && a.editor) return a.editor;
  const rid = stepRowIdOf(a);
  const key = rid ? stepTargetKey(event, { id: rid }) : null;
  if (rid && key !== null) {
    const t = targetFor(key, event);
    return (t && t.editor) || null;
  }
  // A step with no declared target (one the host wrote) has no editor.
  if (rid && event && Array.isArray(event.timeline) && event.timeline.some((t) => t && t.id === rid)) return null;
  if (rid && String(rid).startsWith('pbt-')) return null;
  const f = String((a.route && a.route.focusField) || '');
  if (f.startsWith('fp-diet')) return 'diet';
  if (f.startsWith('fp-allergy')) return 'allergy';
  if (DOMAIN_EDITORS[a.domain]) return DOMAIN_EDITORS[a.domain];
  return FIELD_EDITORS[f] || null;
}

// ── A BALANCE THAT IS DUE (the "Mark as paid" card) ───────────────────────────
// Was `/^send payment to/i.test(a.title)`. The payment raisers declare the
// vendor's payment section on the route; the vendor record says the balance is
// open. Both are data.
export function isBalanceDueAction(a, event) {
  const r = a && a.route;
  if (!r || r.vendorSection !== 'payment' || !r.vendorId) return false;
  const v = ((event && event.vendors) || []).find((x) => x && x.id === r.vendorId);
  return !!(v && v.payDueDate && vendorBalance(v) > 0);
}
