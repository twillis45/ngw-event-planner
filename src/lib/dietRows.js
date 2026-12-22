import { guestMeal, plusOneMeal } from './guestMeal';
import { answerList } from './decisionType';
import { ALLERGY_OPTIONS } from './dietOptions';
// ─── THIRTEEN STEPPERS, OR TWO AND A DOOR ────────────────────────────────────
//
// The same dietary control renders on two surfaces, and until now they disagreed
// about how much of it to show. Measured on the Santa Fe 80th:
//
//   food sheet      Vegetarian · Vegan · "+ 11 more — Pescatarian · Gluten-free
//                   · Dairy-free · Nut allergy …" · "+ Other"
//   Calls to make   all thirteen steppers, expanded, every time
//
// Thirteen −/+ rows is most of a phone screen spent on questions the host has
// not been asked and mostly will not answer. The food sheet already had the
// right shape; the Calls editor was a second hand-rolled copy that never got it.
//
// THIS FINISHES A CONSOLIDATION THAT WAS HALF DONE. The 2026-07-11 food-plan
// audit found the TAG LIST hand-typed in three places and merged it into one
// `DIET_TAGS`. It did not merge the ORDERING AND PARTITION rule, so the
// vocabulary stayed in sync while the behaviour drifted. The list lives here now
// with the rule that reads it, because a vocabulary and the rule for showing it
// are one fact, and splitting them is how they came apart the first time.
//
// Corrected to 'Shellfish' (not legacy's 'Shellfish allergy'): the engine's own
// DIET_KEYWORDS table in lib/playbooks keys on 'Shellfish', so legacy's own
// guest-facing label silently never flags a shellfish line. That is a
// pre-existing legacy bug, not parity worth reproducing. The tags with no
// DIET_KEYWORDS entry (Egg/Soy allergy, Diabetic-friendly) still count toward
// headcount tracking — the same honest limit legacy has for those.
// Fish allergy and Sesame allergy (owner OK, 12/2/2026) count the invite
// allergens Fish and Sesame; the keyword table already flags lines for both.
export const DIET_TAGS = Object.freeze([
  'Vegetarian', 'Vegan', 'Pescatarian', 'Gluten-free', 'Dairy-free', 'Nut allergy',
  'Shellfish', 'Halal', 'Kosher', 'Alcohol-free', 'Egg allergy', 'Soy allergy',
  'Fish allergy', 'Sesame allergy', 'Milk allergy',
  'Diabetic-friendly',
]);

// The invite's answers (dietOptions ALLERGENS, DIET_RULES) whose words are not
// a tag's own (owner OK, 12/2/2026). Without these a guest who picked "Peanut"
// or "No alcohol" counted toward nothing.
const ANSWER_TAGS = Object.freeze({
  peanut: 'Nut allergy', peanuts: 'Nut allergy', 'tree nuts': 'Nut allergy', 'tree nut': 'Nut allergy',
  milk: 'Milk allergy', 'milk allergy': 'Milk allergy', 'wheat / gluten': 'Gluten-free', wheat: 'Gluten-free', gluten: 'Gluten-free',
  'no alcohol': 'Alcohol-free',
  celiac: 'Gluten-free', coeliac: 'Gluten-free', 'celiac disease': 'Gluten-free',
});

const countOf = (map, k) => Number((map || {})[k]) || 0;

// A phrase ("severe nut allergy", "allergic to peanuts", "no nuts", "celiac")
// names an allergen inside other words. Word boundaries, so "nutmeg", "coconut",
// "doughnut" and "fishing trip" name nothing. Shellfish is listed before fish,
// and `\bfish\b` cannot match inside "shellfish".
const PHRASE_TAGS = Object.freeze([
  ['Nut allergy', /\b(peanuts?|tree ?nuts?|nuts?|almonds?|cashews?|walnuts?|pecans?|pistachios?|hazelnuts?)\b/i],
  ['Shellfish', /\b(shellfish|shrimps?|crabs?|lobsters?|clams?|oysters?|mussels?|scallops?|prawns?)\b/i],
  ['Fish allergy', /\bfish\b/i],
  ['Gluten-free', /\b(gluten|celiac|coeliac|wheat)\b/i],
  ['Milk allergy', /\b(milk allergy|dairy allergy|allergic to (milk|dairy))\b/i],
  ['Dairy-free', /\b(dairy|lactose)\b/i],
  ['Egg allergy', /\beggs?\b/i],
  ['Soy allergy', /\b(soya?|tofu|edamame)\b/i],
  ['Sesame allergy', /\b(sesame|tahini)\b/i],
  ['Vegan', /\bvegan\b/i],
  ['Vegetarian', /\b(vegetarian|veggie)\b/i],
  ['Pescatarian', /\b(pescatarian|pescetarian)\b/i],
  ['Alcohol-free', /\b(no alcohol|alcohol[- ]free|teetotal)\b/i],
  ['Halal', /\bhalal\b/i],
  ['Kosher', /\bkosher\b/i],
]);
/** Every DIET_TAG a phrase names, in PHRASE_TAGS order. */
const phraseTags = (s) => PHRASE_TAGS.filter(([, re]) => re.test(String(s || ''))).map(([tag]) => tag);

// A guest's free text ("gluten free please", a meal pick, an invite chip) → a
// DIET_TAG, or null. Moved here from HostShellV2 (parity: App.js:10831, tagFor)
// so the vocabulary and the rule that reads guests into it are one file.
const directTagFor = (s) => {
  const t = String(s || '').trim().toLowerCase();
  if (!t) return null;
  if (ANSWER_TAGS[t]) return ANSWER_TAGS[t];
  return DIET_TAGS.find((tag) => {
    const tl = tag.toLowerCase();
    return tl === t || tl.startsWith(t) || (t.length > 2 && tl.startsWith(t.replace(/ (allergy|free)$/, '')));
  }) || null;
};
export const dietTagFor = (s) => directTagFor(s) || phraseTags(s)[0] || null;
/** EVERY tag a phrase names ("nut allergy and vegetarian" is two), where dietTagFor keeps one. */
export const dietTagsFor = (s) => [...new Set([directTagFor(s), ...phraseTags(s)].filter(Boolean))];

// A meal pick's tag, or null. A meal is a dish or a meal type, never an
// allergy by prefix (owner, 12/12/2026): the meal "Fish" read as "Fish
// allergy" because the tag starts with the word. An allergy tags a meal only
// when the meal is its exact name.
export const mealTagFor = (meal) => {
  const m = String(meal || '').trim();
  if (!m || m === '—') return null;
  const tag = directTagFor(m);
  if (tag && ALLERGY_TAGS.includes(tag) && tag.toLowerCase() !== m.toLowerCase()) return null;
  return tag;
};

// ─── ONE READER OF "WHAT DOES THIS PERSON NEED TO AVOID" ─────────────────────
// Every capture field a guest's needs can live in (needs, allergens, diets,
// meal) and a plus-one's (plusOneNeeds, plusOneMeal), read once. A guest and
// their plus-one are two people, two heads. Readers that count, alert, draft
// or flag read this instead of each picking its own fields. It does not skip
// anyone who said no: whether that matters is each reader's call.
// A short answer ("Peanut", "Veg") is one tag; a phrase may name several.
const tagsOfPart = (p) => [...new Set([directTagFor(p), ...phraseTags(p)].filter(Boolean))];
// What a word means when the guest gave it AS an allergen: "Dairy" and "Milk" are the Milk allergy there,
// never the diet Dairy-free (owner, 12/13/2026).
const allergenTag = (t) => (t === 'Dairy-free' ? 'Milk allergy' : t);
// AN ALLERGY OUTSIDE THE FIXED LIST IS STILL AN ALLERGY (owner, 12/22/2026: "Allergies are dangerous"). A structured allergen the tags do not
// name ("Mustard"), or a note that says it in words ("allergic to strawberries", "carries an epipen", "severe food allergy"), is an allergy
// that is known and not yet noted. "No allergies" says the opposite and counts for nothing.
export const OTHER_ALLERGY = 'Other allergy';
export const ALLERGY_WORDS = /allerg|epipen|anaphyl/i;
// A DENIAL IS A WHOLE REPLY, never a word near "allergy": "no allergies except kiwi" and "strawberry allergy. No other allergies" name one.
const DENIAL = /^\W*(i have |we have |has |have )?(no|none|nil|zero|without|not|non)[\s-]*((any|known|food|other|to report)[\s-]+)*(allerg(y|ies|ic|ens?))(\s+to\s+(anything|any\s+foods?|report))?\W*$/i;
const isDenial = (t) => DENIAL.test(String(t || '').trim());
export const allergyWordsIn = (text) => ALLERGY_WORDS.test(String(text || '')) && !isDenial(text);
const FILLER = /\b(allergic|allergy|allergies|allergen|allergens|epipen|anaphylaxis|anaphylactic|severe|food|foods|to|a|an|the|i|we|has|have|carries|carry|and|with|my|is|are|also|reaction|reactions|from|of)\b/gi;
const normAllergy = (t) => String(t || '').toLowerCase().replace(FILLER, ' ').replace(/[^a-z0-9' -]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
/** One tag per allergy the list cannot name, keyed by its normalized words, so noting one never covers the next. */
export const otherAllergyTag = (norm) => OTHER_ALLERGY + ': ' + norm;
export const otherAllergyName = (tag) => String(tag).slice(OTHER_ALLERGY.length + 2);
/** Every tag counted as an allergy: the named ones, and one per allergy the list cannot name. */
export const isAllergyTag = (k) => ALLERGY_TAGS.includes(k) || String(k).startsWith(OTHER_ALLERGY + ': ');
/** The unnamed allergies a reply states, as normalized words, read from the WHOLE text (not comma parts): "no allergies, except kiwi" names kiwi;
 *  "kiwi, shellfish allergy" and "allergic to kiwi, mango" name kiwi and mango; "severe food allergy" is itself. */
const PART_SPLIT = /[,;.&/+\n()]|\b(?:and|or|plus)\b/i;
const CONNECTOR = /^\W*(but|except|excluding|besides|other than|apart from|aside from|just|only)\b\W*/i;
const REACTION = /^\W*((?:\S+\s+){0,2}\S+)\s+(?:makes?|gives?|causes?)\b.*$/i;   // "kiwi makes her sick" -> kiwi
const NEGATORY = /^\W*(no|none|nil|nope|not|nothing|n\/a|na|thanks?|thank you|all good|fine|ok|okay)\b/i;
const otherAllergiesOf = (whole, tagsOf) => {
  const text = String(whole || '');
  if (!ALLERGY_WORDS.test(text) || isDenial(text)) return [];
  const parts = text.split(PART_SPLIT).filter((x) => x && x.trim());
  const denied = parts.some(isDenial);
  // After a denial, anything else the reply says is an exception ("no allergies; kiwi"), unless it is one more denial ("none", "no restrictions").
  const listing = parts.some((x) => !isDenial(x) && (ALLERGY_WORDS.test(x) || CONNECTOR.test(x) || (denied && !NEGATORY.test(x))));
  if (!listing) return [];
  const out = [];
  for (const part of parts) {
    if (isDenial(part) || (denied && NEGATORY.test(part) && !CONNECTOR.test(part))) continue;
    const words = ALLERGY_WORDS.test(part);
    const r = normAllergy(part.replace(CONNECTOR, ' ').replace(REACTION, '$1'));
    if (!r) continue;
    const ts = tagsOf(r);
    if (ts.some((t) => ALLERGY_TAGS.includes(t))) continue;     // a named allergy: counted as its tag
    if (!words && ts.length) continue;                          // a diet in the list ("and vegetarian")
    out.push(r);
  }
  return out.length ? out : (normAllergy(text) ? [] : [text.toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 120)]);
};
const personOf = (who, name, noteParts, structured, meal, text, allergenParts = []) => {
  const tags = new Set();
  const asAllergy = new Set();
  const items = [];
  const otherAllergies = new Set();
  for (const p of [...noteParts, ...structured, ...allergenParts].map((x) => String(x || '').trim()).filter(Boolean)) {
    if (!items.some((i) => i.toLowerCase() === p.toLowerCase())) items.push(p);
    if (allergenParts.includes(p)) {
      // Each item of a list is its own allergen ("shellfish or kiwi"): the one the tags name never hides the one they do not.
      const addIt = (ts, raw) => { ts.forEach((t) => { tags.add(t); asAllergy.add(t); }); if (!ts.length) { const n = normAllergy(raw) || String(raw).toLowerCase().trim(); if (n) otherAllergies.add(n); } };
      const its = p.split(PART_SPLIT).map((x) => x.trim()).filter(Boolean);
      if (its.length < 2) addIt(tagsOfPart(p).map(allergenTag), p);
      else { tagsOfPart(p).map(allergenTag).forEach((t) => { tags.add(t); asAllergy.add(t); }); its.forEach((x) => addIt(tagsOfPart(x).map(allergenTag), x)); }
    }
    else { const ts = tagsOfPart(p); ts.forEach((t) => tags.add(t)); if (!noteParts.includes(p)) otherAllergiesOf(p, tagsOfPart).forEach((n) => otherAllergies.add(n)); }
  }
  otherAllergiesOf(text, tagsOfPart).forEach((n) => otherAllergies.add(n));
  const m = String(meal || '').trim();
  // A meal is a dish she chose, not a need: only a diet name tags it
  // ("Vegetarian"); "Shrimp pasta" is not a shellfish allergy.
  const mealTag = mealTagFor(m);
  const mealTags = mealTag ? [mealTag] : [];
  mealTags.forEach((t) => tags.add(t));
  const all = [...tags].sort((a, b) => DIET_TAGS.indexOf(a) - DIET_TAGS.indexOf(b));
  return { who, name, tags: all, allergies: all.filter((t) => ALLERGY_TAGS.includes(t) || asAllergy.has(t)), otherAllergies: [...otherAllergies].map(otherAllergyTag), text, items, meal: m };
};
/**
 * The people a guest row stands for, each with the DIET_TAGS they need
 * (`tags`), the ALLERGY_TAGS among them (`allergies`), their raw notes (`text`),
 * every distinct thing written for them (`items`) and their `meal`. The plus-one
 * is listed only when they have notes or a meal.
 */
export function personNeeds(guest) {
  const g = guest || {};
  const name = String(g.name || '').trim();
  const list = (a) => (Array.isArray(a) ? a : []);
  const out = [personOf('guest', name, String(g.needs || '').split(','), list(g.diets), g.meal, String(g.needs || '').trim(), list(g.allergens))];
  const po = String(g.plusOneNeeds || '').trim();
  const poMeal = String(g.plusOneMeal || '').trim();
  if (po || (poMeal && poMeal !== '—')) {
    out.push(personOf('plusOne', (name || 'A guest') + ' +1', po.split(','), [], poMeal, po));
  }
  return out;
}

// ─── THE GUEST ROWS COUNT, IN EITHER MODE (Wanda audit P0-13, 11/22/2026) ──
// A headcount event can still carry guest rows, and a row's meal ("Vegetarian",
// "Gluten-free") is a dietary fact about a person who is coming. Each row that
// has not said no counts once per tag, from its needs, its plus-one's needs,
// its meal, and the invite's structured diet and allergen chips.
export function guestDietCounts(event) {
  const out = {};
  for (const g of (Array.isArray(event && event.guests) ? event.guests : [])) {
    if (!g || /^n/i.test(String(g.rsvp || ''))) continue;
    // Per person, not per row: guest Peanut + plus-one "nut allergy" is two heads.
    for (const p of personNeeds(g)) for (const tag of p.tags) out[tag] = (out[tag] || 0) + 1;
  }
  return out;
}

/** guestDietCounts plus the pseudo-tag for an allergy the list cannot name. For the allergy readers only: the diet rows never see it. */
export function guestNeedCounts(event) {
  const out = { ...guestDietCounts(event) };
  for (const g of (Array.isArray(event && event.guests) ? event.guests : [])) {
    if (!g || /^n/i.test(String(g.rsvp || ''))) continue;
    for (const p of personNeeds(g)) for (const t of p.otherAllergies) out[t] = (out[t] || 0) + 1;
  }
  return out;
}

/** Guests who are coming (or have not answered) and have given no dietary word at all: no notes, no chips, no meal (the diet step's "3 haven't said"). */
export function guestsSilentOnDiet(event) {
  let n = 0;
  for (const g of (Array.isArray(event && event.guests) ? event.guests : [])) {
    if (!g || /^n/i.test(String(g.rsvp || ''))) continue;
    const people = personNeeds(g);
    if (people.every((p) => !p.items.length && !p.meal && !p.tags.length)) n += 1;
  }
  return n;
}

// The allergies: a reported one is a safety fact, not a preference. Gluten-free
// is one (owner, 12/6/2026: "add celiac"): a celiac guest is not a preference.
export const ALLERGY_TAGS = Object.freeze(['Nut allergy', 'Shellfish', 'Egg allergy', 'Soy allergy', 'Fish allergy', 'Sesame allergy', 'Milk allergy', 'Gluten-free']);

// ─── TWO LISTS, NEVER ONE (owner, 12/13/2026) ────────────────────────────────
// The food step's answers: the Allergies decision's list, and the Diets list.
// An allergy an older event stored on the combined `dietary` answer is still an
// allergy by its name (ALLERGY_TAGS, the Allergies decision's own chips).
// Gluten-free ticked in the Dietary answer is a DIET (older playbooks and the trip's travelers write it): only the Celiac chip is the allergy (owner, 12/22/2026).
export const isAllergyChoice = (o) => ALLERGY_OPTIONS.includes(String(o)) || (ALLERGY_TAGS.includes(String(o)) && String(o) !== 'Gluten-free');
const _fc = (event) => ((event && event.foodChoices && typeof event.foodChoices === 'object') ? event.foodChoices : {});
/** Every allergy the host ticked, in order, from the Allergies answer and any allergy kept on the old combined answer. */
// The two keys that settle the allergies (owner, 12/22/2026), one word table. Where no allergy is known "Nobody" is true; where one is
// known only "Those are all of them" is, and it claims no more than the list in front of the host.
export const NOBODY_ALLERGY_LABEL = 'Nobody has an allergy — noted';
export const ALL_ALLERGIES_LABEL = 'Those are all of them — noted';
/** The allergies the HOST has named: chips picked on the Allergies call, plus any allergy row she gave a count. The one reader (the cook's note, allergyKnown). */
export const hostAllergyNames = (event) => {
  const host = (event && event.dietCounts && typeof event.dietCounts === 'object') ? event.dietCounts : {};
  // A custom entry the host typed on the food sheet ("Peanut allergy") is an allergy by its own words, whatever the list names.
  return [...new Set([...allergyChoicesOf(event), ...Object.keys(host).filter((k) => Number(host[k]) > 0 && (ALLERGY_OPTIONS.includes(k) || (!DIET_TAGS.includes(k) && allergyWordsIn(k))))])];
};
// A chip the host picked covers the reply that names the same thing; "Celiac" also covers a reply that asks for Gluten-free (the stricter care
// covers the looser ask, never the reverse).
const CHIP_COVERS = Object.freeze({ Celiac: ['Gluten-free'] });
export const allergiesNamedBy = (event) => {
  if (event && event.allergiesAskAgain) return [];   // a copy's picks are last time's: visible, but they answer nothing until she confirms
  const named = allergyChoicesOf(event);
  return [...new Set([...named, ...named.flatMap((c) => CHIP_COVERS[c] || [])])];
};
export const allergyChoicesOf = (event) => [...answerList(_fc(event).allergies), ...answerList(_fc(event).dietary).filter(isAllergyChoice)];
/** Every diet or meal type the host ticked: the Dietary answer without its allergies. */
export const dietChoicesOf = (event) => answerList(_fc(event).dietary).filter((o) => !isAllergyChoice(o));
/**
 * The ONE dietary count every surface reads: the host's own tally wins for any
 * tag she has given a number to (zero included: she can correct a guest who
 * tapped Vegetarian by mistake); every other tag comes from the guest rows.
 * EXCEPT AN ALLERGY (owner, 12/6/2026: a guest's shellfish allergy read as 0
 * because the host had set Shellfish to 0): a host's lower number cannot erase
 * an allergy a guest reported, so an allergy counts the higher of the two.
 */
export function dietCountsFor(event) {
  const host = (event && event.dietCounts && typeof event.dietCounts === 'object') ? event.dietCounts : {};
  const merged = { ...guestDietCounts(event) };
  for (const [k, v] of Object.entries(host)) {
    merged[k] = ALLERGY_TAGS.includes(k) ? Math.max(Number(v) || 0, merged[k] || 0) : Number(v) || 0;
  }
  return merged;
}

// ─── A NEED REPORTED AFTER NOTING REOPENS IT (owner, 12/6/2026) ──────────────
// "Guest replied as shellfish allergy and app ignored after food and shopping
// was marked done." Noting dietary needs now records which guest-reported
// needs it covered (dietaryNotedTags). A need a guest reports later, that the
// host has neither noted nor counted, is unnoted, and dietaryNoted reads false
// until she notes again. An event noted before this record existed can't say
// what she saw, so there only an ALLERGY she never counted reopens it: a
// preference she has likely seen stays noted rather than reopen every old plan.
/**
 * The guest-reported needs the host has not noted or counted, in DIET_TAGS order.
 * `kind` splits the two words (12/22/2026): 'diets' is every need that is not an allergy, 'allergies' only the safety
 * facts (ALLERGY_TAGS); omitted, both. Noting the diets never covers a guest's allergy, and the reverse.
 */
export function unnotedGuestNeeds(event, kind) {
  const guest = guestNeedCounts(event);
  const host = (event && event.dietCounts && typeof event.dietCounts === 'object') ? event.dietCounts : {};
  const recorded = Array.isArray(event && event.dietaryNotedTags);
  const noted = new Set(recorded ? event.dietaryNotedTags : []);
  const inKind = (k) => (kind === 'diets' ? !isAllergyTag(k) : kind === 'allergies' ? isAllergyTag(k) : true);
  const named = allergiesNamedBy(event);
  // A host's count covers the guest's reply of the same name, except Gluten-free: a diet count never says the guest is celiac.
  const counted = (k) => k !== 'Gluten-free' && !String(k).startsWith(OTHER_ALLERGY) && (Number(host[k]) || 0) > 0;
  const rank = (k) => (DIET_TAGS.indexOf(k) < 0 ? 999 : DIET_TAGS.indexOf(k));
  return Object.keys(guest).filter((k) => guest[k] > 0 && inKind(k) && !noted.has(k) && !named.includes(k) && !counted(k)
    && (recorded || !(event && event.dietaryNoted) || isAllergyTag(k)))
    .sort((a, b) => rank(a) - rank(b));
}
// TWO WORDS, NEVER ONE (owner, 12/13/2026 "Allergies are dangerous"; 12/22/2026). `dietaryNoted` is the DIETS' word
// (every plan stored with it before 12/22 keeps that meaning, so its diets stay settled and its allergies ask again,
// never the reverse); `allergiesNoted` is the allergies' own. Each patch records, in the one `dietaryNotedTags` list, the
// guest-reported needs of ITS kind it covered and keeps what the other word recorded; neither covers the other's.
// One writer of the list (kind: 'diets' | 'allergies' | undefined = every kind guests reported), so the three patches below
// state the flag they set and nothing else.
const _noted = (event, kind, flag) => {
  const guest = guestNeedCounts(event);
  const mine = Object.keys(guest).filter((k) => guest[k] > 0 && (!kind || (kind === 'diets' ? !isAllergyTag(k) : isAllergyTag(k))));
  const kept = (Array.isArray(event && event.dietaryNotedTags) ? event.dietaryNotedTags : []);
  return { ...flag, dietaryNotedTags: [...new Set([...kept, ...mine])] };
};
/** The patch the diets' "That's everyone — noted" writes: the diets are noted, the allergies are not, and a guest's allergy is not recorded as seen. */
export const notedDietsPatch = (event) => _noted(event, 'diets', { dietaryNoted: true });
/** The patch the reopen card's "Noted" writes: the needs guests reported are seen. It records them and sets neither word. */
export const notedRepliesPatch = (event) => _noted(event, undefined, null);
/** The patch the Allergies' own explicit answer writes ("Nobody has an allergy"): the allergies are noted, the diets are not. */
export const notedAllergiesPatch = (event) => _noted(event, 'allergies', { allergiesNoted: true, allergiesAskAgain: false });

/**
 * How the dietary steppers should be laid out for THIS event.
 *
 * Returns { active, quick, rest, customs, totalActive, flaggedCount }:
 *   active       every tag the host has already given a count to, customs
 *                included — these are answers and are NEVER hidden behind a
 *                disclosure, however many there are.
 *   quick        the first few UNANSWERED tags, offered inline.
 *   rest         the unanswered remainder, behind "+ N more" (empty when
 *                `expanded`).
 *   customs      host-typed diets that are not in DIET_TAGS.
 *   totalActive  heads covered by the active counts.
 *   flaggedCount how many DIET_TAGS carry a count — the number the summary
 *                lines read, kept here so two surfaces cannot count it
 *                differently.
 *
 * A COUNT IS AN ANSWER AND OUTRANKS THE FOLD. This is the same rule
 * `playbookDecisionOptions` applies to its gates — the host's own input is never
 * the thing that gets hidden — and it is why the partition cannot be a plain
 * `slice(0, 2)` over the whole vocabulary.
 */
export function dietRowsFor(event, opts = {}) {
  const expanded = opts.expanded === true;
  const quickCount = Number.isFinite(opts.quickCount) ? Math.max(0, opts.quickCount) : 2;
  const dc = dietCountsFor(event);

  const customs = Object.keys(dc).filter((d) => !DIET_TAGS.includes(d) && countOf(dc, d) > 0);
  const active = [...DIET_TAGS, ...customs].filter((d) => countOf(dc, d) > 0);
  // Compared lower-cased so a custom "vegetarian" cannot reappear as an
  // unanswered "Vegetarian" row beside the count it already has.
  const activeLower = new Set(active.map((d) => String(d).toLowerCase()));
  const inactive = DIET_TAGS.filter((d) => countOf(dc, d) <= 0 && !activeLower.has(d.toLowerCase()));

  return {
    active,
    quick: expanded ? inactive : inactive.slice(0, quickCount),
    rest: expanded ? [] : inactive.slice(quickCount),
    customs,
    totalActive: active.reduce((s, d) => s + countOf(dc, d), 0),
    flaggedCount: DIET_TAGS.filter((d) => countOf(dc, d) > 0).length,
  };
}

// ─── ONE GROUPING, BOTH SCREENS (owner, 12/13/2026 "two things everywhere"; 12/22/2026) ──────────────────────────
// The Calls "Diets and preferences" row and the food sheet's dietary needs both show the same vocabulary. Each used to
// partition it its own way, and the Calls row folded the ALLERGENS (Nut, Shellfish, Egg, Soy, Fish, Sesame, Milk) behind
// its "+ N more" door with the diets, so an allergy sat in the diets' fold. This is the one partition both read:
//   allergies  every allergen row (the Allergies call's own chips: ALLERGY_OPTIONS), answered first, NEVER folded;
//   apart      the rows a surface shows as their own group (the food sheet's meal types), always listed;
//   diets      everything else, which keeps the two-and-a-door fold: the answered ones, then `quickCount` of the rest,
//              the remainder behind the door (empty when `expanded`).
// Gluten-free and Dairy-free are DIETS here (DIET_RULES; the 12/13 map): a celiac guest is the Allergies call's `Celiac`
// chip, not the Gluten-free stepper. ALLERGY_TAGS (the count rule: a host's lower number cannot erase a guest's report)
// is a different question and is not touched.
export const isAllergenRow = (k) => ALLERGY_OPTIONS.includes(String(k));
export function dietGroupsFor(event, opts = {}) {
  const expanded = opts.expanded === true;
  const quickCount = Number.isFinite(opts.quickCount) ? Math.max(0, opts.quickCount) : 2;
  const apart = Array.isArray(opts.apart) ? opts.apart : [];
  const r = dietRowsFor(event, { expanded: true });
  const all = [...r.active, ...r.quick];
  const diets = (xs) => xs.filter((k) => !isAllergenRow(k) && !apart.includes(k));
  const dietActive = diets(r.active);
  const dietInactive = diets(r.quick);
  return {
    allergies: all.filter(isAllergenRow),
    allergiesAnswered: r.active.filter(isAllergenRow),
    apart,
    diets: {
      active: dietActive,
      quick: expanded ? dietInactive : dietInactive.slice(0, quickCount),
      rest: expanded ? [] : dietInactive.slice(quickCount),
    },
    totalActive: r.totalActive,
  };
}

/** Does this event carry ANY dietary count at all, custom entries included? */
export function anyDietFlagged(event) {
  const dc = dietCountsFor(event);
  return Object.keys(dc).some((k) => countOf(dc, k) > 0);
}

/**
 * The guests' meal picks, tallied once (owner, 11/24/2026). Moved here from the
 * food page's estimate card, which kept it inline, so the "Dietary needs" row
 * reads the same count. `guest.meal` is the field RSVPs, CSV imports and the
 * per-guest meal edit write; '' and '—' are no pick. `unanswered` counts only
 * once someone has answered (no invented gap on a list nobody was asked).
 * @returns {{ counts: Object<string, number>, answered: number, unanswered: number }}
 */
export function mealTally(event) {
  // A guest who said no isn't coming and has no meal to pick (12/4/2026).
  const gs = ((event && event.guests) || []).filter((g) => !(g && /^n/i.test(String(g.rsvp || ''))));
  const counts = {};
  const add = (m) => { counts[m] = (counts[m] || 0) + 1; };
  // A guest with no pick eats the standard meal (lib/guestMeal, owner 12/15/2026), so the meals add up to the
  // people: each guest, and each named plus-one. Nobody is "unanswered".
  gs.forEach((g) => { if (!g) return; add(guestMeal(g)); if (String(g.plusOne || '').trim()) add(plusOneMeal(g)); });
  const answered = Object.values(counts).reduce((a, b) => a + b, 0);
  return { counts, answered, unanswered: 0 };
}

/** The open meals, said of the guests (owner's iPad review, 12/4/2026): "3
 *  guests haven’t picked a meal". A person is never "unanswered". '' at 0. */
export function mealsOpenLine(n) {
  const k = Number(n) || 0;
  if (k <= 0) return '';
  return k === 1 ? '1 guest hasn’t picked a meal' : k + ' guests haven’t picked a meal';
}

/** AT THE TABLE (B6, 11/26/2026): who needs what, by name, grouped by need, in
 *  the order the guest list first names each. The same reading as
 *  guestDietCounts (needs, meal, diets, allergens; anyone who said no is not
 *  coming); a need the tags don't cover is kept as written. */
export function tableNeeds(event) {
  const by = new Map();
  for (const g of (Array.isArray(event && event.guests) ? event.guests : [])) {
    if (!g || /^n/i.test(String(g.rsvp || ''))) continue;
    for (const p of personNeeds(g)) {
      const seen = new Set();
      const needs = [...p.tags, ...p.items.filter((i) => !tagsOfPart(i).length), ...(p.meal && !directTagFor(p.meal) ? [p.meal] : [])];
      for (const need of needs) {
        const key = need.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        if (!by.has(key)) by.set(key, { need, names: [] });
        by.get(key).names.push(p.name || 'A guest');
      }
    }
  }
  return [...by.values()];
}

// ─── WHAT A GUEST ROW SAYS, AS LISTS (owner, 12/13/2026) ─────────────────────
// One meal type (the single chip), then every allergy, then every diet: three
// things, never one merged list. A free-text note that only repeats a chip is
// not listed twice. Allergies are read from the structured allergens the invite
// and the quick-add write; the note stays what the host typed.
export function guestNeedLists(guest) {
  const g = guest || {};
  const list = (a) => (Array.isArray(a) ? a.map((x) => String(x || '').trim()).filter(Boolean) : []);
  const uniq = (xs) => xs.filter((x, i) => xs.findIndex((y) => y.toLowerCase() === x.toLowerCase()) === i);
  const meal = String(g.meal || '').trim();
  return {
    meal: meal && meal !== '—' ? meal : null,
    allergies: uniq(list(g.allergens)),
    diets: uniq(list(g.diets)),
    note: String(g.needs || '').trim(),
  };
}
