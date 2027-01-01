// ─── ONE PATH PER PART, ONE STATUS RULE (owner's iPad review, 12/4/2026) ─────
//
// The sidebar said Venue "Done" while the Venue page's Start to finish said
// "3 of 4 done". The sidebar read the plan ledger (planRibbon), whose venue
// parts are the place and its address; the page reads VENUE_PART, which also
// asks whether the space works and whether it is booked. The sidebar was the
// wrong one: it called a part Done over open steps.
//
// Now a part page's path is built here, once, from the same inputs the page
// gets, and the page, the sidebar row's status, Your plan's row and the
// "Your plan · N of M handled" line all read it:
//   · Done    every step of the page's Start to finish is done
//   · Needs you  not done, and the board's question is about this section
//   · Open    otherwise
// A row with no Start to finish page (Calendar, Messages, Co-hosts…) has no
// status: it is a tool or a place, not a part of the plan.
import { partPath, isContainerLabel } from '@app/lib/partPath';
import { FOOD_PART, foodPathState, VENUE_PART, venuePathState, MONEY_PART, moneyPathState,
  VENDORS_PART, vendorsPathState, CALLS_PART, callsPathState, callsCountLine, engineChoice, goWithLabel, shortPick } from '@app/lib/partPaths';
import { SPACE_PART, spacePathState, HELPERS_PART, helpersPathState, SEATING_PART, seatingPathState, DATE_PART, datePathState } from '@app/lib/partPathsB';
import { guestPath, guestPathState, guestAskKey } from '@app/lib/guestPath';
import { heartFieldsFor } from '@app/lib/heartPrompts';
import { led } from './partsEngine.js';
import { checklistModel } from './ChecklistPartPage.jsx';
import { risksModel } from './RisksPartPage.jsx';
import { meaningPart, MEANING_FIELDS } from './MeaningPartPage.jsx';

// THE OPEN QUESTION'S KEY, IN THE PAGE'S WORDS (owner 12/16/2026). A page that is asking before it lists steps lights the key for the answer
// it is asking for; the row (Your plan's plate) must say the same, so both read these. Food: "Go with <the engine's pick>" (the page's own
// questionAction). Guests: "Your answers · N to answer" names the count it is waiting on.
/** Food's open approach call as its page words it, "Go with designated grill master". Null when it is not asking, or the engine has no pick. */
export function foodAskKey(event, s) {
  if (!s || !s.approachCall || !Array.isArray(s.qs) || s.qs[0] !== 'approach') return null;
  let pick = null;
  try { const c = engineChoice(event, s.approachCall.id); pick = c && c.proposed ? c.proposed.value : null; } catch { pick = null; }
  return pick ? goWithLabel(shortPick(pick)) : null;
}
// The guests' ask key lives with the guest path (lib/guestPath); re-exported so existing readers keep this import.
export { guestAskKey };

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
    case 'food': {
      const s = foodPathState(event, x.foodPlan, { noKitchen: x.noKitchen });
      // A lead that is a menu call with no pick of ours is named for the work, not by the board's "Open the food plan".
      const eng = led(engine);
      const named = eng && eng.engine.step === 'menu' && !engine.lead.pick && s.menuOpen.length ? FOOD_PART.action(s, 'menu') : null;
      return { s, ask: foodAskKey(event, s), path: partPath(FOOD_PART, s, named ? { engine: { ...eng.engine, label: named.label } } : eng) };
    }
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
      const s = spacePathState(event, { capacity: x.capacity, seating: a.seatingPlan, guests: a.guestCount, style: a.serviceStyle });
      return { s, path: partPath(SPACE_PART, s, led(engine)) };
    }
    // HELPERS (its own screen, owner 12/19/2026): the people and each one's standing, from the one reader; `a.helperAnswers` is the shell's map of a helper id → their link answer.
    case 'helpers': {
      const s = helpersPathState(event, { helpers: a.helpers, answers: a.helperAnswers });
      return { s, path: partPath(HELPERS_PART, s, led(engine)) };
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
      const path = partPath(CALLS_PART, s, led(engine));
      // The headings are not calls: their own "x of 3 done" never heads this path.
      if (path.steps.length) path.steps[0].heading = callsCountLine(s);
      return { s, path };
    }
    case 'checklist': return checklistModel(event, x.dinnerIds || null);
    case 'risks': return risksModel(x.risks);
    case 'meaning': {
      const h = heartFieldsFor(event) || {};
      // Whether the page is asking only words its button; the steps read the fields.
      const asking = MEANING_FIELDS.some((f) => !String(h[f.k] || '').trim());
      return { h, path: partPath(meaningPart(h, event, asking), {}) };
    }
    case 'guests': {
      const s = guestPathState(event, { waiting: x.waiting || 0 });
      const path = guestPath(s, '');
      return { s, path, ask: path.current === 'answers' && s.qs.length ? guestAskKey(s.qs.length, event) : null };
    }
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
 * THE LIT KEY NAMES THE NEXT WORK (owner 12/16/2026). The words of the one lit key for a page, from the path the page itself reads
 * (partPath's action: the part's act for its first open step, "Make the 3 menu calls"). Null when nothing is open or the only words
 * left name a container ("Open the food plan"): then the key is not lit and says a plain "Open".
 */
export function litKeyFor(r) {
  const path = r && r.path;
  const a = path && path.action;
  // The part's act for its lit step; else the question the page is asking (r.ask: foodAskKey, guestAskKey), the same words the page lights.
  const words = a && a.label && !isContainerLabel(a.label) ? a.label : r && r.ask && !isContainerLabel(r.ask) ? r.ask : null;
  if (!words) return null;
  return !r.asking && pathStatus(path) === 'done' ? null : words;
}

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

/** "Your plan · N of M handled": rows with a status, and how many are Done. */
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
//   venue: location, venueaddress   guests: headcount, thankyous
//   food: food, shopping            budget: budget
//   vendors: vendors, payments      lodging: lodging   rain: rain
//   crabs: crabs                    celebration: moment
// A part with no section (Date & time) is its own row.
export const SECTION_PARTS = { venue: ['venueaddress'], guests: ['headcount', 'thankyous'], food: ['food', 'shopping'], budget: ['budget'],
  vendors: ['vendors', 'payments'], lodging: ['lodging'], rain: ['rain'], crabs: ['crabs'], celebration: ['moment'] };
/** The section a ledger part sits under, or null when the part is its own row. */
export const sectionOfPart = (id) => (id === 'location' ? 'venue' : Object.keys(SECTION_PARTS).find((k) => SECTION_PARTS[k].includes(id)) || null);
// Sections with a Start to finish page of their own, which measures more than
// their parts (owner's iPad review, 12/4/2026: Venue also asks whether the
// space works and is booked). These keep their page's rule.
export const SECTION_PAGE = { venue: 'venue', guests: 'guests', food: 'food', budget: 'money', vendors: 'vendors', space: 'space', helpers: 'helpers',
  seating: 'seating', tasks: 'checklist', decisions: 'calls', risks: 'risks', meaning: 'meaning' };
/** The parts' own verdict: Needs you, Open, Said or Done (planRibbon's now and handled). 'said' (statusLegend STATUS.said) is every part handled but one resting only on the host's word (part.said, planProgress); no ledger part carries it yet. */
export const partsStatus = (ps) => (!ps || !ps.length ? null : ps.some((p) => p.now) ? 'now' : ps.some((p) => !p.handled) ? 'open' : ps.some((p) => p.said) ? 'said' : 'done');
/**
 * A sidebar or Your plan row's status. `k` is its section (null for a part
 * that is its own row), `parts` the ledger parts it holds, `pageStatusOf(page,
 * needsYou)` its page's path status. Only a section with a page of its own
 * reads the page; every other row is its parts' verdict.
 */
export function sectionRowStatus(k, parts, pageStatusOf) {
  const page = k ? SECTION_PAGE[k] : null;
  if (page && pageStatusOf) return pageStatusOf(page, (parts || []).some((p) => p.now));
  return partsStatus(parts);
}
/** Whether the plan may be outdoors for its doors: the place says so, or the ledger counts a rain part. */
export const outdoorsForDoors = (outdoor, parts) => !!outdoor || (parts || []).some((p) => p && p.id === 'rain');
