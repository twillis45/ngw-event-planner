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
import { partPath } from '@app/lib/partPath';
import { FOOD_PART, foodPathState, VENUE_PART, venuePathState, MONEY_PART, moneyPathState,
  VENDORS_PART, vendorsPathState, CALLS_PART, callsPathState } from '@app/lib/partPaths';
import { SPACE_PART, spacePathState, SEATING_PART, seatingPathState, DATE_PART, datePathState } from '@app/lib/partPathsB';
import { guestPath, guestPathState } from '@app/lib/guestPath';
import { heartFieldsFor } from '@app/lib/heartPrompts';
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

/** "Your plan · N of M handled": rows with a status, and how many are Done. */
export function statusTally(states) {
  const shown = (states || []).filter(Boolean);
  return { done: shown.filter((s0) => s0 === 'done').length, total: shown.length };
}
