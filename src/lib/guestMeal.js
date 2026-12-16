// ─── ONE READER FOR A GUEST'S MEAL (owner, 12/15/2026: "default guests to standard meal") ───
// A guest who has not chosen a meal eats the standard one. '' , a missing field and the old '—'
// ("not answered", what an untouched RSVP form used to send) all read as Standard, here and
// nowhere else: the food tally, the table breakdown, the guest sheet's picker. Stored data is
// never rewritten; the default is applied when a guest is read, so old guests are right too.
// A meal the guest (or the host) chose keeps. Standard is the first entry of MEALS, the same
// list the RSVP form and the guest sheet offer (lib/dietOptions); nothing is invented here.
import { MEALS } from './dietOptions';

export const STANDARD_MEAL = MEALS.find((m) => m === 'Standard') || MEALS[0];

const pick = (v) => { const s = String(v == null ? '' : v).trim(); return s && s !== '—' ? s : STANDARD_MEAL; };

/** The meal a guest eats: their pick, else Standard. */
export const guestMeal = (g) => pick(g && g.meal);

/** The meal a guest's plus-one eats: their pick, else Standard. Read only when a plus-one is named. */
export const plusOneMeal = (g) => pick(g && g.plusOneMeal);
