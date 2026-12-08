// ─── THE PARTS' NAMES, READ FROM THE ONE LIST (owner, 12/6/2026) ─────────────
// A spec that opens or checks a part names it by this list, not by retyping the
// word: the screen has to match the list, and a rename is one line in
// src/lib/sectionDirectory.js. Never write a part's name as a literal here.
import { SECTION_LABELS, SECTION_SUBS, PART_LABELS } from '../../src/lib/sectionDirectory.js';

export const PART_NAME = SECTION_LABELS;
export const SUBS = SECTION_SUBS;
export { PART_LABELS };

/** A name as a regular expression, for getByRole/hasText matching. It stops at a
 *  lowercase letter ("Foods" is not "Food") but not at a capital: a row's text
 *  is its name and its subtitle with nothing between ("FoodMenu, drinks…"), so
 *  a \b after the name would never match the very row it names. */
export const nameRe = (name, { start = false, end = false } = {}) =>
  new RegExp((start ? '^' : '') + String(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + (end ? '$' : '(?![a-z])'));
