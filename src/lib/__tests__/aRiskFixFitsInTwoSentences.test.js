// A RISK'S FIX FITS IN TWO SENTENCES (owner, 12/2/2026: audit decision 6, and
// "Yes" to the short versions). A host reads the fix at a glance: at most two
// sentences and 250 characters, the one or two steps that prevent the problem.
// What to do once it has happened (a grease fire, a burn, heat, someone sick on
// alcohol, the keys) is on the incident card ("If something goes wrong", knowledge/incidentContext.js),
// so a fix need not carry it. An allergic reaction and a lost child are not
// on that card, so those fixes keep their emergency step.
const { ALL_PLAYBOOKS } = require('../playbooks');
const { cookRisksFor } = require('../playbooks/cookLever');
const { SHARED_SAFETY_RISKS, withReactionLine } = require('../playbooks/sharedSafety');
const { SHARED_COMMON_RISKS } = require('../playbooks/sharedCommon');

const texts = [];
for (const pb of ALL_PLAYBOOKS) {
  for (const r of [...(pb.risks || []), ...cookRisksFor(pb)]) {
    // Counted as shown: a food-allergy fix carries the reaction line on screen.
    texts.push([`${pb.type}:${r.id}`, withReactionLine(r, r.mitigation)]);
    if (r.mitigationByMode && r.mitigationByMode.count) texts.push([`${pb.type}:${r.id} (by headcount)`, withReactionLine(r, r.mitigationByMode.count)]);
    for (const [key, map] of Object.entries((r.copyByAnswer && r.copyByAnswer.mitigation) || {})) {
      for (const [answer, words] of Object.entries(map)) texts.push([`${pb.type}:${r.id} (${key}=${answer})`, withReactionLine(r, words)]);
    }
  }
}
for (const r of SHARED_SAFETY_RISKS) texts.push([`Shared:${r.id}`, withReactionLine(r, r.mitigation)]);
for (const r of SHARED_COMMON_RISKS) {
  texts.push([`Shared:${r.id}`, typeof r.mitigation === 'function' ? r.mitigation(3) : r.mitigation]);
  if (r.mitigationByMode) texts.push([`Shared:${r.id} (by headcount)`, r.mitigationByMode.count(3)]);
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
