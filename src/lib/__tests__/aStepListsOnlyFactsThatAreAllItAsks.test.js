// A STEP LISTS `facts` ONLY WHEN THEY ARE EVERYTHING IT ASKS (owner, 12/27/2026); otherwise `facts: []` and only her tick closes it.
// The approved list (src/lib/__fixtures__/stepsTheAppMayFinish.json) is the census: key, exact words, exact facts, for every variant
// (an answer's words or facts, the no-caterer words, the shared steps). A test cannot judge whether words are covered; it makes
// someone read them again when a step gains facts or an approved step's words or facts change. Named exceptions: the eight
// reply-chasing steps (owner rulings 11/20/2026 and 12/26/2026).
import { ALL_PLAYBOOKS, DERIVED_STEP_FACTS, playbookChecklist } from '../playbooks';
import { hostStepsFor } from '../playbooks/hostSteps';
import { everyDeclaredStep, stepFactsFor } from '../stepTarget';
import { effectiveDone, factsATickRecords } from '../taskEngine';
import { DINNER_OWN_STEPS } from '../tripMeals';
import APPROVED from '../__fixtures__/stepsTheAppMayFinish.json';

const shared = /^(dest_|intl_|cel-|fa-|tm-|hs-)/;
// The host-answer steps have no playbook row: their words are the generator's own.
const HOST_WORDS = Object.fromEntries(hostStepsFor({ food: true, owed: [], guests: 2 }).map((s) => [`hs-${s.key}`, s.under ? `${s.title}: ${s.under}` : s.title]));
const declared = (s) => {
  const own = DINNER_OWN_STEPS.find((d) => `cel-${d.key}` === s.id);
  return own ? { ...own, id: s.id } : { ...s, facts: s.facts || DERIVED_STEP_FACTS[s.id] || [], ...(HOST_WORDS[s.id] ? { label: HOST_WORDS[s.id] } : null) };
};
const variants = (s) => {
  const facts = s.facts || [];
  const words = s.label || s.name || '';
  const out = [['base', words, facts]];
  const picks = new Set([...Object.entries(s.copyByAnswer || {}), ...Object.entries(s.factsByAnswer || {})]
    .flatMap(([d, m]) => Object.keys(m).map((o) => `${d}\u0000${o}`)));
  for (const p of picks) {
    const [d, o] = p.split('\u0000');
    out.push([`${d}=${o}`, ((s.copyByAnswer || {})[d] || {})[o] || words, ((s.factsByAnswer || {})[d] || {})[o] || facts]);
  }
  if (s.labelWithoutCaterer) out.push(['noCaterer', s.labelWithoutCaterer, s.factsWithoutCaterer || facts]);
  return out;
};
const walk = () => {
  const seen = new Map();
  for (const pb of Object.values(ALL_PLAYBOOKS)) {
    for (const step of everyDeclaredStep(pb)) {
      const s = declared(step);
      const key = shared.test(s.id) ? `shared:${s.id}` : `${pb.type}:${s.id}`;
      for (const [variant, words, facts] of variants(s)) {
        if (facts.length) seen.set(`${key} | ${variant}`, { key, variant, words, facts: [...facts] });
      }
    }
  }
  return [...seen.values()].sort((a, b) => `${a.key} ${a.variant}`.localeCompare(`${b.key} ${b.variant}`));
};

test('only approved steps list facts, with the approved words and facts', () => {
  const byName = (rows) => Object.fromEntries(rows.map((r) => [`${r.key} | ${r.variant}`, `${r.words} | ${r.facts.join(' ')}`]));
  expect(byName(walk())).toEqual(byName(APPROVED.steps));
});

// The two the first count guard missed: its test plan had no caterer. Each plan type is tried with each caterer answer until the row shows.
const booked = { id: 'e', date: '2027-06-01', guestMode: 'count', guestEstimate: 20, guestCountSource: 'host',
  vendors: [{ id: 'v', name: 'Fork Catering', category: 'Catering', status: 'booked', cost: 900 }] };
const withCaterer = (id) => {
  for (const pb of Object.values(ALL_PLAYBOOKS)) {
    const picks = [{}, ...(pb.decisions || []).flatMap((d) => (d.options || []).map((o) => String((o && (o.value || o.label)) || o))
      .filter((o) => /cater/i.test(o)).map((o) => ({ [d.id]: o })))];
    for (const foodChoices of picks) {
      const event = { ...booked, type: pb.type, foodChoices };
      const row = (playbookChecklist(event) || []).find((r) => String(r.id).endsWith(`-${id}`));
      if (row) return { event, row };
    }
  }
  return null;
};
test.each(['t_confirm_order', 'fa-caterer'])('%s: a booked caterer and a number do not close it', (id) => {
  const hit = withCaterer(id);
  expect(hit).toBeTruthy();
  expect(stepFactsFor(hit.event, hit.row)).toEqual([]);
  expect(effectiveDone(hit.event, hit.row)).toBe(false);
  expect(effectiveDone(hit.event, { ...hit.row, done: true })).toBe(true);
});

// A TICK STILL RECORDS THE DIETS "NOTED" where it did before the facts were emptied (the side effect of those facts). The
// allergies are not on this list (owner, 12/28/2026, B6): ticking "Collect food allergies" with no answer opens the answer instead.
test.each([['Sunday Dinner', 't-headcount', 'dietaryNoted'], ['Sweet 16', 't_menu_order', 'dietaryNoted'],
])('%s %s: her tick records %s', (type, id, key) => {
  const event = { id: 'e', type, date: '2027-06-01', guestMode: 'count', guestEstimate: 20 };
  const row = (playbookChecklist(event) || []).find((r) => String(r.id).endsWith(`-${id}`));
  expect(factsATickRecords(event, row)).toEqual({ [key]: true });
  expect(factsATickRecords({ ...event, [key]: true }, row)).toEqual({});
});
