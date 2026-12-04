// ─── THE DAY-OF LIST SAYS ITS OCCASION ONCE (coordinator, 12/3/2026) ─────────
// The Day's "Before guests arrive" line read "the things that actually matter
// for a the cookout": the type is "The Cookout" in the taxonomy, and the line
// put its own "a" in front of it. lib/occasionWords aOccasion decides the
// article once ("a cookout", "an anniversary", "a Friendsgiving").
import { playbookDayOfChecklist } from '../playbooks';

const at = (type) => ({ id: 'd', type, date: '2026-12-20', guests: [], vendors: [], budget: [], timeline: [] });

test('"The Cookout" reads "for a cookout", never "a the cookout"', () => {
  const d = playbookDayOfChecklist(at('The Cookout'));
  expect(d && d.because).toBe('the things that actually matter for a cookout');
});

test('the article follows the word: "an anniversary"', () => {
  const d = playbookDayOfChecklist(at('Anniversary'));
  if (d && /actually matter/.test(d.because)) expect(d.because).toMatch(/for an anniversary$/);
});

test('no "a the" for any type in the taxonomy', () => {
  for (const t of ['The Cookout', 'Birthday Party', 'Friendsgiving', 'Watch Party', 'Retirement', 'Repast', 'Crab Feast']) {
    const d = playbookDayOfChecklist(at(t));
    if (d) expect(d.because).not.toMatch(/\ba the\b/i);
  }
});
