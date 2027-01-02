// ─── ONE PLAN LIST (owner, 12/15/2026: "the menu that doesn't match") ─────────────────────────────────────────────────────────
// The Your plan page, the sidebar's "Your plan" tiles (every view the rail is up on) and the phone's Your plan tab are ONE list.
// This is where its order, its group structure, its labels and its one-word keys are decided; each renderer only draws what it
// is handed. Before this, the page walked sectionGroups() itself and the rail walked it again, with its own `.split(' & ')[0]`
// on the key ("Space & helpers" -> "Space") and CSS that hid every group after the first, so Risks, Messages, Split and More
// were missing from the rail. See docs/audits/2026-12-15_ONE_PLAN_LIST.md.
import { keyWord } from './neuMode.js';
import { STATUS } from './statusLegend.js';
import { PASS_DOOR, SIDEBAR_DOORS } from './planDoorIds.js';

/** What a plan door's marks mean, in the order the rail's legend and the page's subtitle say them. Each is read from code, not guessed:
 *  `here` is the selected tile: a 3px left bar in --neu-c-bar, and the label and icon in the accent ink (the open part; with none open, the tile
 *  the Next step lands on). `next` is the tile the Next step's ask lands on (heroDoorId below), a small "Next" tag, never a bar or an underline.
 *  `now`, `open` and `done` are sectionRowStatus (partPathFor.js): Needs you when the board's question is about it, Open while any part is not
 *  handled yet, Done when every part is (a green dot; the tile is raised like the rest, only the selected tile is carved). The lights are painted from the status tokens (neu-states.css), never from this file.
 *  The next-up tile keeps its own look today (lifted, bold, the blue line under it: owner 12/15 10:22, "they don't clash"). ONE FLAG: PLAN_NEXT_MARK (default false) swaps that look for a quiet "Next" tag, no lip, no lift. */
export const PLAN_NEXT_MARK = false;
export const PLAN_STATES = [
  { state: 'here', color: 'blue bar', word: 'This one' },
  { state: 'next', status: STATUS.next.key, color: PLAN_NEXT_MARK ? 'Next tag' : 'blue line', word: STATUS.next.word, note: STATUS.next.note },
  { state: 'now', status: STATUS.needs.key, color: STATUS.needs.color, word: STATUS.needs.word },
  { state: 'open', status: STATUS.open.key, color: STATUS.open.color, word: STATUS.open.word, note: STATUS.open.note },
  { state: 'done', status: STATUS.done.key, color: STATUS.done.color, word: STATUS.done.word, note: STATUS.done.note },
];
const entryText = (s) => s.word + (s.note ? ', ' + s.note : '');
/** The legend entry's words, "Done" or "Next, what the plan does next". */
export const planLegendWords = (s) => entryText(s);
/** The page's key, ONE tight line of the STATUS words, in the order the tiles' marks are explained: "Next · Needs you · Open · Done". Each word is STATUS's own
 *  and wears its dot (planLegendEntries: the dot is the status's color, so no color is said in words). It was "blue bar = this one · blue line = Next · amber =
 *  needs you · ...": 486px at 12px, two lines in the 338px column beside the rail at 1180 (independent re-score 12/15/2026, `thePlanLegendIsOneLine`).
 *  The selected tile's bar is not a status and is explained by the tile itself (the rail's longer key still names it). The notes stay on the line's title. */
export const planLegendEntries = () => PLAN_STATES.filter((s) => s.state !== 'here').map((s) => ({ state: s.state, status: s.status, word: s.word }));
/** The same key with its notes, for the line's title. */
export const planLegendFull = () => PLAN_STATES.map((s) => s.color + ' = ' + entryText(s)).join(' · ');

// THE DOORS THEMSELVES, ONCE: the directory's rows plus "Feeling stuck?" right after Ask (the phone's tabs had no other way in; the owner kept the
// key, 12/27/2026). The Pass is already a row. The page, its plate and the All-sections sheet draw what this returns; none adds a door of its own.
export const planGroups = (groups) => groups.map((g) => ({ ...g, rows: g.rows.flatMap((r) => (r.k === 'ask' ? [r, { k: 'help', label: 'Feeling stuck?', sub: 'Where you stand, and the next move', _help: true }] : [r])) }));

/**
 * @param groups   sectionGroups() output (the one directory)
 * @param loose    the ledger's parts that have no section (Date, ...), shown first in the first group
 * @param labelOf  (partId) => the part's full label for this event
 * @param keyLabelOf (partId) => the label the key word is made from
 * @param collapseExtras  true on a narrow layout (phone, upright iPad): the extras (the "More" group) are behind ONE tile at the END of the list,
 *                        "More" closed and "Fewer" open. False where every door fits (the sidebar layouts, 1180 and up): all doors, no More tile.
 * @param extrasOpen      the narrow layout's More is open
 * @param besideSidebar   the Your plan page beside the sidebar (1024 and up): a door the sidebar already has is not drawn, and the Pass is the
 *                        More group's own door. The rail's tiles set it too (the rail is the sidebar); narrow layouts leave it off.
 * @param passNeeded      this event needs the One-Event Pass (owner 1/2/2027): its door is `wide`, the More group's last, closes its row
 *                        (`others` = the doors beside it), and stays in view while More is closed, as a row of its own.
 * @param headerSettings  the page's own header carries the Settings gear (the phone's tabs), so Settings is not a door too (owner 12/28/2026)
 * @returns [{ title, heading, extra, doors }] where a door is { id, kind: 'part'|'section'|'help'|'pass'|'more', k, label, key, part?, row? }
 */
export function planDoorGroups({ groups, loose = [], labelOf, keyLabelOf, collapseExtras = false, extrasOpen = false, besideSidebar = false, headerSettings = false, passNeeded = false }) {
  const out = planGroups(groups).map((g, gi) => {
    // The Pass is a door of the More group on every layout (owner 1/2/2027; it replaces the 12/26 row of its own on narrow layouts).
    const rows = g.rows.filter((r) => !(besideSidebar && SIDEBAR_DOORS.includes(r.k)) && !(headerSettings && r.k === 'settings'));
    const sectionDoors = rows.map((r) => ({ id: r.k, kind: r._help ? 'help' : r.k === PASS_DOOR ? 'pass' : 'section', k: r.k, label: r.label, key: keyWord(r.label), row: r, ...(r.k === PASS_DOOR && passNeeded ? { wide: true, others: rows.length - 1 } : {}) }));
    sectionDoors.sort((a, b) => !!a.wide - !!b.wide);   // stable: only the wide Pass moves, to the end
    const partDoors = gi === 0 ? loose.map((p) => ({ id: 'part:' + p.id, kind: 'part', k: 'part:' + p.id, label: labelOf(p.id), key: keyWord(keyLabelOf(p.id)), part: p })) : [];
    return { title: g.title, heading: g.title === 'Your plan' ? 'Sections' : g.title, extra: g.title === 'More', doors: [...partDoors, ...sectionDoors] };
  }).filter((g) => g.doors.length);
  if (!collapseExtras) return out;
  const hasExtras = out.some((g) => g.extra);
  const kept = out.filter((g) => !g.extra || extrasOpen);
  const pass = extrasOpen ? null : out.flatMap((g) => g.doors).find((d) => d.wide);
  if (pass) kept.push({ title: '__pass', heading: null, doors: [{ ...pass, others: 0 }] });
  return hasExtras ? [...kept, { title: '__more', heading: null, tail: true, doors: [{ id: 'more', kind: 'more', k: 'more', label: extrasOpen ? 'Fewer' : 'More', key: extrasOpen ? 'Fewer' : 'More' }] }] : kept;
}

// ─── WHICH TILE IS THE NEXT STEP'S? (owner 12/15/2026: "the Next step is Seat your guests and Your plan points to Venue") ────────
// The Next step's ask (queue[0], what the hero says) decides. resolveRoute(queue[0].route) says where its button lands; this maps that
// landing to a door of the one list. Before this, Your plan marked the first not-done section in its own order (nextOpenSection), a second
// opinion that disagreed with the hero whenever the queue ranked something other than the first open section.
// Landings with no tile (a draft, the celebration, the sweep, a stage, an unroutable ask) map to nothing: no tile is marked next, and the
// page says so, rather than pointing at an unrelated part.
const LANDING_DOOR = { seating: 'seating', budget: 'budget', guests: 'guests', vendors: 'vendors', food: 'food', bringing: 'food', rain: 'rain', crabs: 'crabs',
  ground: 'ground', air: 'air', costshare: 'costshare', split: 'split', lodging: 'lodging', days: 'days', decisions: 'decisions', risks: 'risks', messages: 'messages',
  meaning: 'meaning', tasks: 'tasks', space: 'space', helpers: 'helpers', venue: 'venue', 'about-place': 'venue' };
export function heroDoorId(res, doorIds) {
  if (!res) return null;
  let id = LANDING_DOOR[res.kind] || null;
  if (res.kind === 'date' || (res.kind === 'stage:plan' && /date/i.test(String(res.anchor || '')))) id = doorIds.find((d) => d === 'part:datetime' || d === 'part:date') || null;
  else if (res.kind === 'stage:plan' && /venue/i.test(String(res.anchor || ''))) id = 'venue';
  return id && doorIds.includes(id) ? id : null;
}
