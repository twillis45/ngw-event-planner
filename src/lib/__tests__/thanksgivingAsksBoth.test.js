// ─── THANKSGIVING HOSTING ASKS ABOUT ALLERGIES AND ABOUT DIETS, EACH ON ITS OWN (owner 12/13/2026: "yes for thanksgiving") ───
// Same split as Friendsgiving: one mixed "dietary need" question becomes an allergy ask (the dangerous one) and a diets ask
// (a plan for what people will eat). The allergy decision keeps its id, so saved events still resolve.
import { getPlaybook } from '../playbooks';

const tg = getPlaybook('Thanksgiving Hosting');
const dec = (id) => tg.decisions.find((d) => d.id === id);
const task = (id) => tg.tasks.find((t) => t.id === id);

test('an allergy ask and a diets ask, and neither names the other', () => {
  const a = dec('dietary_table'), d = dec('diets_table');
  expect(a.label).toMatch(/allerg/i);
  expect(a.label).not.toMatch(/diet|vegan|vegetarian/i);
  expect(d).toBeTruthy();
  expect(d.label).toMatch(/diet/i);
  expect(d.label).not.toMatch(/allerg/i);
  expect(d.options).toHaveLength(3);
  expect(d.options).toContain(d.default);
  expect(d.blocks).toContain('menu');
});

test('the diets get their own step and never talk about safety; the allergy step stays on the allergy answer', () => {
  const t = task('t_diet_route');
  expect(t.label).toMatch(/vegan|vegetarian|gluten/i);
  expect(t.label).not.toMatch(/\bsafe\b|allerg/i);
  expect(t.whenChoice.id).toBe('diets_table');
  expect(task('t_dietary').label).toMatch(/allerg/i);
  expect(task('t_dietary').label).not.toMatch(/vegan|vegetarian/i);
});

test('the invitation and the headcount check name both', () => {
  expect(task('t_invite').label).toMatch(/allerg/i);
  expect(task('t_invite').label).toMatch(/diet/i);
  expect(tg.milestones.find((m) => m.id === 'tg_headcount').name).toMatch(/allerg/i);
  expect(tg.milestones.find((m) => m.id === 'tg_headcount').name).toMatch(/diet/i);
});
