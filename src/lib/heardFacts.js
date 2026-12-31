// ─── WHAT SHE SAID THAT A CALL ASKS AGAIN (owner, 11/21/2026) ────────────────
//
// "Don't keep asking host for the same information." Five facts in a creation
// sentence were heard, printed under "Didn't make it into the plan", and then
// asked for on the next screen:
//
//   "Potluck Thanksgiving"            → who cooks       (hosting model)
//   "BYOB"                            → the drinks call
//   "including 8 kids"                → the kids count
//   "one guest has a nut allergy"     → the allergy count
//   "3 staying overnight"             → how many stay
//
// Each reader returns what she said or null — never a guess — and the creation
// seam writes it (HostShellV2's event builder). heardClauses lists them as
// seam readers so a clause one of them read is no longer reported as dropped.
//
// PURE: text in, a value out.
import { CELIAC_PATTERN } from './dietOptions';

const NUMBER_WORDS = { one: 1, a: 1, an: 1, single: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12 };
const NUM = '(\\d+|one|a|an|single|two|three|four|five|six|seven|eight|nine|ten|twelve)';
const toNumber = (w) => (/^\d+$/.test(String(w)) ? Number(w) : (NUMBER_WORDS[String(w).toLowerCase()] || 0));

/** "potluck" — the word, when she said it and did not rule it out. */
export function heardPotluck(text) {
  const t = String(text || '');
  if (!/\bpot\s?-?luck\b/i.test(t) || /\b(?:no|not a|instead of a?)\s+pot\s?-?luck\b/i.test(t)) return null;
  return 'potluck';
}

/** The food-model call's potluck option, when she said "potluck". */
const FOOD_MODEL_CALLS = ['hosting_model', 'food-model', 'food_model', 'food_source', 'food_style', 'sourcing'];
export function potluckPickFor(decisions, text) {
  if (!heardPotluck(text)) return null;
  for (const id of FOOD_MODEL_CALLS) {
    const d = (decisions || []).find((x) => x && x.id === id);
    const o = (d && Array.isArray(d.options)) ? d.options.map(String) : [];
    const pick = o.find((x) => /^potluck\b/i.test(x)) || o.find((x) => /^full potluck/i.test(x)) || o.find((x) => /potluck/i.test(x));
    if (pick) return { id, pick };
  }
  return null;
}

/** "BYOB" / "bring your own bottle". */
export function heardByob(text) {
  return /\bBYOB\b|\bbring your own (?:booze|bottle|drinks|beer|wine)\b/i.test(String(text || '')) ? 'BYOB' : null;
}
/** The drinks call's BYOB option (playbooks mark the drinks call `drinksCall`). */
export function byobPickFor(decisions, text) {
  if (!heardByob(text)) return null;
  const d = (decisions || []).find((x) => x && x.drinksCall);
  const pick = d && Array.isArray(d.options) ? d.options.map(String).find((o) => /\bBYOB\b/i.test(o)) : null;
  return pick ? { id: d.id, pick } : null;
}

/**
 * "no kids" / "adults only" (the parser's kidsPolicy) → the audience call's
 * adults-only option, when the playbook has one (audit lane B, 11/22/2026:
 * "40 adults, no kids" was saved adults-only while the Halloween audience call
 * proposed "Family party — all ages"). null when she did not say it or the
 * playbook asks no such question.
 */
export function adultsOnlyPickFor(decisions, kidsPolicy) {
  if (kidsPolicy !== 'adults_only') return null;
  const d = (decisions || []).find((x) => x && x.id === 'audience');
  const pick = d && Array.isArray(d.options) ? d.options.map(String).find((o) => /^adults?[\s-]only\b/i.test(o)) : null;
  return pick ? { id: d.id, pick } : null;
}

/**
 * "Mom's 80th birthday" / "turning 7" → the age call's band, when the playbook
 * asks one (Birthday's `age_band`). The age comes from the parser's own
 * `milestone` ("80th"), the same field that names the event; this only reads it
 * and never parses the sentence again. Only the ages the bands name are
 * answered (1; 2-12; 13-17; 18-20; 21; 30, 40, 50, 60; 70 and up); any other age
 * leaves the call to the host and the authored default. null when she named no
 * age or the playbook asks no such question.
 *
 * WHEN THE PARSER READ NO MILESTONE (12/10/2026), her sentence may still name one
 * age in words the ordinal does not catch: "first birthday", "1st bday", "my 3
 * year old". Those are read here, only when `milestone` named nothing, and only
 * when the sentence names exactly ONE age: "my 3 year old and my 40 year old
 * brother" names two, so the call is left to her. "kids" or "adult" alone name no
 * age and are not read.
 */
const FIRST_BDAY_WORDS = /\b(?:1st|first|one[-\s]year)\s+(?:birthday|b-?day)\b/i;
const YEARS_OLD = /\b(\d{1,3})[\s-]*(?:years?|yrs?)[\s-]*old\b/gi;
function agesHeardIn(text) {
  const t = String(text || '');
  const ages = new Set();
  let m;
  YEARS_OLD.lastIndex = 0;
  while ((m = YEARS_OLD.exec(t))) ages.add(parseInt(m[1], 10));
  if (FIRST_BDAY_WORDS.test(t)) ages.add(1);
  return ages;
}
function ageHeardIn(text) {
  const ages = agesHeardIn(text);
  return ages.size === 1 ? [...ages][0] : null;
}
// "kids birthday", "kid's party", "children's birthday" / "adult birthday",
// "grown-up birthday" (owner 12/10/2026): who the party is for, with no age.
// Read only when the sentence names NO age at all (an age wins, even one no band
// names), and only when it says one of the two: both is a mixed sentence.
const KIDS_PARTY_WORDS = /\b(?:kids?|kid['’]s|children['’]?s?)\s+(?:birthday|b-?day|party)\b/i;
const ADULT_PARTY_WORDS = /\b(?:adult|grown[-\s]?up)s?['’]?\s+(?:birthday|b-?day)\b/i;
function partyWordsHeardIn(text) {
  const t = String(text || '');
  const counted = (re) => [...t.matchAll(re)].reduce((n, m) => n + Number(m[1]), 0);
  const grownUps = counted(/\b(\d{1,3})\s+adults?\b/gi);
  // Only a number right before "kids birthday" makes it a headcount; "Kids birthday, 12 kids and 12 adults" names the kind.
  const headcount = /\b\d{1,3}\s+(?:kids?|children)\s+(?:birthday|b-?day|party)\b/i.test(t);
  const kids = KIDS_PARTY_WORDS.test(t) && !(headcount && grownUps && grownUps >= counted(/\b(\d{1,3})\s+(?:kids?|children)\b/gi));
  const adult = ADULT_PARTY_WORDS.test(t);
  return kids === adult ? null : (kids ? 'kids' : 'adult');
}
export function ageBandPickFor(decisions, milestone, text) {
  const fromMilestone = parseInt(String(milestone || '').replace(/\D/g, ''), 10);
  const hasMilestone = Number.isFinite(fromMilestone) && fromMilestone >= 1;
  const n = hasMilestone ? fromMilestone : ageHeardIn(text);
  let want = null;
  if (Number.isFinite(n) && n !== null && n >= 1) {
    want = n === 1 ? /first birthday/i
      : (n <= 12 ? /\bchild\b/i
        : (n <= 17 ? /\bteen\b/i
          : (n <= 20 ? /18 to 20/i
            : (n === 21 ? /\b21st\b/i
              : ([30, 40, 50, 60].includes(n) ? /adult milestone/i
                : (n >= 70 ? /70 or older/i : null))))));
  } else if (!hasMilestone && agesHeardIn(text).size === 0) {
    const words = partyWordsHeardIn(text);
    want = words === 'kids' ? /\bchild\b/i : (words === 'adult' ? /adult milestone/i : null);
  }
  if (!want) return null;
  const d = (decisions || []).find((x) => x && x.id === 'age_band');
  const pick = d && Array.isArray(d.options) ? d.options.map(String).find((o) => want.test(o)) : null;
  return pick ? { id: d.id, pick } : null;
}

/**
 * "Dad's 70th surprise" → the Birthday's surprise call, answered "a surprise" —
 * only when the sentence says "surprise" AND the age it named is an adult band
 * (`pick` is the age band just read; a minor band, or none heard, leaves the call
 * to the host). Reads the playbook's own surprise option; names no wording of it.
 */
export function surprisePickFor(decisions, text, bandPick) {
  if (!bandPick || !/\bsurprise/i.test(String(text || ''))) return null;
  const band = (decisions || []).find((x) => x && x.id === 'age_band');
  if (!band || !Array.isArray(band.adultAnswers) || !band.adultAnswers.includes(bandPick.pick)) return null;
  const d = (decisions || []).find((x) => x && x.id === 'surprise');
  const pick = d && Array.isArray(d.options) ? d.options.map(String).find((o) => /\bsurprise party\b/i.test(o)) : null;
  return pick ? { id: d.id, pick } : null;
}

/** "including 8 kids", "plus 3 children" → 8. */
export function heardKidsCount(text) {
  const m = String(text || '').match(new RegExp(`\\b${NUM}\\s+(?:little\\s+)?(?:kids|children|little ones)\\b`, 'i'));
  const n = m ? toNumber(m[1]) : 0;
  return n > 0 ? n : null;
}

// The allergy words her sentence can carry, keyed to the dietary steppers'
// own vocabulary (lib/dietRows.js DIET_TAGS).
const ALLERGENS = [
  ['Nut allergy', /(?:tree\s+)?(?:pea)?nut/],
  ['Shellfish', /shellfish/],
  ['Egg allergy', /egg/],
  ['Soy allergy', /soy/],
  ['Fish allergy', /fish/],   // after Shellfish: the first match wins
  ['Sesame allergy', /sesame/],
  ['Gluten-free', new RegExp(`gluten|${CELIAC_PATTERN}`)],
  ['Milk allergy', /dairy|lactose|milk/],   // said as "… allergy", so never the diet
];
/** "one guest has a nut allergy" → { 'Nut allergy': 1 }. null when none. */
export function heardAllergyCounts(text) {
  const t = String(text || '');
  const out = {};
  const re = new RegExp(`\\b${NUM}\\s+(?:of (?:them|us|the guests)\\s+|guests?\\s+|people\\s+|persons?\\s+|kids?\\s+|child(?:ren)?\\s+)?(?:has|have|with|is|are)?\\s*(?:an?\\s+)?((?:tree\\s+)?[a-z]+)\\s+allerg(?:y|ies|ic)\\b`, 'gi');
  let m;
  while ((m = re.exec(t))) {
    const n = toNumber(m[1]);
    const hit = ALLERGENS.find(([, r]) => r.test(m[2].toLowerCase()));
    if (hit && n > 0) out[hit[0]] = (out[hit[0]] || 0) + n;
  }
  return Object.keys(out).length ? out : null;
}

// A diet she counted ("2 vegans"), in the dietary steppers' words (lib/dietRows DIET_TAGS).
const DIETS = [['Vegetarian', 'vegetarians?'], ['Vegan', 'vegans?'], ['Gluten-free', 'gluten[\\s-]?free'], ['Halal', 'halal'], ['Kosher', 'kosher']];
/** "2 vegans", "3 halal" → { Vegan: 2 }. A diet with no number is not counted. null when none. */
export function heardDietCounts(text) {
  const out = {};
  for (const [tag, word] of DIETS) {
    const m = String(text || '').match(new RegExp(`\\b${NUM}\\s+(?:guests?\\s+(?:are\\s+)?|people\\s+(?:are\\s+)?|of (?:them|us) (?:are\\s+)?)?(?:${word})\\b(?!\\s+(?:dish|option|meal|cake|food))`, 'i'));
    const n = m ? toNumber(m[1]) : 0;
    if (n > 0) out[tag] = n;
  }
  return Object.keys(out).length ? out : null;
}

// What she said is poured: each with the words a drinks call's option uses for it.
const DRINK_SAID = [
  [/\bno\s+(?:alcohol|booze|liquor)\b|\balcohol[\s-]?free\b|\bdry\s+(?:party|wedding|event)\b/i, /^(no alcohol|dry\b|zero-proof|family-friendly \/ dry|mocktails \+ soft drinks only)/i],
  [/\bopen\s+bar\b/i, /\bopen bar\b/i],
  [/\bcash\s+bar\b/i, /\bcash bar\b/i],
];
/** The drinks call's option for what she said, when the playbook offers one. */
export function drinkPickFor(decisions, text) {
  const said = DRINK_SAID.find(([re]) => re.test(String(text || '')));
  const d = said && (decisions || []).find((x) => x && x.drinksCall);
  const pick = d && Array.isArray(d.options) ? d.options.map((o) => String((o && o.label) || o)).find((o) => said[1].test(o)) : null;
  return pick ? { id: d.id, pick } : null;
}

/** "3 staying overnight" → 3. */
export function heardOvernightCount(text) {
  const m = String(text || '').match(new RegExp(`\\b${NUM}\\s+(?:guests?\\s+|people\\s+|of (?:them|us)\\s+)?(?:are\\s+|will be\\s+)?staying\\s+(?:overnight|over|the night)\\b`, 'i'));
  const n = m ? toNumber(m[1]) : 0;
  return n > 0 ? n : null;
}
