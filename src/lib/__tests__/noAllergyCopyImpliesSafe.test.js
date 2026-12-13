// Stage 4 (owner, 12/13/2026): allergies are dangerous. No playbook checklist item or risk line that
// names an allergy may call it "covered", "safe" or "no worries", and none may mix allergy and diet in one label.
import { ALL_PLAYBOOKS } from '../playbooks';

const ALLERGY = /\ballerg/i;
const DIET = /\b(dietary|diets?|vegetarian|vegan|kosher|halal|pescatarian)\b/i;
const ALL_CLEAR = /\b(covered|no worries|nothing with|all clear|is safe|are safe|allergy[- ]safe|safe (plate|dish|option|meal))\b/i;

const lines = [];
for (const p of ALL_PLAYBOOKS) {
  for (const c of p.dayOfChecklist || []) lines.push([`${p.type} checklist ${c.id}`, c.label, c.detail]);
  for (const r of p.risks || []) lines.push([`${p.type} risk ${r.id}`, r.trigger, r.mitigation]);
}

describe('checklist and risk copy about allergies', () => {
  test('there are lines to check', () => expect(lines.length).toBeGreaterThan(20));
  test.each(lines.filter(([, ...t]) => t.some((x) => ALLERGY.test(x || ''))))('%s never claims an allergy is safe or covered', (_id, ...text) => {
    expect(text.join(' | ')).not.toMatch(ALL_CLEAR);
  });
  test('a checklist LABEL never names an allergy and a diet together', () => {
    const bad = lines.filter(([id, label]) => /checklist/.test(id) && ALLERGY.test(label || '') && DIET.test(label || '')).map(([id]) => id);
    expect(bad).toEqual([]);
  });
});
