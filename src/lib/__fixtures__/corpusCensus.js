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
  decisions: c(299, '12/23/2026', '+3 over 296 (12/13/2026): diets_table on Thanksgiving Hosting (c2407271b, 12/13/2026) and Friendsgiving (fb7316eaf, 12/13/2026); venue on New Year\'s Eve Party (623496a33, 12/17/2026).'),
  blockUses: c(508, '12/23/2026', '+5 over 503: diets_table menu x2 (c2407271b, fb7316eaf); NYE venue logistics, vendors, run_of_show (623496a33).'),
  costTargets: c(178, '12/23/2026', '+3 over 175: the same three decisions, all cost-affecting.'),
  withoutCostFactors: c(173, '12/23/2026', '+3 over 170: the three added decisions carry no cost factors.'),
  vendorUses: c(29, '12/23/2026', '+1 over 28: NYE venue names vendors (623496a33, 12/17/2026).'),
  headcountUses: c(2, '09/24/2026', 'Blocks spelled headcount, invisible before the vocabulary fix.'),
  guestcountUses: c(1, '09/24/2026', 'One block spelled guestcount, invisible before the vocabulary fix.'),
  withImpacts: c(258, '12/23/2026', '+3 over 255: each added decision gets at least one impact.'),
  placedUses: c(415, '12/23/2026', '+5 over 410: all five added block uses are in MAPPED_BLOCKS.'),
  unmappedTargets: c(77, '12/13/2026', 'Distinct block names deliberately unplaced; the 12/23/2026 additions add none.'),
  rawKeyedUses: c(105, '12/23/2026', '+1 over 104: NYE venue\'s vendors (623496a33).'),
  overCeiling: c(65, '12/23/2026', '+1 over 64: NYE venue names 3 surfaces (623496a33); the two diets_table name 1 each.'),
  wiredOverCeiling: c(79, '12/23/2026', '+1 over 78: NYE venue, already over the ceiling on its 3 surfaces alone.'),
};

// The decisions added since 12/13/2026, by playbook type and id.
export const CENSUS_ADDITIONS = [
  ['Thanksgiving Hosting', 'diets_table'],
  ['Friendsgiving', 'diets_table'],
  ["New Year's Eve Party", 'venue'],
];

// Derived, never pinned twice.
export const VENDOR_ROW_LIFT = CENSUS.vendorUses.value + CENSUS.headcountUses.value + CENSUS.guestcountUses.value; // 32
export const N = Object.fromEntries(Object.entries(CENSUS).map(([k, v]) => [k, v.value]));
export const DIST_AT_ZERO = (nonZero) => N.decisions - nonZero.reduce((a, b) => a + b, 0);
// Values the ratchet watches. Under 10 would match every small count in a suite.
export const CENSUS_VALUES = [...Object.values(N), VENDOR_ROW_LIFT, DIST_AT_ZERO([28, 6, 4, 4, 1])].filter((n) => n >= 10);
