// ─── SELECT MANY GUESTS, THEN MARK, NUDGE OR REMOVE (owner 12/17/2026, slice 3) ───────────────────────────────
// The pure half of the Guests list's multi-select. The page keeps a list of ids; this file says what of it counts, builds the ONE
// patch a bulk action writes (so patchEvent's one Undo undoes the whole action), and says it in host words.
//   * The selection is always trimmed to what the list shows: a name that a filter, Find or a closed group hides is not selected.
//   * A bulk mark writes ONLY guests[i].rsvp. It adds no field and no "marked by you" basis: that is a later row (P0-2), and
//     writing one here would put a second claim next to the reply.
//   * A bulk remove is one patch, like the one-guest Remove, with its Undo. Nobody is told.
//   * Nudge: the recipients are lib/replyNudge's (nudgeRecipients with a list of ids, the 3-day rule kept). Selecting sends nothing.
// Pure. No clock but replyNudge's own; no network.
import { rsvpState, rsvpHasResponded } from './rsvp';
import { guestTally, reachedPatch } from './guestTally';
import { kidsCountAfterRoster } from './kidsCountAfterRoster';
import { nudgeRecipients, nudgedRecently, NUDGE_GAP_DAYS } from './replyNudge';

const REPLY_VALUES = ['Yes', 'Maybe', 'No', ''];
const MARK_WORD = { Yes: 'coming', Maybe: 'maybe', No: 'can’t make it', '': 'no reply' };
export const markWord = (value) => MARK_WORD[value];

/** The ids that are both selected and shown, in the order shown. */
export function trimSelection(selected, shownIds) {
  const on = new Set(Array.isArray(selected) ? selected : []);
  return (shownIds || []).filter((id) => on.has(id));
}

/** One name tapped: in when out, out when in. */
export const toggleId = (selected, id) => {
  const list = Array.isArray(selected) ? selected : [];
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
};

/** 'none' | 'some' | 'all' of what is shown (the "Select all N" row). */
export function selectAllState(selected, shownIds) {
  const n = trimSelection(selected, shownIds).length;
  return !n ? 'none' : n === (shownIds || []).length ? 'all' : 'some';
}

/** What "Select all N" does: everything shown, or, when everything shown is already selected, nothing. */
export const selectAllIds = (selected, shownIds) => (selectAllState(selected, shownIds) === 'all' ? [] : [...(shownIds || [])]);

const idSet = (ids) => new Set(Array.isArray(ids) ? ids : []);

/**
 * Mark every selected guest with one reply. ONE patch: { guests } only, every guest's other fields untouched. `value` is
 * 'Yes' | 'Maybe' | 'No' | '' (no reply), the values rsvpEdit writes. Null when there is nothing to write.
 */
export function bulkMarkEdit(event, ids, value) {
  if (!REPLY_VALUES.includes(value)) return null;
  const on = idSet(ids);
  const all = Array.isArray(event && event.guests) ? event.guests : [];
  const hit = all.filter((g) => g && on.has(g.id)).length;
  if (!hit) return null;
  const gs = all.map((g) => (g && on.has(g.id) ? { ...g, rsvp: value } : g));
  const t = guestTally({ ...event, guests: gs });
  // The tile's own number (people, guestTally), so the line and the tile can never disagree.
  const now = value === 'Yes' ? t.coming + ' are coming now.' : value === 'Maybe' ? t.maybe + ' are maybe now.' : value === 'No' ? t.cantMakeIt + ' can’t make it now.' : t.notReplied + ' have no reply now.';
  return { patch: { guests: gs }, msg: 'You marked ' + hit + ' as ' + MARK_WORD[value] + '. ' + now + ' Nothing was sent.' };
}

/** Take every selected guest off the list in one patch (the kids count follows the roster, as the one-guest Remove does). */
export function bulkRemoveEdit(event, ids) {
  const on = idSet(ids);
  const all = Array.isArray(event && event.guests) ? event.guests : [];
  const gs = all.filter((g) => !(g && on.has(g.id)));
  const n = all.length - gs.length;
  if (!n) return null;
  return { patch: { guests: gs, kidsCount: kidsCountAfterRoster(event, gs), ...reachedPatch(event, gs) }, msg: 'Removed ' + n + (n === 1 ? ' guest' : ' guests') + '. Nobody was told.' };
}

/**
 * Who a nudge of the selected guests reaches, and why each of the others is left out. `reach` is how many (the lit key's number);
 * the rest are names for the line under it. Nothing is sent by asking.
 */
export function bulkNudgeFor(event, ids, now) {
  const on = idSet(ids);
  const out = { reach: 0, reachIds: [], noReach: [], recent: [], answered: [], notInvited: [] };
  if (!on.size) return out;
  const r = nudgeRecipients(event, now, { only: [...on] });
  out.reachIds = [...r.email, ...r.text].map((g) => g.id);
  out.reach = out.reachIds.length;
  const nameOf = (g) => String((g && g.name) || '').trim() || 'A guest';
  const unreachable = new Set(r.unreachable.map((g) => g.id));
  for (const g of Array.isArray(event && event.guests) ? event.guests : []) {
    if (!g || !on.has(g.id) || out.reachIds.includes(g.id)) continue;
    if (unreachable.has(g.id)) out.noReach.push(nameOf(g));
    else if (rsvpHasResponded(g) || rsvpState(g) !== 'pending') out.answered.push(nameOf(g));
    else if (nudgedRecently(g, now)) out.recent.push(nameOf(g));
    else out.notInvited.push(nameOf(g));
  }
  return out;
}

const list = (names) => (names.length <= 3 ? (names.length === 1 ? names[0] : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1])
  : names.slice(0, 2).join(', ') + ' and ' + (names.length - 2) + ' more');

/** "Noah Lund and Zoe Tan": who is selected, said as the nudge line says names (two, then "and N more"). The tablet's selection panel reads it. */
export const namesLine = list;

/** The names of the selected guests, in the order the list shows them. */
export function selectedNames(guests, ids) {
  const on = idSet(ids);
  return (Array.isArray(guests) ? guests : []).filter((g) => g && on.has(g.id)).map((g) => String(g.name || '').trim() || 'A guest');
}

/** The line under the nudge key. Names, never a guessed pronoun; always ends by saying selecting sends nothing. */
export function nudgeLine(n) {
  const bits = [];
  if (n.noReach.length) bits.push(list(n.noReach) + (n.noReach.length === 1 ? ' has' : ' have') + ' no phone or email, so they won’t get the nudge.');
  if (n.recent.length) bits.push(list(n.recent) + (n.recent.length === 1 ? ' was' : ' were') + ' nudged in the last ' + NUDGE_GAP_DAYS + ' days.');
  bits.push('Selecting sends nothing.');
  return bits.join(' ');
}
