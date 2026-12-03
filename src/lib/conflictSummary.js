// ─── WHAT'S DIFFERENT, BEFORE SHE CHOOSES (owner's iPad, 12/3/2026) ───────────
// When this plan was changed on another device, the choice says which parts of
// the plan differ between her copy and the other device's, in her words: a
// field-level summary, not a diff. What each device recomputes for itself
// (planCompare RECOMPUTED) is never a part.
import { RECOMPUTED, canon } from './planCompare';

// Parts in the order she reads them; a field in none of them is "other details".
const PARTS = [
  ['the name', ['name']],
  ['the guest list', ['guests', 'guestEstimate', 'guestMode', 'guestTold']],
  ['the date and time', ['date', 'startTime', 'endTime', 'startTimeSource', 'rsvpDeadline']],
  ['the place', ['venue', 'venueKind', 'venueAddress', 'venueCity', 'venueState', 'venueConfirmed']],
  ['the invite', ['inviteMessageDraft', 'inviteStyle', 'invitesSentAt', 'invitesSentVia', 'invitesSentMessage']],
  ['the food', ['foodChoices', 'foodGot', 'foodAdd', 'foodSkip', 'foodOwner', 'menu']],
  ['the budget', ['budget', 'totalBudget']],
  ['who you’re hiring', ['vendors']],
  ['the checklist', ['timeline']],
];

const same = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));

/** The parts of the plan that differ between two copies, in reading order. */
export function whatDiffers(mine, theirs) {
  if (!mine || !theirs || typeof mine !== 'object' || typeof theirs !== 'object') return [];
  const keys = new Set([...Object.keys(mine), ...Object.keys(theirs)].filter((k) => !RECOMPUTED.includes(k)));
  const changed = [...keys].filter((k) => !same(mine[k], theirs[k]));
  const named = new Set(PARTS.flatMap(([, ks]) => ks));
  const out = PARTS.filter(([, ks]) => ks.some((k) => changed.includes(k))).map(([label]) => label);
  if (changed.some((k) => !named.has(k))) out.push('other details');
  return out;
}

/** "What's different: the guest list, and the date and time." or null when nothing (or nothing to compare). */
export function whatDiffersLine(mine, theirs) {
  const parts = whatDiffers(mine, theirs);
  if (!parts.length) return null;
  const list = parts.length === 1 ? parts[0] : parts.slice(0, -1).join(', ') + ', and ' + parts[parts.length - 1];
  return 'What’s different: ' + list + '.';
}
