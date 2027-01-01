// ─── AFTER, AS A PATH (Wave 3, frozen spec 12/1/2026, §4b) ────────────────────
// The After stage read the way the plan parts do (lib/partPath): the thank-yous
// and gifts, the recap for guests, how many came, then the lesson for next
// time. Each step's value and done rule read the same saved fields the stage
// already writes; nothing here keeps a second copy of a fact.
//
// Rulings (owner, "go with recommendations", 12/1/2026):
//   Q3  the money is a row group above the path, not a step: nothing saved
//       says the money is settled.
//   Q4  after the thank-yous, the recap, then how many came; the lesson is
//       never lit while another step is open (it was "quiet, never lit").
// Engine: the after-gifts route lights the thank-yous, after-album the recap
// (routeResolver: kind 'stage:after', focus 'gifts' | 'album'). No decision
// pick applies.
import { mourningPlan } from './mourningPlans';
import { isReconciled } from './hostIntel';
import { getLesson } from './eventMemory';

const safe = (fn, fb) => { try { return fn(); } catch { return fb; } };
const named = (g) => !!(g && String(g.name || '').trim());

/** The actual headcount recorded for this event, or null (hostIntel's attendance observations). */
function recordedTurnout(profile, eventId) {
  const obs = safe(() => profile.hostIntelligence.domains.attendance.observations, null);
  const o = Array.isArray(obs) ? obs.find((x) => x && x.eventId === eventId) : null;
  return o && Number.isFinite(Number(o.actual)) ? Number(o.actual) : null;
}

export const AFTER_PART = {
  key: 'after',
  // The two questions (how many came, the lesson) are asked on their own steps,
  // in place, so they never jump ahead of the thank-yous (Q4).
  questions: [],
  steps: [
    { k: 'thanks', label: 'Thank-yous & gifts', when: (s) => !s.noThankYous && (s.isPast || s.giftsAsked),
      // Every yes thanked or skipped: a skip is her answer. The value still counts only the thanked (audit DL11).
      done: (s) => s.yes > 0 && s.allSettled,
      // Past, with no named yes, there is nobody to mark: the step stays on the page, unlit, and does not hold the rest.
      now: (s) => !(s.yes > 0 && s.allSettled) && (s.yes > 0 || !s.isPast),
      value: (s) => (s.yes ? s.thanked + ' of ' + s.yes : '') },
    { k: 'recap', label: 'The recap for guests', when: (s) => s.isPast || s.albumAsked,
      done: (s) => s.recapLive && !s.recapDirty,
      value: (s) => s.recapState },
    { k: 'turnout', label: 'How many came', when: (s) => s.isPast && s.planned > 0,
      done: (s) => s.reconciled,
      value: (s) => (s.reconciled && s.actual != null ? s.actual + ' of ' + s.planned : s.planned + ' planned') },
    { k: 'lesson', label: 'For next time', when: (s) => s.isPast,
      // Never now while another step is open (Q4).
      now: (s) => !s.lesson && s.othersDone,
      done: (s) => !!s.lesson,
      value: (s) => s.lesson },
  ],
  action: (s, current) => {
    if (current === 'thanks') return { step: 'thanks', kind: 'thanks', label: 'Write the thank-yous' };
    if (current === 'recap') return { step: 'recap', kind: 'recap', label: 'Preview what guests see' };
    if (current === 'turnout') return { step: 'turnout', kind: 'turnout', label: 'Record it' };
    if (current === 'lesson') return { step: 'lesson', kind: 'lesson', label: 'Save it' };
    return null;
  },
};

/**
 * The state After's path reads.
 * @param {object} ev       the event
 * @param {object} o
 * @param {boolean} o.isPast        lib/closeoutIntel isPastEvent, the tense authority
 * @param {object} o.profile        the host profile (hostIntelligence)
 * @param {number} o.planned        the shell's own headcount (guestNumber)
 * @param {boolean} o.giftsAsked    the after-gifts route opened After
 * @param {boolean} o.albumAsked    the after-album route opened After
 * @param {string} o.recapDraft     the recap note as typed (defaults to the saved one)
 * @param {string} o.albumDraft     the album link as typed (defaults to the saved one)
 */
export function afterPathState(ev, { isPast = false, profile = null, planned = 0, giftsAsked = false, albumAsked = false, recapDraft, albumDraft } = {}) {
  const e = ev || {};
  const yesGuests = (Array.isArray(e.guests) ? e.guests : []).filter((g) => named(g) && g.rsvp === 'Yes');
  const savedNote = String(e.recapNote || '').trim();
  const savedAlbum = String(e.albumUrl || '').trim();
  const note = recapDraft == null ? savedNote : String(recapDraft).trim();
  const album = albumDraft == null ? savedAlbum : String(albumDraft).trim();
  const recapDirty = note !== savedNote || album !== savedAlbum;
  const recapLive = !!(e.recapNote || e.albumUrl);
  const s = {
    isPast: !!isPast,
    noThankYous: !!(mourningPlan(e) || {}).noThankYous,
    giftsAsked: !!giftsAsked,
    albumAsked: !!albumAsked,
    yes: yesGuests.length,
    thanked: yesGuests.filter((g) => g.thankYouSent === true).length,
    allSettled: yesGuests.every((g) => g.thankYouSent === true || g.thankYouSkipped === true),
    recapLive,
    recapDirty,
    recapState: recapLive && !recapDirty ? 'on the invite link' : recapDirty ? 'not published' : 'not started',
    planned: Number(planned) || 0,
    reconciled: safe(() => isReconciled(profile, e.id), false),
    actual: recordedTurnout(profile, e.id),
    lesson: safe(() => getLesson(e), ''),
  };
  // Q4: the lesson waits for every other step that applies to be done.
  const others = AFTER_PART.steps.filter((st) => st.k !== 'lesson' && (!st.when || st.when(s)));
  s.othersDone = !afterOpenStep(others, s);
  return s;
}

/** The first of these steps that is still asked of her, or undefined when After is at its end. */
export function afterOpenStep(steps, s) {
  return steps.find((st) => (st.now ? st.now(s) : !st.done(s)));
}

/** Which After step a resolved route is about: after-gifts → thanks, after-album → recap. */
export function afterStepFor(r) {
  if (!r || r.kind !== 'stage:after') return null;
  if (r.focus === 'gifts') return 'thanks';
  if (r.focus === 'album') return 'recap';
  return null;
}
