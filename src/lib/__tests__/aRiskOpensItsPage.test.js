// A RISK OPENS ITS PAGE (owner, 12/2/2026: "Go with your recommendations on
// all six", audit decision 6; risk tiers PR d). "Plan for this" goes to the
// page where the fix is done, never "Add it to my checklist" when such a page
// exists: headcount opens Guests, an allergy opens the allergy counts, a way
// home opens rides, running out opens the list, parking opens the parking note.
const { ALL_PLAYBOOKS } = require('../playbooks');
const { cookRisksFor } = require('../playbooks/cookLever');
const { SHARED_SAFETY_RISKS } = require('../playbooks/sharedSafety');
const { SHARED_COMMON_RISKS } = require('../playbooks/sharedCommon');
const { isKnownTarget } = require('../stepTarget');

const ALL = [
  ...ALL_PLAYBOOKS.flatMap((pb) => [...(pb.risks || []), ...cookRisksFor(pb)].map((r) => ({ ...r, type: pb.type }))),
  ...SHARED_SAFETY_RISKS.map((r) => ({ ...r, type: 'Shared' })),
  ...SHARED_COMMON_RISKS.map((r) => ({ ...r, type: 'Shared', trigger: typeof r.trigger === 'function' ? r.trigger(3) : r.trigger })),
];
const where = (r) => `${r.type}:${r.id} → ${r.target}`;
const wrong = (pick, page) => ALL.filter(pick).filter((r) => r.target !== page).map(where);

test('every target is one the app can open', () => {
  expect(ALL.filter((r) => r.target && r.target !== 'none' && !isKnownTarget(r.target)).map(where)).toEqual([]);
});
test('a food allergy opens the allergy counts', () => {
  expect(wrong((r) => r.hazard === 'allergy' && /allerg(?:y|ies|en)|dietary/i.test(r.trigger), 'diet')).toEqual([]);
});
test('a way home opens rides', () => {
  expect(wrong((r) => r.hazard === 'impaired-driving' && /\b(home|ride|rides|drives?)\b/i.test(r.trigger), 'rides')).toEqual([]);
});
test('a headcount opens Guests', () => {
  expect(wrong((r) => r.topic === 'headcount', 'guests')).toEqual([]);
});
test('running out of ice or drinks opens the list', () => {
  expect(wrong((r) => r.topic === 'ice', 'list')).toEqual([]);
});
test('parking opens the parking note', () => {
  expect(wrong((r) => /parking/i.test(r.trigger), 'parking')).toEqual([]);
});
test('a dish nobody claimed opens who brings each dish', () => {
  expect(wrong((r) => /potluck|duplicate (dishes|sides)|bring the same dish/i.test(r.trigger), 'bringing')).toEqual([]);
});
// 80 -> 82 on 12/10/2026 (Couples Trip): its two health risks, an illness on the ship and
// blood clots on a long trip, are things to know and act on in the body, not on a page; the
// other six of its risks open travel, money or Your days.
test('fewer risks open nowhere: at most 82 of the corpus (was 141)', () => {
  expect(ALL.filter((r) => !r.target || r.target === 'none').length).toBeLessThanOrEqual(82);
});
