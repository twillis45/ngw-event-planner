// THE ONE PLACE THE PLAYBOOK CORPUS TOTALS ARE PINNED (owner rule 12/23/2026:
// "Systematic single source tokenized"). Each number below is a census that must
// change ON PURPOSE: adding a decision or a block use moves it, and the person
// adding it edits this file, with the id, commit and date, and nowhere else.
// Suites import from here (howMuchOpensUp, researchCanAddACostFactor,
// whatElseThisChanges, oneVocabularyForWhatBlocks); the ratchet
// corpusTotalsLiveInOnePlace.test.js fails if a value reappears as a literal.
//
// Why pinned and not derived: each is a MEASUREMENT of an engine reader
// (decisionImpacts, costFactorCandidate, blockVocabulary, decisionBlastRadius)
// over the corpus. Deriving it from the same reader makes the test compare the
// function with itself and pass whatever the corpus holds. Pinning is the point:
// a corpus change must be seen and signed.
const c = (value, setOn, why) => ({ value, setOn, why });

export const CENSUS = {
  decisions: c(288, '01/02/2027', '1/2/2027: the owner removed 19 questions ("Note or remove", handoff/2026-12-28/W17-recheck.md). Before: 1/1/2027: four calls added by wave 3 batch 6 (4.5, 2.4): drinks on Bridal Shower, Elopement and Surprise Proposal, and Halloween\'s adult_drinks. Before: 12/30/2026: the four drinks questions added for New Year\'s Eve, Bachelorette, Reunion and Sunday Dinner (owner 12/30/2026, "Add both for drinks"). Before: +3 over 296 (12/13/2026): diets_table on Thanksgiving Hosting (c2407271b, 12/13/2026) and Friendsgiving (fb7316eaf, 12/13/2026); venue on New Year\'s Eve Party (623496a33, 12/17/2026).'),
  blockUses: c(480, '01/02/2027', '1/2/2027: the owner removed 19 questions ("Note or remove", handoff/2026-12-28/W17-recheck.md). Before: 1/1/2027: four calls added by wave 3 batch 6 (4.5, 2.4): drinks on Bridal Shower, Elopement and Surprise Proposal, and Halloween\'s adult_drinks. Before: 12/30/2026: the four drinks questions added for New Year\'s Eve, Bachelorette, Reunion and Sunday Dinner (owner 12/30/2026, "Add both for drinks"). Before: +5 over 503: diets_table menu x2 (c2407271b, fb7316eaf); NYE venue logistics, vendors, run_of_show (623496a33).'),
  costTargets: c(175, '01/02/2027', '1/2/2027: the owner removed 19 questions ("Note or remove", handoff/2026-12-28/W17-recheck.md). Before: 1/1/2027: four calls added by wave 3 batch 6 (4.5, 2.4): drinks on Bridal Shower, Elopement and Surprise Proposal, and Halloween\'s adult_drinks. Before: 12/30/2026: the four drinks questions added for New Year\'s Eve, Bachelorette, Reunion and Sunday Dinner (owner 12/30/2026, "Add both for drinks"). Before: +3 over 175: the same three decisions, all cost-affecting (c2407271b, fb7316eaf, 623496a33).'),
  withoutCostFactors: c(170, '01/02/2027', '1/2/2027: the owner removed 19 questions ("Note or remove", handoff/2026-12-28/W17-recheck.md). Before: 1/1/2027: four calls added by wave 3 batch 6 (4.5, 2.4): drinks on Bridal Shower, Elopement and Surprise Proposal, and Halloween\'s adult_drinks. Before: +4: the four drinks questions added 12/30/2026 carry no cost factors (line rules). Before: +3 over 170: the three added decisions carry no cost factors (c2407271b, fb7316eaf, 623496a33).'),
  vendorUses: c(29, '12/23/2026', '+1 over 28: NYE venue names vendors (623496a33, 12/17/2026).'),
  headcountUses: c(0, '01/02/2027', '1/2/2027: the owner removed 19 questions ("Note or remove", handoff/2026-12-28/W17-recheck.md). Before: Blocks spelled headcount, invisible before the vocabulary fix. First measured 09/24/2026; unchanged in 5eab68b20 (12/01/2026, the earliest commit in this history) through c2c37cf97.'),
  guestcountUses: c(0, '01/02/2027', '1/2/2027: the owner removed 19 questions ("Note or remove", handoff/2026-12-28/W17-recheck.md). Before: One block spelled guestcount, invisible before the vocabulary fix. First measured 09/24/2026; unchanged in 5eab68b20 (12/01/2026) through c2c37cf97.'),
  withImpacts: c(248, '01/02/2027', '1/2/2027: the owner removed 19 questions ("Note or remove", handoff/2026-12-28/W17-recheck.md). Before: 1/1/2027: four calls added by wave 3 batch 6 (4.5, 2.4): drinks on Bridal Shower, Elopement and Surprise Proposal, and Halloween\'s adult_drinks. Before: 12/30/2026: the four drinks questions added for New Year\'s Eve, Bachelorette, Reunion and Sunday Dinner (owner 12/30/2026, "Add both for drinks"). Before: +3 over 255: each added decision gets at least one impact (c2407271b, fb7316eaf, 623496a33).'),
  placedUses: c(391, '01/02/2027', '1/2/2027: the owner removed 19 questions ("Note or remove", handoff/2026-12-28/W17-recheck.md). Before: 1/1/2027: four calls added by wave 3 batch 6 (4.5, 2.4): drinks on Bridal Shower, Elopement and Surprise Proposal, and Halloween\'s adult_drinks. Before: 12/30/2026: the four drinks questions added for New Year\'s Eve, Bachelorette, Reunion and Sunday Dinner (owner 12/30/2026, "Add both for drinks"). Before: +5 over 410: all five added block uses are in MAPPED_BLOCKS (c2407271b, fb7316eaf, 623496a33).'),
  unmappedTargets: c(74, '01/02/2027', '1/2/2027: the owner removed 19 questions. Before: Distinct block names deliberately unplaced. Unchanged since 5eab68b20 (12/01/2026, earliest in this history) through c2c37cf97; the 12/23/2026 additions (c2407271b, fb7316eaf, 623496a33) add none.'),
  rawKeyedUses: c(96, '01/02/2027', '1/2/2027: the owner removed 19 questions ("Note or remove", handoff/2026-12-28/W17-recheck.md). Before: +1 over 104: NYE venue\'s vendors (623496a33).'),
  overCeiling: c(59, '01/02/2027', '1/2/2027: the owner removed 19 questions ("Note or remove", handoff/2026-12-28/W17-recheck.md). Before: +1 over 64: NYE venue names 3 surfaces (623496a33); the two diets_table name 1 each.'),
  wiredOverCeiling: c(72, '01/02/2027', '1/2/2027: the owner removed 19 questions. Before: +1 over 78: NYE venue, already over the ceiling on its 3 surfaces alone (623496a33).'),
};

// The decisions added since 12/13/2026, by playbook type and id.
export const CENSUS_ADDITIONS = [
  ['Thanksgiving Hosting', 'diets_table'],
  ['Friendsgiving', 'diets_table'],
  ["New Year's Eve Party", 'venue'],
  ["New Year's Eve Party", 'drinks'],
  ['Bachelorette Party', 'drinks'],
  ['Reunion', 'drinks'],
  ['Sunday Dinner', 'drinks'],
  ['Bridal Shower', 'drinks'],
  ['Elopement', 'drinks'],
  ['Surprise Proposal', 'drinks'],
  ['Halloween Party', 'adult_drinks'],
];

// Blast-radius distribution: decisions by how many other decisions they open up.
// Only the NON-ZERO buckets are pinned, here, once. The zero bucket and the count
// of decisions with anything downstream are derived from them and from `decisions`.
export const DISTRIBUTION_NONZERO = { 1: 25, 2: 9, 3: 3, 4: 1, 5: 1, 6: 1 }; // moved 1/2/2027 with the removed questions and their dependsOn edges; first set 12/01/2026 in 5eab68b20 (earliest in this history); the three 12/23/2026 additions open nothing up (all land in bucket 0).

// Derived, never pinned twice.
export const VENDOR_ROW_LIFT = CENSUS.vendorUses.value + CENSUS.headcountUses.value + CENSUS.guestcountUses.value;
export const N = Object.fromEntries(Object.entries(CENSUS).map(([k, v]) => [k, v.value]));
export const WITH_DOWNSTREAM = Object.values(DISTRIBUTION_NONZERO).reduce((a, b) => a + b, 0);
export const DISTRIBUTION = { 0: N.decisions - WITH_DOWNSTREAM, ...DISTRIBUTION_NONZERO };

// Totals that used to be pinned before the three 12/23/2026 additions. A suite that
// still states one of these is stale, so the ratchet watches them in the census-reading suites
// (elsewhere they are prices and counts of other things, e.g. foodDefaultsToTheGroceryStore).
export const RETIRED = [307, 516, 186, 181, 266, 423, 105, 65, 290, 296, 497, 503, 169, 175, 164, 170, 249, 255, 404, 410, 102, 104, 31, 64, 78, 299, 508, 178, 173, 258, 415];

// Every CURRENT total the ratchet watches (under 10 would match every small count).
export const CENSUS_VALUES = [...new Set([...Object.values(N), VENDOR_ROW_LIFT, WITH_DOWNSTREAM, ...Object.values(DISTRIBUTION)])].filter((n) => n >= 10);
