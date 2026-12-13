# Allergy / dietary split: consumer map (12/13/2026)

Owner ruling (12/13/2026): "Dietary needs aren't allergies. Don't mix up. Allergies are dangerous."
Allergies and diets are two things everywhere the app asks, counts, shows or words them, and no
copy may imply an allergy is safe or "clear". This is the map taken BEFORE the change; the
"Result" section at the bottom records what each stage did. Measured on `neu-preview` 92297060d.

## 1. Where the combined decision lives (measured, not the brief's count)

`id: 'dietary'` as a playbook DECISION: **6** playbooks, not nine.

| Playbook | Label (before) | Ask (before) | Options mix |
|---|---|---|---|
| brunch | Dietary needs and allergies | Any allergies, vegetarians, or diets to cook around? | meal types, diets, 3 allergens |
| dinnerParty | Dietary needs and allergies | same | same |
| bridalShower | Dietary needs and allergies | Any allergies or diets coming in with the RSVPs? | Vegetarian, Vegan, Gluten-free, Nut allergy, No alcohol |
| crabFeast | Shellfish allergies and dietary needs | Who can't eat shellfish, and what will they eat instead? | 9 mixed |
| babyShower | Dietary needs and pregnancy-safe foods | Any allergies, and what's off-limits for the parent-to-be? | diets + Nut allergy + pregnancy rule |
| birthday | Allergies and dietary needs | Any allergies or diets to cook around? | `options: []` |

Also mixing, with a different id:
- `friendsgiving.dietary_table`: "Who has an allergy or dietary need to plan around?" (a how-many call: Nobody / One or two / Several).
- `thanksgivingHosting.dietary_table`: "Who at the table has a dietary need to cook for?" (diet wording; its `why` names celiac and nut allergy).
- Not decisions, but `id: 'dietary'` all the same: `clientDinner.dayOfChecklist` ("Dietary and allergy list confirmed") and `thanksgivingHosting.dayOfChecklist` ("Every dietary fix is cooked and labeled"). Day-of checklist items; a different reader (the day sheet), not the decision board.
- Milestone/task names that say "dietary/allergy" together (`*_invite`: "Send invites + ask dietary/allergy + RSVP"). These name the INVITE ask, which the invite form already splits (InviteV2: ALLERGENS / DIET_RULES / MEALS). Stage 4 decides them.

## 2. Consumers of the decision id and its answer (`foodChoices.dietary`)

Engine, `src/lib/playbooks/index.js`
- `isDietaryChoice` (`/^dietary(_|$)/`, line ~1072): the one predicate for "this is the dietary question". Read by `openFoodChoices`, `menuChoicesTally`, `costSettingCallOpen`, `dietaryNoted` (the "Nobody" answer), the board lock rule (~4579), `taskEngine.js:187`, `partPaths.js` (96, 111, 400).
- `playbookHasDietaryDecision` (~945, `d.id === 'dietary' || label ~ dietary|allerg`): gates purchases behind the allergy collection (`purchaseGate`).
- `topPlaybookDecision` (~2587, 2642): emits the allergy gate card with `decision: 'dietary'`, title "Collect dietary restrictions & allergies", CTA "Collect dietary needs".
- `depMet` (~4597): `depId === 'dietary'` met when noted.
- `dietaryCountsToAsk` (~5823) and `playbookFoodPlan` chip reader (~6769): read `foodChoices.dietary` only. A tick on the allergies decision would be invisible to the spread flags unless these read it too (the 2026-09-18 "chips reach the spread" defect, `theChipsReachTheSpread.test.js`).
- `DIETARY_SAFETY_RE`, `guests:` category regex, `isSafety` (4238, 3672, 5000): match on words "dietary|allerg", so they keep matching both new decisions.

Other lib
- `knownFacts.js` `chipTags` (478): `/^dietary(_|$)/` over `foodChoices` keys, feeds `allergyAsk` ("Who has a food allergy?" / "Anyone besides the ...?").
- `phaseProgress.js` (308): the Food axis cue, `extra: { ask: allergyAsk(ev), decision: 'dietary' }`. The allergy gate's debt record key is `decision:dietary` in every tier.
- `heroAsk.js` `ASK_KINDS['food-dietary']`: "Note the dietary needs." No allergy counterpart.
- `decisionType.js`: `looksLikeRestrictionList` derives `multi` only with 4+ options; a 3-option diets list needs an authored `decisionType: 'multi'`.
- `dietRows.js`: `ALLERGY_TAGS` (Nut, Shellfish, Egg, Soy, Fish, Sesame, Gluten-free). Milk / Dairy-free is NOT in it (see "Decisions for the owner").
- `dietReopen.js`: late guest need reopens Food (a9e8e9e41, do not regress).
- `dayAlerts.js` (145), `vendorQuestions.js` (232): "Dietary restrictions confirmed?".
- `stepTarget.js`, `heroEditor.js`, `surfaceRegistry.js`, `decisionEvidence.js`, `experienceContext.js`: word or key matches only.
- `timingProvenance.js`: category `dietary_collection` (the ACT of collecting from guests); decisions with `timingCategory: 'dietary_collection'` / `'invitation'`.

Shells
- `hostv2/src/DietaryAnswer.jsx`: `splitDietaryOptions` (meal vs "allergy" = everything else), `MealTypeCounts`, `AllergyLines`; reads `foodChoices.dietary`.
- `hostv2/src/HostShellV2.jsx`: choices list (~26373 `isDietary = d.id === 'dietary'`; groups "Meal types" and "Allergies and restrictions" at ~26396, 26439); the diet drill-in (~26245: "Dietary needs", group "Allergies and restrictions"); guest view merges `g.allergens` and `g.diets` (~31386, ~31470).
- `hostv2/src/NeuDietReopen.jsx`, `hostv2/src/neu-shop.css`: the neu look.
- `src/App.js` (legacy shell): `fp-diet` card ("Collect allergies & dietary needs first." ~10950), CSV import `col(row,'needs','dietary','restrictions','allergies')` (15401), client intake `dietaryNeeds`.
- `src/lib/csvParsers.js`: "Allergies" column is mapped into the same field as "Dietary" / "Dietary Needs".

Invite (the model, left as is): `src/lib/dietOptions.js` (ALLERGENS big-9, DIET_RULES, MEALS), `hostv2/src/InviteV2.jsx` writes `g.allergens` and `g.diets` separately.

## 3. Tests that pin the old shape (update, never weaken)

`aLabelIsCopyAgain`, `decisionSoundness` (uses "Dietary needs and allergies" + `food-dietary`), `whichLabelsAreLoadBearing`, `oneConditionTwoHalves`, `aDietaryListHoldsMoreThanOne`, `isDietaryChoiceIsTheDietaryQuestion`, `noRestrictionIsAssumed`, `theChipsReachTheSpread`, `recordedRestrictionsAreNoted`, `nobodyCountsAsNoted`, `dietsAreAskedOnce`, `oneAllergyStep`, `aLateAllergyReopensFood`, `heroBoardNoContradiction`, `everyMealTypeAddsItsDish`, `guestsAnswerTheCrabQuestion`, `dietVocabularyResolves`, `aMenuNeverClaimsAnAllergySafe`.

## 4. Baseline

`CI=true npx react-scripts test --watchAll=false --testPathPattern src/lib` before the change: 20 failed suites of 1156, 22 failed tests (all pre-existing; list in the report).

## Result

Filled in per stage at the bottom of this file as each stage lands.
