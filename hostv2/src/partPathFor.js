// ─── ONE PATH PER PART, ONE STATUS RULE (owner's iPad review, 12/4/2026) ─────
//
// The sidebar said Venue "Done" while the Venue page's Start to finish said
// "3 of 4 done". The sidebar read the plan ledger (planRibbon), whose venue
// parts are the place and its address; the page reads VENUE_PART, which also
// asks whether the space works and whether it is booked. The sidebar was the
// wrong one: it called a part Done over open steps.
//
// Now a part page's path is built here, once, from the same inputs the page
// gets, and the page's Start to finish reads it.
//
// SUPERSEDED FOR THE SIDEBAR (owner, 12/6/2026, option B): the sidebar, the
// portrait ☰ menu and Your plan no longer read a page's path. Every row says
// what its ledger parts say on the ribbon, ranked (planRowStates, below), and
// "Your plan · N of M handled" is the ribbon's own count. pathStatus and
// statusTally stay for a page that wants its path's verdict.
import { partPath } from '@app/lib/partPath';
import { FOOD_PART, foodPathState, VENUE_PART, venuePathState, MONEY_PART, moneyPathState,
  VENDORS_PART, vendorsPathState, CALLS_PART, callsPathState } from '@app/lib/partPaths';
import { SPACE_PART, spacePathState, SEATING_PART, seatingPathState, DATE_PART, datePathState } from '@app/lib/partPathsB';
import { guestPath, guestPathState } from '@app/lib/guestPath';
import { heartFieldsFor } from '@app/lib/heartPrompts';
import { heroPartId } from '@app/lib/eventOrientation';
import { partIdOf } from '@app/lib/planProgress';
import { led } from './partsEngine.js';
import { checklistModel } from './ChecklistPartPage.jsx';
import { risksModel } from './RisksPartPage.jsx';
import { meaningPart, MEANING_FIELDS } from './MeaningPartPage.jsx';

const EMPTY_SEATING = { tables: [], totals: {}, confirmed: [], unassigned: [], dietChips: [], accessibleSeats: [] };

/**
 * The part page's state (`s`) and path for `page`, from the inputs the page
 * itself is given (x.event, x.engine, x.foodPlan, x.noKitchen, x.capacity,
 * x.spend, x.a, x.calls, x.risks, x.dinnerIds). Null for a page with no path.
 */
export function partPathFor(page, x) {
  const { event, engine } = x;
  const a = x.a || {};
  switch (page) {
    case 'food': { const s = foodPathState(event, x.foodPlan, { noKitchen: x.noKitchen }); return { s, path: partPath(FOOD_PART, s, led(engine)) }; }
    case 'venue': { const s = venuePathState(event); return { s, path: partPath(VENUE_PART, s, led(engine)) }; }
    case 'money': { const s = moneyPathState(event, x.spend); return { s, path: partPath(MONEY_PART, s, led(engine)) }; }
    case 'vendors': {
      const s = vendorsPathState(event);
      // THE ENGINE'S ACT, IN THIS PAGE'S WORDS (live check of #381): when the
      // engine leads with a step about one vendor, the button is that step's
      // own label for that vendor, from VENDORS_PART.
      const eng = led(engine);
      const ev = engine && engine.lead && engine.lead.vendorId ? (Array.isArray(event.vendors) ? event.vendors : []).find((v) => v && v.id === engine.lead.vendorId) : null;
      const named = eng && ev ? VENDORS_PART.action({ ...s, unbooked: [ev], owed: [ev], coi: [ev], unsent: [ev], unconfirmed: [ev] }, eng.engine.step) : null;
      return { s, eng, path: partPath(VENDORS_PART, s, named && named.label ? { engine: { ...eng.engine, label: named.label } } : eng) };
    }
    case 'space': {
      const s = spacePathState(event, { capacity: x.capacity, helpers: a.helpers, seating: a.seatingPlan, guests: a.guestCount, style: a.serviceStyle });
      return { s, path: partPath(SPACE_PART, s, led(engine)) };
    }
    case 'seating': {
      const sp = a.seatingPlan || EMPTY_SEATING;
      const s = seatingPathState(event, sp);
      return { s, sp, path: partPath(SEATING_PART, s, led(engine)) };
    }
    case 'date': { const s = datePathState(event, { proposal: a.proposal || null }); return { s, path: partPath(DATE_PART, s, led(engine)) }; }
    case 'calls': {
      // The pick only words the button; the steps read the board's counts.
      const s = callsPathState(x.calls && x.calls.board, { pick: (x.calls && x.calls.pick) || null });
      return { s, path: partPath(CALLS_PART, s, led(engine)) };
    }
    case 'checklist': return checklistModel(event, x.dinnerIds || null);
    case 'risks': return risksModel(x.risks);
    case 'meaning': {
      const h = heartFieldsFor(event) || {};
      // Whether the page is asking only words its button; the steps read the fields.
      const asking = MEANING_FIELDS.some((f) => !String(h[f.k] || '').trim());
      return { h, path: partPath(meaningPart(h, event, asking), {}) };
    }
    case 'guests': { const s = guestPathState(event, { waiting: x.waiting || 0 }); return { s, path: guestPath(s, '') }; }
    default: return null;
  }
}

/** Start to finish's own count: how many of the path's steps are done. */
export function pathTally(path) {
  const steps = (path && path.steps) || [];
  return { done: steps.filter((st) => st.state === 'done').length, total: steps.length };
}

// The pages that lead with their state's first question in place of the path
// (PartsKitV2's food, venue and money, DatePartPage: question={s.qs[0]}).
const ASKING_PAGES = new Set(['food', 'venue', 'money', 'date']);
/** Whether `page` is showing its question instead of its path. */
export const pageAsks = (page, r) => ASKING_PAGES.has(page) && !!(r && r.s && Array.isArray(r.s.qs) && r.s.qs.length);

/**
 * A row's status from its page's path: 'done', 'now' (Needs you) or 'open'.
 * Null with no path. A page that is asking its question is never Done.
 */
export function pathStatus(path, needsYou = false, asking = false) {
  const { done, total } = pathTally(path);
  if (!total) return null;
  if (done === total && !asking) return 'done';
  return needsYou ? 'now' : 'open';
}

/** A list of statuses, and how many are Done. */
export function statusTally(states) {
  const shown = (states || []).filter(Boolean);
  return { done: shown.filter((s0) => s0 === 'done').length, total: shown.length };
}

// ─── THE SIDEBAR FOLLOWS THE PLAN PART (owner, 12/5/2026) ────────────────────
// A plan part could read ✓ on the ribbon while the sidebar said otherwise: the
// Date & time row is the part itself, yet read the date page's Start to finish
// (which also counts "Dates to offer"), and a cookout counted a rain part with
// no "If it rains" row to show it (the row followed the place, the part the
// type). Where a row is the part, the row's state is the part's, by one rule.
//
// Which sections hold which parts (keyed by section; AREA_LABELS names them):
//   venue: location (the address is part of it)   guests: headcount, thankyous
//   food: food, shopping            budget: budget
//   vendors: vendors, payments      lodging: lodging   rain: rain
//   crabs: crabs                    meaning: moment
// A part with no section (When) is its own row. The moment's door is
// 'meaning' (Heart); it was keyed 'celebration', a trip's dinner sheet,
// so its state never reached a row and a ✓ opened the dinner (12/6/2026).
// Every key here is a door on the list (theSidebarFollowsThePart).
export const SECTION_PARTS = { venue: ['location'], guests: ['headcount', 'thankyous'], food: ['food', 'shopping'], budget: ['budget'],
  vendors: ['vendors', 'payments'], lodging: ['lodging'], rain: ['rain'], crabs: ['crabs'], meaning: ['moment'] };
/** The section a ledger part sits under, or null when the part is its own row. */
export const sectionOfPart = (id) => Object.keys(SECTION_PARTS).find((k) => SECTION_PARTS[k].includes(partIdOf(id))) || null;
// The section's own Start to finish page, by section. Not a status rule any more (the
// sidebar reads the ribbon's parts, below); the "a finished section goes to the next"
// move reads it to know which sheet is a section's page (owner, 12/5/2026).
export const SECTION_PAGE = { venue: 'venue', guests: 'guests', food: 'food', budget: 'money', vendors: 'vendors', space: 'space',
  seating: 'seating', tasks: 'checklist', decisions: 'calls', risks: 'risks', meaning: 'meaning' };
// ─── THE SIDEBAR AGREES WITH THE RIBBON, AND RANKS (owner, 12/6/2026) ────────
// The owner's upright iPad read "Guests & invite · Open" under a ribbon that
// said "✓ Guests", and "Your plan · 4 of 13 handled" over the ribbon's "N of
// 7": two counts on one screen. And with thirteen rows saying "Open", nothing
// told her what to do first ("Host should know what is priority for them").
// Ruling (option B): every row says what its ledger parts say, and the open
// ones say how soon. This replaces the 12/4 rule that a section with a Start
// to finish page read that page; the pages keep their own count.
//
// The states, one per row:
//   done    every part the row holds is ✓ on the ribbon
//   next    the row holds the part Next step is asking about (the ribbon's NOW)
//   now     "Needs you": one of the next two rows in the board's order
//   later   any other open row
//   null    the row holds no ledger part (Space, Calendar, Messages…): it is a
//           tool or a place, so it says nothing rather than something untrue
// There is no "open": an open row always says how soon.
//
// THE ORDER IS THE BOARD'S, NOT A NEW ONE: the board queue Next step and
// "Then, in order" read, each action mapped to its part by heroPartId (the
// rule that marks the ribbon's NOW); then the open parts no action reaches, in
// the ledger's own priority (phaseProgress `priority`, the order pickCue uses).
const rowOfPart = (id) => sectionOfPart(id) || 'part:' + id;
/**
 * planRowStates(ribbon, { items, queue }) -> { section(k), part(id) }, each
 * returning 'done' | 'next' | 'now' | 'later' | null. `ribbon` is planRibbon's
 * result, `items` the ledger's items (phaseProgress), `queue` the board queue
 * when Next step is asking (pass [] otherwise: planRibbon marks no NOW then,
 * so no row can claim to be next). `pageStatusOf(page)` gives a page's own
 * Start to finish status ('done' | 'now' | 'open' | null) for `section`.
 */
export function planRowStates(ribbon, { items = [], queue = [], pageStatusOf = null } = {}) {
  const parts = (ribbon && ribbon.parts) || [];
  const isOpen = (id) => parts.some((p) => p.id === id && !p.handled);
  const ids = [];
  const take = (raw) => { const id = partIdOf(raw); if (id && isOpen(id) && !ids.includes(id)) ids.push(id); };
  const ledger = (items || []).filter(Boolean);
  for (const a of queue || []) { let id = null; try { id = heroPartId(a, ledger); } catch { id = null; } take(id); }
  ledger.filter((i) => !i.handled).slice().sort((a, b) => (a.priority || 9) - (b.priority || 9)).forEach((i) => take(i.id));
  // An open part neither the queue nor the ledger's items name still ranks, last.
  parts.forEach((p) => take(p.id));
  const ranked = [];
  for (const id of ids) { const k = rowOfPart(id); if (!ranked.includes(k)) ranked.push(k); }
  const nowPart = parts.find((p) => p.now);
  const nextRow = nowPart ? rowOfPart(nowPart.id) : null;
  // With no NOW (Next step is calm, or asks about no part), no row is Next and
  // the first two in the board's order are the ones that need her.
  const needs = ranked.filter((k) => k !== nextRow).slice(0, 2);
  const stateOf = (k) => {
    const held = parts.filter((p) => rowOfPart(p.id) === k);
    if (!held.length) return null;
    if (held.every((p) => p.handled)) return 'done';
    if (k === nextRow) return 'next';
    return needs.includes(k) ? 'now' : 'later';
  };
  // WHERE A SECTION HOLDS NO LEDGER PART (Calls to make, What could go wrong,
  // Who sits where, the checklist), stateOf is null and the row shows no word.
  // The "a finished section goes to the next" move (owner, 12/5/2026) still
  // needs to know when such a section is finished, and the row says it, so
  // `section` is the one place that answers: the ledger's state where the
  // section has parts, else its own page's Start to finish (pathStatus, through
  // `pageStatusOf`). Option B's agreement with the ribbon holds: a section the
  // ribbon counts is never read from its page.
  const fromPage = (k) => {
    const page = SECTION_PAGE[k];
    const ps = page && pageStatusOf ? pageStatusOf(page) : null;
    return ps === 'open' ? 'later' : ps;
  };
  // A row with no ledger part says nothing until its page is finished; then it says Done.
  const section = (k) => stateOf(k) || (parts.some((p) => rowOfPart(p.id) === k) || fromPage(k) !== 'done' ? null : 'done');
  // THE MOVE-ON'S OWN QUESTION: "is this section finished?" asks the section's
  // own page when it has one (its Start to finish counts steps the ribbon does
  // not, like whether the space is booked), else the row's state.
  const progress = (k) => fromPage(k) || stateOf(k);
  return { section, progress, part: (id) => stateOf('part:' + id) };
}
/** Whether the plan may be outdoors for its doors: the place says so, or the ledger counts a rain part. */
export const outdoorsForDoors = (outdoor, parts) => !!outdoor || (parts || []).some((p) => p && p.id === 'rain');
