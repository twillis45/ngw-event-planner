// A RISK'S FIX FITS IN TWO SENTENCES (owner, 12/2/2026: audit decision 6, and
// "Yes" to the short versions). A host reads the fix at a glance: at most two
// sentences and 250 characters, the one or two steps that prevent the problem.
// What to do once it has happened (a grease fire, a burn, heat, someone sick on
// alcohol, the keys) is on the incident card ("If something goes wrong", knowledge/incidentContext.js),
// so a fix need not carry it. An allergic reaction and a lost child are not
// on that card, so those fixes keep their emergency step.
const { ALL_PLAYBOOKS } = require('../playbooks');
const { cookRisksFor } = require('../playbooks/cookLever');
const { SHARED_SAFETY_RISKS } = require('../playbooks/sharedSafety');
const { SHARED_COMMON_RISKS } = require('../playbooks/sharedCommon');

const texts = [];
for (const pb of ALL_PLAYBOOKS) {
  for (const r of [...(pb.risks || []), ...cookRisksFor(pb)]) {
    texts.push([`${pb.type}:${r.id}`, r.mitigation]);
    if (r.mitigationByMode && r.mitigationByMode.count) texts.push([`${pb.type}:${r.id} (by headcount)`, r.mitigationByMode.count]);
  }
}
for (const r of SHARED_SAFETY_RISKS) texts.push([`Shared:${r.id}`, r.mitigation]);
for (const r of SHARED_COMMON_RISKS) {
  texts.push([`Shared:${r.id}`, typeof r.mitigation === 'function' ? r.mitigation(3) : r.mitigation]);
  if (r.mitigationByMode) texts.push([`Shared:${r.id} (by headcount)`, r.mitigationByMode.count(3)]);
  // A trip reads its own words (`onTrip`), in each mode: they are fixes too.
  if (r.onTrip) {
    texts.push([`Shared:${r.id} (on a trip)`, typeof r.onTrip.mitigation === 'function' ? r.onTrip.mitigation(3) : r.onTrip.mitigation]);
    if (r.onTrip.mitigationByMode) texts.push([`Shared:${r.id} (on a trip, by headcount)`, r.onTrip.mitigationByMode.count(3)]);
  }
}
const sentences = (t) => String(t).trim().split(/(?<=[.!?])\s+(?=[A-Z0-9])/).length;

test('every fix is two sentences at most and 250 characters at most', () => {
  const long = texts.filter(([, t]) => sentences(t) > 2 || String(t).length > 250).map(([w, t]) => `${w} (${String(t).length} chars, ${sentences(t)} sentences)`);
  expect(long).toEqual([]);
});

test('the fixes the incident card does not cover keep their emergency step', () => {
  const find = (type, id) => ALL_PLAYBOOKS.find((p) => p.type === type).risks.find((r) => r.id === id).mitigation;
  expect(find('Crawfish Boil', 'r_allergy')).toMatch(/epinephrine/i);
  expect(find('Low Country Boil', 'r_allergy')).toMatch(/epinephrine/i);
  expect(find('Reunion', 'r-lost-child')).toMatch(/no waiting period/i);
});

test('a shared risk with words for a headcount carries them on a trip too (a trip is never told to chase)', () => {
  const missing = SHARED_COMMON_RISKS.filter((r) => r.mitigationByMode && r.onTrip && !r.onTrip.mitigationByMode).map((r) => r.id);
  expect(missing).toEqual([]);
});
