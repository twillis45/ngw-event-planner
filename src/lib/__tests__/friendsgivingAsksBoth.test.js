// ─── FRIENDSGIVING ASKS ABOUT ALLERGIES AND ABOUT DIETS, EACH ON ITS OWN (owner 12/13/2026) ───
// The allergy split renamed Friendsgiving's one table question to allergy-only and left nothing asking about diets, though
// the plan itself says "a real vegan dish" and "nothing a vegan friend can eat". Allergies are dangerous and get the
// label-every-dish treatment; diets are a plan for what people will eat. Two asks, two routes, never mixed.
import { getPlaybook } from '../playbooks';

const fg = getPlaybook('Friendsgiving');
const dec = (id) => fg.decisions.find((d) => d.id === id);
const task = (id) => fg.tasks.find((t) => t.id === id);

test('there is an allergy ask and a diets ask, and neither names the other', () => {
  const a = dec('dietary_table'), d = dec('diets_table');
  expect(a.label).toMatch(/allerg/i);
  expect(a.label).not.toMatch(/diet|vegan|vegetarian/i);
  expect(d).toBeTruthy();
  expect(d.label).toMatch(/diet/i);
  expect(d.label).not.toMatch(/allerg/i);
});

test('diets can be none, one or two, or several, and the default plans a dish for them', () => {
  const d = dec('diets_table');
  expect(d.options).toHaveLength(3);
  expect(d.options[0]).toMatch(/nobody/i);
  expect(d.options).toContain(d.default);
  expect(d.default).not.toBe(d.options[0]);
  expect(d.blocks).toContain('menu');
});

test('the diets route a real dish to a cook and never talk about safety', () => {
  const t = task('t_diet_route');
  expect(t).toBeTruthy();
  expect(t.label).toMatch(/vegetarian|vegan|gluten/i);
  expect(t.label).not.toMatch(/\bsafe\b|allerg/i);
  expect(t.whenChoice.id).toBe('diets_table');
});

test('the invitation asks the two questions separately, and the confirm step checks both', () => {
  const inv = task('t_invite').label;
  expect(inv).toMatch(/Any food allergies\?/);
  expect(inv).toMatch(/Any diets/);
  expect(inv).not.toMatch(/allergies or dietary/i);
  expect(fg.milestones.find((m) => m.id === 'fg_invite').name).toMatch(/allergy question and the diet question/);
  expect(fg.milestones.find((m) => m.id === 'fg_confirm').name).toMatch(/every allergy and every diet/);
});
