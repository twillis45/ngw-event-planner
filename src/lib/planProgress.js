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

/**
 * planPartsProgress(phaseCues) → { parts:[{ id, label, handled, route, cueLabel, why }],
 *   done, total, allHandled, phase } — or null when there is no ledger.
 */
export function planPartsProgress(phaseCues) {
  const items = (phaseCues && Array.isArray(phaseCues.items)) ? phaseCues.items.filter(Boolean) : [];
  if (!items.length) return null;
  const parts = items.map((it) => ({
    id: it.id, label: it.label || it.id, handled: !!it.handled,
    route: it.route || null, cueLabel: it.cueLabel || null,
    // Why an open part is open (phaseProgress `why`); null when handled.
    why: it.handled ? null : (it.why || null),
  }));
  const done = parts.filter((p) => p.handled).length;
  return { parts, done, total: parts.length, allHandled: done === parts.length, phase: (phaseCues && phaseCues.phase) || null };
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
