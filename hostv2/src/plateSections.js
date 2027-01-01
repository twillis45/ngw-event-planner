// ─── WHAT THE RIGHT PLATE LISTS FOR A DOOR WITH NO STEP PATH (owner 12/15/2026, 12:54: "do we have the right filling with the sections listed
// for if it rains, messages, split etc like we do for food, money, hiring etc? otherwise we are talking about an extra click of the door
// when we could use the space available") ──────────────────────────────────────────────────────────────────────────────────────────────
// A door with a Start to finish page (partPathFor, SECTION_PAGE) fills its plate from that path. A door without one fills it from HERE: the
// page's own sections, named once, in the page's own words, with a one-line summary read from the same state the page reads. The page draws
// its headings from the same labels (each door's module below, or its sheet), so the plate and the page cannot drift; where the page hard-coded
// a heading it now imports the constant, and the spec (e2e/everyPlateIsFilled.spec.mjs) proves each row's label is a heading on the full page.
//
// Pure: every input is handed in by the shell (which owns the state), so this file reads nothing and writes nothing. A row has NO done mark and
// no step state: these pages have no ordered path, so the plate says "On this page", never "Start to finish", and never a count it cannot prove.
// Returns { title, rows: [{ k, label, sub? }] } or null when the door has no section list of its own (the plate keeps its one line).
import { updatesSections } from '@app/guestsKit/updatesSections';
import { splitSections } from './CostSplitSheet.jsx';
import { familySections } from './FamilyLinkSheet.jsx';
import { cohostsHeadline } from '@app/lib/sectionHeadlines';
import { COHOSTS_HOW } from './CohostsSheet.jsx';
import { MEAL_PLANS } from '@app/lib/tripMeals';
import { STUCK_LABEL } from './NeuStuck.jsx';
import { headingMap } from './headingRows.js';
import { HELPERS_ADD } from './HelpersPartPage.jsx';

export const PLATE_ON_PAGE = 'On this page';

// If it rains: the sheet's own headings. `note` is the neu sheet's wording (the plate is only drawn beside the sidebar, which is neu).
export const RAIN_HEADINGS = [{ k: 'backup', label: 'Your backup' }, { k: 'note', label: 'A note to guests about the weather' }, { k: 'sky', label: 'Watch the sky for me' }];
export const RAIN_LABEL = headingMap(RAIN_HEADINGS);
export const rainSizedLabel = (guests) => 'Sized to your ' + (guests || 'crowd');
export function rainSections({ event, wx, guests, tips }) {
  return [
    { k: 'backup', label: RAIN_LABEL.backup, sub: event.rainPlan ? String(event.rainPlan) : 'None named yet' },
    ...(event.rainPlan ? [{ k: 'note', label: RAIN_LABEL.note, sub: 'Guests, helpers and vendors' }] : []),
    ...(!(wx && wx._sample) ? [{ k: 'sky', label: RAIN_LABEL.sky }] : []),
    ...((tips || []).length ? [{ k: 'sized', label: rainSizedLabel(guests), sub: tips.length + (tips.length === 1 ? ' adjustment' : ' adjustments') }] : []),
  ];
}

// Your days (a trip): the meals around the dinner. `trip` is the shell's tripModel; null when the destination toolkit is locked (the page then shows its hero alone).
export const DAYS_HEADINGS = [{ k: 'meals', label: 'How do the other meals work?' }, { k: 'kitchen', label: 'Is there a kitchen?' }, { k: 'byDay', label: 'Day by day' }];
export const DAYS_LABEL = headingMap(DAYS_HEADINGS);
export const daysPlanLabel = (event) => (/couple/i.test(String((event && event.type) || '')) ? 'The trip plan' : 'The weekend plan');
// `plan` is the shell's read of the day-by-day program block ({ locked, host }), null when the page draws none; the page draws it under daysPlanLabel.
export function daysSections(trip, daysPlan, event) {
  const program = daysPlan ? [{ k: 'plan', label: daysPlanLabel(event), sub: daysPlan.locked ? 'Opens with the One-Event Pass' : daysPlan.host ? 'Yours' : 'Proposed by the app' }] : [];
  if (!trip || !trip.meals) return program;
  const m = trip.meals;
  const plan = MEAL_PLANS.find((p) => p.id === m.plan);
  return [
    ...(trip.cel ? [{ k: 'dinner', label: trip.title, sub: 'The dinner is its own plan' }] : []),
    { k: 'meals', label: DAYS_LABEL.meals, sub: plan ? plan.label : 'Not picked yet' },
    ...(m.kitchen == null ? [{ k: 'kitchen', label: DAYS_LABEL.kitchen, sub: 'Not answered yet' }] : []),
    ...(m.plan ? [{ k: 'byDay', label: DAYS_LABEL.byDay, sub: m.planned + ' of ' + m.total + ' meals planned' }] : []),
    ...program,
  ];
}

/**
 * @param {string} k   the door ('messages', 'split', 'rain', 'family', 'cohosts', 'settings', 'help', 'days')
 * @param {object} c   what the shell hands in: { event, signedIn, hostHasPhotos, plan, wx, guests, tips, trip, settingsKeys, stuck, blocked }
 */
export function plateSectionsFor(k, c) {
  const rows = (() => {
    switch (k) {
      case 'messages': return updatesSections(c.event, { hostHasPhotos: !!c.hostHasPhotos });
      case 'split': return splitSections(c.event, c.plan);
      case 'rain': return rainSections({ event: c.event, wx: c.wx, guests: c.guests, tips: c.tips });
      case 'family': return familySections(c.event, { signedIn: !!c.signedIn, blocked: !!c.blocked });
      case 'cohosts': { if (!c.signedIn) return [{ k: 'how', label: COHOSTS_HOW }]; const h = cohostsHeadline({ isCohost: !!c.event._cohostOf }); return [{ k: 'who', label: h.label, sub: c.event._cohostOf ? h.figure : undefined }]; }
      case 'settings': return c.settingsKeys || [];
      case 'help': return c.stuck || [];
      case 'helpers': return [{ k: 'add', label: HELPERS_ADD }];   // asked only with nobody helping (no steps)
      case 'days': return daysSections(c.trip, c.daysPlan, c.event);
      default: return [];
    }
  })();
  return rows.length ? { title: PLATE_ON_PAGE, rows } : null;
}
