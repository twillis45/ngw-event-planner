// A RISK'S FIX FITS IN TWO SENTENCES (owner, 12/2/2026: audit decision 6, and
// "Yes" to the short versions). A host reads the fix at a glance: at most two
// sentences and 250 characters, the one or two steps that prevent the problem.
// What to do once it has happened (a grease fire, a burn, heat, someone sick on
// alcohol, the keys) is on the incident card ("If something goes wrong", knowledge/incidentContext.js),
// so a fix need not carry it. An allergic reaction and a lost child are not
// on that card, so those fixes keep their emergency step.
//
// Allergy fixes are counted AS SHOWN (owner, 12/31/2026): with the reaction
// line the engine adds and the longest emergency wording (a plan with no place
// yet). Every wording an answer can swap in is read, for every risk.
// Fire fixes are still counted as written: four of them run over on screen and
// wait for the owner's words (Fish Fry hot oil, both boil burners, the fryer).
const { ALL_PLAYBOOKS } = require('../playbooks');
const { cookRisksFor } = require('../playbooks/cookLever');
const { SHARED_SAFETY_RISKS, withReactionLine } = require('../playbooks/sharedSafety');
const { EMERGENCY_WORDS } = require('../knowledge/emergencyNumber');
const { SHARED_COMMON_RISKS } = require('../playbooks/sharedCommon');

const texts = [];
// The line on screen: what playbookRisks (playbooks/index.js) does to a fix.
const shown = (r, t) => (r.hazard === 'allergy' ? withReactionLine({ ...r, mitigation: t }).mitigation.replace(/\b911\b/g, EMERGENCY_WORDS.unknown) : t);
const say = (label, r, t) => texts.push([label, shown(r, t)]);
for (const pb of ALL_PLAYBOOKS) {
  for (const r of [...(pb.risks || []), ...cookRisksFor(pb)]) {
    say(`${pb.type}:${r.id}`, r, r.mitigation);
    if (r.mitigationByMode && r.mitigationByMode.count) say(`${pb.type}:${r.id} (by headcount)`, r, r.mitigationByMode.count);
    for (const [ask, by] of Object.entries((r.copyByAnswer && r.copyByAnswer.mitigation) || {})) {
      for (const [answer, t] of Object.entries(by)) say(`${pb.type}:${r.id} (${ask}: ${answer})`, r, t);
    }
  }
}
for (const r of SHARED_SAFETY_RISKS) say(`Shared:${r.id}`, r, r.mitigation);
for (const r of SHARED_COMMON_RISKS) {
  say(`Shared:${r.id}`, r, typeof r.mitigation === 'function' ? r.mitigation(3) : r.mitigation);
  if (r.mitigationByMode) say(`Shared:${r.id} (by headcount)`, r, r.mitigationByMode.count(3));
  // A trip reads its own words (`onTrip`), in each mode: they are fixes too.
  if (r.onTrip) {
    say(`Shared:${r.id} (on a trip)`, r, typeof r.onTrip.mitigation === 'function' ? r.onTrip.mitigation(3) : r.onTrip.mitigation);
    if (r.onTrip.mitigationByMode) say(`Shared:${r.id} (on a trip, by headcount)`, r, r.onTrip.mitigationByMode.count(3));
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
