// ONE LIST of what a guest eats, what rules they keep, and what they're
// allergic to (owner, 11/25/2026: "Dietary options are missing, and allergies
// need to be separated from dietary options"). The guest's RSVP form and the
// host's guest sheet ask from these same lists, and save to the same fields:
// g.meal, g.diets and g.allergens, which the food plan and helper asks read.
//
// Moved here unchanged from hostv2/src/InviteV2.jsx, where they were authored
// (host request 2026-07-12): ALLERGENS is the FDA "big-9"; DIET_RULES are rules
// and preferences, softer than the same-named allergen (the host sees both).
export const MEALS = Object.freeze(['Standard', 'Vegetarian', 'Vegan', 'Pescatarian']);
export const ALLERGENS = Object.freeze(['Peanut', 'Tree nuts', 'Milk', 'Egg', 'Fish', 'Shellfish', 'Soy', 'Wheat / gluten', 'Sesame']);
export const DIET_RULES = Object.freeze(['Gluten-free', 'Dairy-free', 'Halal', 'Kosher', 'No alcohol']);

// The allergy chips a playbook's Allergies decision offers (owner, 12/13/2026:
// "Dietary needs aren't allergies"). Every string is a DIET_KEYWORDS key, so a
// tick flags the lines it affects; 'Celiac' is the medical gluten need and
// 'Milk allergy' the dairy allergy, both distinct from the diet choices
// Gluten-free and Dairy-free, which are preferences.
export const ALLERGY_OPTIONS = Object.freeze(['Nut allergy', 'Shellfish', 'Egg allergy', 'Milk allergy', 'Soy allergy', 'Fish allergy', 'Sesame allergy', 'Celiac']);

// THE CELIAC WORD, once: every web reader that asks "does this say celiac?" reads these.
// TWIN: backend/app/outward.py CELIAC_WORDS (test_allergy_words_are_the_apps.py holds them equal).
export const CELIAC_WORDS = Object.freeze(['celiac', 'coeliac']);
export const [CELIAC_US] = CELIAC_WORDS;
export const CELIAC_PATTERN = CELIAC_WORDS.join('|');
const CELIAC_ALONE = new RegExp(`^\\s*(${CELIAC_PATTERN})\\s*$`, 'i');
const CELIAC_WITHIN = new RegExp(`\\b(${CELIAC_PATTERN})\\b`, 'i');
/** The whole text is the word (a count the host named "Celiac"). */
export const isCeliacWord = (text) => CELIAC_ALONE.test(text);
/** The word is somewhere in the text. */
export const mentionsCeliac = (text) => CELIAC_WITHIN.test(text);
