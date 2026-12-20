// ─── HOW MANY PARTS OF THE PLAN ARE HANDLED: ONE READER (six root causes, 3) ─
//
// Thanksgiving walkthrough P1-3 (11/23/2026): one screen said "6 of 7" on the
// strip, "4 handled" on the what's-counted line (the recommendation
// lifecycle's own count of a different unit) and listed six parts "handled".
// Every surface that says how much of the plan is handled now reads this: the
// strip, the hairline, the calm pole, the what's-counted panel, the tall
// iPad's ribbon (eventOrientation.planRibbon), the menu's readiness line.
//
// The ledger is phaseProgress (deriveEventPhaseProgress → phaseCues): its
// items are the parts, `handled` is each part's verdict.
//
// WHAT THE WORD CLAIMS (owner 12/17/2026, "single source"; audit of the NYE plan).
// Before the day, a part's verdict is PRESENCE: a date is set, a city is on file,
// a guest count exists. That is "set", and the count says "7 of 8 basics set",
// never "handled" (statusBasis is not read yet). After the day (post_event) the
// parts are real facts (a payment settled, thank-yous sent, rentals back), so
// "handled" stays there. The property stays `handled`; only the words move.

import { greenFrom } from './statusBasis';

/**
 * planPartsProgress(phaseCues) → { parts:[{ id, label, handled, route, cueLabel, why, said }],
 *   done, said, total, allHandled, phase } — or null when there is no ledger.
 */
export function planPartsProgress(phaseCues) {
  const items = (phaseCues && Array.isArray(phaseCues.items)) ? phaseCues.items.filter(Boolean) : [];
  if (!items.length) return null;
  const parts = items.map((it) => ({
    id: it.id, label: it.label || it.id, handled: !!it.handled,
    route: it.route || null, cueLabel: it.cueLabel || null,
    // Why an open part is open (phaseProgress `why`); null when handled.
    why: it.handled ? null : (it.why || null),
    // SAID (P0-2 S2): a handled part whose every claim rests only on the host's word. Still counted in `done` (no count moves);
    // the status vocabulary's "said" (statusLegend STATUS.said) names it. No ledger item carries claims yet (stage 3), so false today.
    said: !!it.handled && Array.isArray(it.claims) && greenFrom(it.claims) === 'said',
  }));
  const done = parts.filter((p) => p.handled).length;
  return { parts, done, said: parts.filter((p) => p.said).length, total: parts.length, allHandled: done === parts.length, phase: (phaseCues && phaseCues.phase) || null };
}

/** True when the count is a PRESENCE count ("set"); false once the parts are real facts (after the day). */
const isSetBasis = (progress) => !(progress && (progress.phase === 'post_event' || progress.phase === 'live_event'));

/** The one word the count ends in: "set" before the day, "handled" after it. For aria labels that build their own sentence. */
export function planPartsWord(progress) { return isSetBasis(progress) ? 'set' : 'handled'; }

/** "6 of 7 basics are set" / "All 7 basics are set" (after the day: "... parts of your plan handled"). */
export function planPartsLine(progress) {
  if (!progress || !progress.total) return null;
  const n = progress.total;
  if (isSetBasis(progress)) {
    return progress.allHandled ? `All ${n} basics are set` : `${progress.done} of ${n} basics are set`;
  }
  return progress.allHandled
    ? `All ${n} part${n === 1 ? '' : 's'} of your plan handled`
    : `${progress.done} of ${n} part${n === 1 ? '' : 's'} of your plan handled`;
}

/**
 * The count, worded once (owner notes 12/5/2026, D11; 12/17/2026): "All 6 set"
 * when every part is, else "3 of 6 basics set". `noun` replaces "basics" where a
 * caller must name the unit differently. The ribbon, the strip and the hairline
 * read it, so no width says "6 of 6" while another says "All 6". After the day
 * the same helper says "handled" (real facts), see the head of this file.
 */
export function planPartsCount(progress, noun = '') {
  if (!progress || !progress.total) return '';
  const set = isSetBasis(progress);
  const n = noun ? ' ' + noun : '';
  if (progress.done >= progress.total) return `All ${progress.total}${n} ${set ? 'set' : 'handled'}`;
  return `${progress.done} of ${progress.total}${set ? ' ' + (noun || 'basics') : n} ${set ? 'set' : 'handled'}`;
}

/**
 * The one open part, said beside the count when exactly one part is open
 * ("7 of 8 basics set · Book your late-night food drop open"), from the part's
 * own cueLabel, so the strip says WHICH one rather than only how many. The
 * cue's own counter ("· 2 open", "· 5 left") is dropped (it counts that part's
 * insides, not the plan's parts). A cue that is itself a question ("Cook it
 * yourself ... or potluck?") is said as it is, not suffixed with "open".
 * Null when none, or several, are open, or the open part has no cue.
 */
export function planPartsOpenName(progress) {
  const open = progress && Array.isArray(progress.parts) ? progress.parts.filter((p) => p && !p.handled) : [];
  if (open.length !== 1) return null;
  const name = String(open[0].cueLabel || '').trim().replace(/\s*·\s*\d+\s+(?:open|left)\s*$/i, '').replace(/[.\s]+$/, '');
  if (!name) return null;
  return /[?!]$/.test(name) ? name : name + ' open';
}

// ─── WHAT'S COUNTED, THE PANEL'S WORDS (owner 12/17/2026, "combo of A and B") ───────────────
// The panel's headline, the line under it, the state words, the cue and the footer are said here,
// once, from the same ledger the strip reads. Pure: no DOM, no names of its own (the caller passes
// `nameOf`, the shell's areaLabelFor), so a part is never named by its ask sentence.

/** One part id to one mark of the glyph family (hostv2/src/glyphs.jsx). A test holds every value to GLYPH_NAMES. */
export const PART_GLYPH = Object.freeze({
  datetime: 'days', date: 'days', location: 'lodging', venueaddress: 'map', headcount: 'guests',
  food: 'food', dietary: 'food', diet: 'food', vendors: 'vendors', shopping: 'tasks', budget: 'budget',
  moment: 'star', rain: 'rain', crabs: 'crabs', lodging: 'lodging',
  payments: 'budget', thankyous: 'email', rentals: 'gift',
});

export const PLAN_PANEL_COPY = Object.freeze({
  title: 'What’s counted',
  close: 'Close',
  setLabel: 'Already set',
  handledLabel: 'Handled',
  ownLabel: 'Counted on their own',
  foot: 'Parts are what your plan has to settle. Sections, on Your plan, are the pages you work in, so the two counts differ.',
  states: Object.freeze({ open: 'Open', needs: 'Needs you', late: 'Late' }),
});

/** The spelled-out word beside a part's light: Open / Needs you / Late, and Set (before the day) or Handled (after it) for a done part. */
export function partStateWord(light, word = 'set') {
  if (light === 'done') return word === 'handled' ? 'Handled' : 'Set';
  return PLAN_PANEL_COPY.states[light] || PLAN_PANEL_COPY.states.open;
}

/**
 * The fix said as a cue: the part's own cueLabel, its closing question mark dropped (a cue is a button, not a question), and its
 * "· N open" counter dropped (the reason line above already counts what is open; "· N left" is kept, it is what remains to do).
 */
export function partCue(cueLabel) {
  return String(cueLabel || '').trim().replace(/\s*·\s*\d+\s+open\s*$/i, '').replace(/[?.\s]+$/, '');
}

/**
 * planPartsPanelCopy(progress, { nameOf, lateIds }) → { head, sub, word, openIds, setIds } | null.
 * The headline: "N parts still open." / "Just Food is still open." / "Food is late." / "Everything is set." /
 * "Nothing is set yet."; after the day the ledger's own word stays ("handled", "Everything is wrapped up.").
 */
export function planPartsPanelCopy(progress, { nameOf = (id) => id, lateIds = [] } = {}) {
  if (!progress || !progress.total) return null;
  const word = planPartsWord(progress);
  const post = word === 'handled';
  const open = progress.parts.filter((p) => p && !p.handled);
  const set = progress.parts.filter((p) => p && p.handled);
  const late = open.filter((p) => (lateIds || []).includes(p.id));
  const n = set.length;
  const rest = n ? `The other ${n} ${n === 1 ? 'is' : 'are'} ${word}.` : '';
  let head; let sub;
  if (!open.length) {
    head = post ? 'Everything is wrapped up.' : 'Everything is set.';
    sub = post ? `All ${progress.total} parts are handled.` : `All ${progress.total} parts are set. Set means your plan has an answer there.`;
  } else if (late.length) {
    head = late.length === 1 ? `${nameOf(late[0].id)} is late.` : `${late.length} parts are late.`;
    sub = rest;
  } else if (!n) {
    head = `Nothing is ${word} yet.`;
    sub = `${open.length} part${open.length === 1 ? '' : 's'} to fill in.`;
  } else if (open.length === 1) {
    head = post ? `${nameOf(open[0].id)} is the one thing left.` : `Just ${nameOf(open[0].id)} is still open.`;
    sub = rest;
  } else {
    head = `${open.length} parts still open.`;
    sub = rest;
  }
  return { head, sub, word, openIds: open.map((p) => p.id), setIds: set.map((p) => p.id) };
}
