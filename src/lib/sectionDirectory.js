// ─── sectionDirectory — the ONE named door list, for every viewport ──────────
//
// EXTRACTED 2026-08-07 from HostShellV2.jsx (the `sections` sheet, ~:12768).
// The list itself is unchanged; what changed is WHERE IT LIVES.
//
// WHY EXTRACT IT. VIEWPORT_PORT_RULING step 3 calls for a persistent section
// rail at tablet-land and above — the structure six of six leaders converge on.
// A rail needs the same rows the Sections sheet renders. Rebuilding that list
// beside the sheet would create a second nav that drifts from the first: add a
// door to one, forget the other, and the app quietly has two answers to "what
// is in my plan". 01_PRODUCT_ARCHITECTURE_GUARDRAILS calls that out by name
// (Duplicate Surface Rule), and the sheet's own comment already claims to be
// "the guaranteed, labeled door to EVERY surface" — a claim only one list can
// keep.
//
// So the rail is not a new surface. It is the SAME directory, projected at a
// viewport where it can stay on screen. The sheet keeps rendering it below
// 1024; the rail renders it above. Both call this function.
//
// PURE AND INJECTED. Every input is plain data the shell already computes
// (`event`, `travel`, `crab`, `outdoor`), so this is testable without a render
// — the same reason responsiveSurface.js is a function rather than an inline
// condition. Layout and nav policy scattered through a 16k-line JSX file cannot
// be pinned by a test, and the failure mode is silent.

import { isCalledOff } from './offState';
import { BRAND } from './brand';
import { moneyDatesFor } from './moneyDates';
import { spanNights } from './dates';
import { formatPassPrice, PASS_PRICE_CENTS } from './passPrice';
import { isPairEvent } from './playbooks';
import { stayWords } from './stayWords';
import { FOOD_LABEL } from './foodWords';
import { guestsAsked } from './invitesOut';

/**
 * sectionGroups({ event, travel, crab, outdoor }) -> [{ title, rows: [{k, label, sub}] }]
 *
 * `k` is the sheet kind the row routes to. The CALLER owns routing — `lodging`
 * goes through the cockpit and `ask` resets its input, and those are shell
 * concerns, deliberately not encoded here.
 *
 * The CORE EIGHT always have a door, on-track or not. That is the whole point of
 * the directory: before it existed, checklist / decisions / vendors and the rest
 * had no visible entry when the event was calm. Conditional groups
 * (travel / crab / cost-share / rain) appear only when the event actually has
 * them, because a door to an empty surface would be its own kind of lie.
 */
// ─── THE DOOR THAT STILL CARRIED THE OLD NAME ───────────────────────────────
// This read 'Ask the Boss' until 2026-09-23 — a leftover from Event Boss, live
// on the rail, the sheet title, two nav rows and the command palette, in an app
// that had already been renamed. The rename swept `Event Boss` and never saw
// `the Boss`, because the guard that proved the sweep read src/App.js only and
// matched the two-word string exactly: the right check against the wrong
// population, and the wrong half of the product.
//
// Derived from BRAND rather than retyped, so the next rename does not have to
// find this line again. `short` is the running-prose form, which is what a
// button label is.
export const RAIN_LABEL = 'If it rains';
export const ASK_LABEL = `Ask ${BRAND.short}`;

// ONE NAME FOR THE LODGING DOOR AND ITS SHEET (cohesion G3, owner 11/24/2026):
// the door said one thing ("Travel & …") and the sheet's title said
// "Where everyone stays". The shell's title reads this too.
export const LODGING_LABEL = stayWords(false).door;
// The same door for a plan for two says "you" (lib/stayWords): one source.
export const lodgingLabelFor = (event) => stayWords(isPairEvent(event)).door;

// EACH WORKFLOW NAMES ITS OWN PLAN ROWS (owner 12/12/2026: "plan section names should
// change or get replaced based on event workflow"). ONE table, keyed by workflow, read by
// the door, the sheet title and the tiles: a row not listed keeps its default name. A trip
// books things and does not hire people (the Group Trip playbook holds no vendors; its
// vendor steps are reservations), has no floor plan, and its guests are "who's going".
// Same doors, same sheets, an honest name. Add a workflow by adding a block here.
export const isTripType = (ev) => /trip|couple/i.test(String((ev && ev.type) || ''));
const isCouple = (ev) => /couple/i.test(String((ev && ev.type) || ''));
const VOICE = {
  trip: (ev) => ({
    venue:   { label: 'Where you’re going', sub: 'The destination, address, and town' },
    guests:  { label: 'Who’s going', sub: isCouple(ev) ? 'The two of you, and what you need' : 'Who’s in, and what they need' },
    food:    { label: 'Meals & groceries', sub: 'Where you eat, and who pays' },
    vendors: { label: 'Bookings', sub: 'Stay, tables and tours: booked, and what is owed' },
    calendar:{ sub: 'Your steps and booking dates, by week or month' },
    seating: { hide: true }, // a trip has no floor plan
    space:   { sub: 'What to bring, and what’s borrowed' },
  }),
};
export function workflowOf(ev) { return isTripType(ev) ? 'trip' : null; }
/** The plan row's name and note for this event; `hide` true means the door is not offered. */
export function rowVoice(ev, k) {
  const w = workflowOf(ev);
  return (w && VOICE[w](ev)[k]) || null;
}
/** The Food page's subtitle: the plan row's own note for this event (a trip's "Where you eat, and who pays"), else the base row's. One owner, so a trip never says Menu under a key that names meal questions. */
export const FOOD_SUB = 'Menu, shopping list and who brings what';
export const foodPageSub = (ev) => (rowVoice(ev, 'food') || {}).sub || FOOD_SUB;
export const vendorsLabelFor = (ev) => (rowVoice(ev, 'vendors') || {}).label || 'People you’re hiring';

export function sectionGroups(state) {
  // `state || {}` rather than a default parameter: a default only covers
  // `undefined`, so destructuring a NULL state would throw. Nav policy must
  // never be the thing that crashes a render.
  // `passCents`: the device's pass price (lib/passPrice; G86 price test).
  // Absent → $39; null → not yet known, so the row names no price.
  const { event, travel, crab, outdoor, passCents = PASS_PRICE_CENTS } = (state || {});
  const ev = event || {};
  // A plan for two (playbook `meta.audience: 'pair'`) has no tables, chairs, rentals
  // or helpers to organize and no floor plan to seat, so those two doors are not
  // listed for it. "Your days" stays: it opens the same sheet, focused on the program.
  const pair = isPairEvent(ev);

  const groups = [
    { title: 'Your plan', rows: [
      { k: 'venue', label: 'Venue', sub: 'The place, address, and town' },
      // "Guests & invite" (owner, 11/24/2026): the invite lives behind this door,
      // and the menu now says so. Same door, same sheet.
      // A trip for two has travelers, not guests (owner 12/13/2026): no invite, and the page holds what each of the two needs.
      pair ? { k: 'guests', label: 'Who’s going', sub: 'The two of you, and what each needs' } : { k: 'guests', label: 'Guests & invite', sub: 'Who’s coming, and what they need' },
      // HELPERS, ITS OWN DOOR (owner 12/19/2026): who is helping and what each has leave Space. Right after Guests; a plan for two has none, as it has no Space.
      ...(pair ? [] : [{ k: 'helpers', label: 'Helpers', sub: 'Who’s helping, and what they’ve got' }]),
      // Named for what is inside (owner, 11/29/2026: "spread" confused a host; shortened 12/26/2026, lib/foodWords).
      { k: 'food', label: FOOD_LABEL, sub: FOOD_SUB },
      { k: 'budget', label: 'Your money', sub: 'Budget, expected, and spent' },
      { k: 'vendors', label: 'People you’re hiring', sub: 'Bookings, deposits, day-of arrival' },
      ...(pair ? [] : [{ k: 'space', label: 'Gear', sub: 'Tables, chairs, rentals, what to borrow' }]),
      // THE FURNITURE-LABEL DEFECT (2026-08-08 drive, fixed 2026-08-21): a
      // five-day trip's day-by-day program rendered inside "Space, seats &
      // helpers / Tables, chairs, rentals" — a full drive missed it entirely.
      // Span-gated door with a name that says what it opens. 'days' is a
      // VIRTUAL kind: goToSection routes it to the space sheet focused on the
      // program block — one surface, two honest doors, no duplicate render.
      ...(spanNights(ev) >= 1 ? [{ k: 'days', label: 'Your days', sub: 'The plan, day by day' }] : []),
      ...(pair ? [] : [{ k: 'seating', label: 'Who sits where', sub: 'The floor plan' }]),
      { k: 'tasks', label: 'Your checklist', sub: 'Every step, in the order it matters' },
      // CALENDAR (owner, 11/16/2026: week and month toggle): the checklist and
      // vendor dates by date — a view, nothing typed in twice.
      { k: 'calendar', label: 'Calendar', sub: 'Your steps and vendor dates, by week or month' },
      { k: 'decisions', label: 'Calls to make', sub: 'Open choices the plan is waiting on' },
    ] },
    { title: 'Keep it on track', rows: [
      { k: 'risks', label: 'What could go wrong', sub: 'The risks the plan is watching' },
      ...(outdoor ? [{ k: 'rain', label: RAIN_LABEL, sub: 'Your weather backup' }] : []),
      // MESSAGES (owner, 11/20/2026): read-only — what went out, to whom, how,
      // and its real status. Always a door: "did that go out?" is asked of a
      // calm event as much as a busy one, and the empty sheet says so honestly.
      { k: 'messages', label: 'Messages', sub: 'What you’ve sent, and what came of it' },
      // Money-Safe Date Chain: in elegant mode this Sections row is the travel
      // wayfinding, so a closing money deadline surfaces HERE — the one fact
      // that can cost real dollars this week leads the sub.
      // ── A SHORTLIST MUST HAVE A DOOR (click-through audit 2026-07-28) ──
      // This row was gated on travel.relevant ALONE. But a host can build a
      // rental shortlist — or pick a house — on an event the travel engine
      // doesn't consider a travel event, and then the only way back to those
      // houses is the one row on the ask board that raised them. Given the pick
      // now moves real money into `committed`, a surface holding thousands of
      // dollars cannot be reachable by one transient row. Her own saved houses
      // always get a door.
      ...((travel && travel.relevant) || (ev.lodgingOptions || []).length > 0 || ev.lodging ? [(() => {
        const md = moneyDatesFor(ev);
        const due = md.relevant ? md.rows.filter((r) => !r.passed && r.daysLeft <= 14) : [];
        const shortlist = (ev.lodgingOptions || []).length;
        return { k: 'lodging', label: lodgingLabelFor(ev),
          sub: due.length ? due[0].label.toLowerCase() + ' in ' + due[0].daysLeft + (due[0].daysLeft === 1 ? ' day' : ' days')
            : shortlist ? shortlist + (shortlist === 1 ? ' place on your shortlist' : ' places on your shortlist')
            // Her own list of who stays where (Renna audit P0-5).
            : (Array.isArray(ev.lodging) && ev.lodging.length) ? ev.lodging.length + (ev.lodging.length === 1 ? ' stay listed' : ' stays listed')
            : 'Lodging, rides, arrivals' };
      })()] : []),
      // ── TWO SURFACES THAT HAD NO DOOR (competitive-read audit, 2026-07-30) ──
      // The directory claims to be "a door to EVERY surface", but it carried
      // exactly one travel row — routing to `lodging` — while its sub advertised
      // "Lodging, rides, arrivals". The `air` and `ground` sheets both exist,
      // both are titled, and both RAISE through surfaceRegistry — so on a calm
      // event, where nothing is raised, neither could be reached at all. Same
      // class as the shortlist-without-a-door finding: a surface reachable only
      // from a transient worry row is not reachable.
      ...(travel && travel.relevant && travel.air ? [(() => {
        const asked = new Set(guestsAsked(event).map((g) => g.id));
        const unset = (travel.air.roster || []).filter(r => r && !r.arriveDate && asked.has(r.guestId)).length;
        const conflicts = (travel.air.conflicts || []).length;
        return { k: 'air', label: 'Getting here',
          sub: conflicts ? conflicts + (conflicts === 1 ? ' arrival clashes' : ' arrivals clash')
            : unset ? unset + (unset === 1 ? ' hasn’t said when' : ' haven’t said when')
            : 'Flights and arrival times' };
      })()] : []),
      ...(travel && travel.relevant && travel.ground ? [(() => {
        const need = (travel.ground.needRide || []).length;
        const unmatched = (travel.ground.unmatched || []).length;
        return { k: 'ground', label: 'Getting around',
          sub: unmatched ? unmatched + (unmatched === 1 ? ' still needs a ride' : ' still need rides')
            : need ? need + (need === 1 ? ' asked for a ride' : ' asked for rides')
            : 'Rides, pickups, who drives' };
      })()] : []),
      ...(crab && crab.relevant ? [{ k: 'crabs', label: 'The crab order', sub: 'Bushels, pickers, the crab house' }] : []),
      // A TRIP GETS THE DOOR TOO (round 2, 11/16/2026): the sheet is where cost
      // sharing is SET UP for a destination event, but the door showed only once
      // it was already on, and the only other way in is missing from the
      // default layout, so no trip host could reach it.
      ...(ev.costSharing || (travel && travel.relevant) ? [{ k: 'costshare', label: 'Who pays for what', sub: 'Splitting the cost' }] : []),
      // SPLIT THE COSTS (owner, 11/16/2026: "free, just the math"). A trip
      // keeps "Who pays for what" too and has both: friends still settle up (W22).
      { k: 'split', label: 'Split the costs', sub: 'Who paid for what, and who owes whom' },
    ] },
    { title: 'More', rows: [
      { k: 'meaning', label: 'Make it yours', sub: 'The moments that make it personal' },
      // FAMILY LINK (owner, 11/16/2026): a view-only link to the plan.
      { k: 'family', label: 'Share with family', sub: 'A view-only link to the plan' },
      // PER-EVENT CO-HOST (owner, 11/16/2026): plan this one event with someone.
      { k: 'cohosts', label: 'Co-hosts', sub: ev._cohostOf ? 'You’re co-hosting this event' : 'Plan this event with someone' },
      { k: 'ask', label: ASK_LABEL, sub: 'A question, answered from your numbers' },
      { k: 'pass', label: 'The One-Event Pass', sub: formatPassPrice(passCents) ? formatPassPrice(passCents) + ' · one event, no subscription' : 'One event, no subscription' },
      // ONE NAME FOR THIS DESTINATION (host ruling, 2026-08-15). It read
      // "You & settings" on the phone row and "You & your account" everywhere
      // else — same sheet, two names, so a host could not tell they were the
      // same place. "You & settings" won.
      { k: 'settings', label: 'You & settings', sub: 'Your name, area, what it remembers' },
    ] },
  ];
  // The workflow's own names (VOICE, above): rename or drop a row, never a door's route.
  return groups.map((g) => ({ ...g, rows: g.rows.flatMap((r) => {
    if (r.k === 'risks' && isCalledOff(ev)) return [];   // off: no warnings to open
    const v = rowVoice(ev, r.k);
    if (!v) return [r];
    return v.hide ? [] : [{ ...r, label: v.label || r.label, sub: v.sub || r.sub }];
  }) }));
}

/** Total number of doors — the Sections hero's star, and a real derived number. */
export function sectionDoorCount(state) {
  return sectionGroups(state).reduce((n, g) => n + g.rows.length, 0);
}

// ─── WHEN A SECTION IS DONE, GO TO THE NEXT (owner, 12/5/2026) ──────────────
// "Other than next the section completion should go to the next." When the
// section she is on turns Done because of what she did, the shell takes her to
// the next section that still has open work. This picks it, and nothing else
// does: no surface keeps its own "next".
//
// `rows` is Your plan's own list, in the order it is drawn ([{ k, status }]),
// with the status it shows: 'now' (Needs you), 'open', 'done', or null for a
// tool that has none (Calendar, Messages…). Open work is 'now' or 'open'. The
// search starts after `from` and wraps once; it never returns `from`. Null when
// nothing else is open. An unknown `from` starts from the top.
const OPEN_WORK = new Set(['now', 'open']);
export function nextOpenSection(rows, from) {
  const list = Array.isArray(rows) ? rows.filter((r) => r && r.k != null) : [];
  if (!list.length) return null;
  const at = list.findIndex((r) => r.k === from);
  for (let i = 1; i <= list.length; i++) {
    const r = list[(Math.max(at, -1) + i + list.length) % list.length];
    if (r.k !== from && OPEN_WORK.has(r.status)) return r.k;
  }
  return null;
}
