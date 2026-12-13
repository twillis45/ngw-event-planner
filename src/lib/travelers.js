// travelers — who is going on a trip for two, and what each needs (owner 12/13/2026). PURE.
// Holds a NAME as it is on the ID, a passport EXPIRY DATE and a birthday: never a passport, ID or loyalty number, which
// the app has no business keeping. Allergies and diets are two lists, each holding several, in the vocabulary the food
// plan already reads (lib/dietRows), and they are written to the food plan's own answers so the menu sees them.
import { ALLERGY_OPTIONS } from './dietOptions';
import { answerList } from './decisionType';

export const TRAVELER_ALLERGIES = ALLERGY_OPTIONS;
export const TRAVELER_DIETS = Object.freeze(['Vegetarian', 'Vegan', 'Pescatarian', 'Gluten-free', 'Dairy-free', 'Halal', 'Kosher', 'Alcohol-free']);

const s = (v) => String(v == null ? '' : v).trim();

export function travelersOf(event) {
  const have = Array.isArray(event && event.travelers) ? event.travelers : [];
  return [0, 1].map((i) => {
    const t = have[i] && typeof have[i] === 'object' ? have[i] : {};
    return {
      name: s(t.name), birthday: s(t.birthday), passportExpiry: s(t.passportExpiry),
      allergies: answerList(t.allergies), diets: answerList(t.diets), access: s(t.access), emergency: s(t.emergency),
    };
  });
}

export const setTraveler = (travelers, i, patch) => travelers.map((t, j) => (j === i ? { ...t, ...patch } : t));
export const toggleIn = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

// What the two of them eat becomes the food plan's answers, apart: allergies on `allergies`, diets on `dietary`.
export function travelerFoodPatch(event, travelers) {
  const fc = (event && event.foodChoices && typeof event.foodChoices === 'object') ? event.foodChoices : {};
  const union = (k) => [...new Set(travelers.flatMap((t) => t[k]))];
  return { foodChoices: { ...fc, allergies: union('allergies'), dietary: union('diets') } };
}

const iso = (v) => (/^\d{4}-\d{2}-\d{2}/.test(String(v || '')) ? String(v).slice(0, 10) : null);
const plusSixMonths = (d) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCMonth(x.getUTCMonth() + 6); return x.toISOString().slice(0, 10); };
const abroad = (ev) => { const c = s(ev && ev.venueCountry).toUpperCase(); return !!c && c !== 'US' && c !== 'USA'; };

// What is missing or short, said once and plainly. Only when the trip leaves the country; no number is ever asked for.
export function travelerGaps(event, travelers) {
  if (!abroad(event)) return [];
  const out = [];
  const end = iso(event.endDate) || iso(event.date);
  if (travelers.some((t) => !t.name)) out.push({ who: 'Both of you', text: 'Add each traveler’s name as it is on their passport, so a booking matches it.' });
  travelers.forEach((t, i) => {
    const exp = iso(t.passportExpiry);
    if (!exp || !end) return;
    const who = t.name || 'Traveler ' + (i + 1);
    if (exp < end) out.push({ who, text: 'Passport expires before the trip ends. Renewing takes weeks, so start now.' });
    else if (exp < plusSixMonths(end)) out.push({ who, text: 'Passport is valid for less than six months past the trip. Some destinations require six months, so check yours.' });
  });
  return out;
}
