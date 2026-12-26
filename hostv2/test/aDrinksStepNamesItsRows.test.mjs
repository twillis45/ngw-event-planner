// A step that asks who is bringing drinks declares it, so its landing shows the drink rows (owner, 12/25/2026).
// e2e: aDrinksStepLandsOnTheDrinkRows.spec.mjs measures the landing; this holds every playbook to the declaration.
import { readFileSync } from 'node:fs';
import { it as test, expect } from 'vitest';
import { landingSelectors } from '../src/landingTargets.js';
import { ALL_PLAYBOOKS } from '@app/lib/playbooks';
import { STEP_TARGETS } from '@app/lib/stepTarget';
import { resolveRoute } from '@app/lib/routeResolver';

const bringingSteps = ALL_PLAYBOOKS.flatMap((pb) => (pb.tasks || [])
  .filter((t) => (STEP_TARGETS[t.target] || {}).route?.focusField === 'bringing').map((t) => ({ type: pb.type, ...t })));

test('a bringing step names drinks in its words exactly when its landing names the Drinks rows', () => {
  expect(bringingSteps.length).toBeGreaterThan(0);
  const wrong = bringingSteps.filter((t) => /drinks/i.test(t.label) !== (resolveRoute(STEP_TARGETS[t.target].route).group === 'Drinks'));
  expect(wrong.map((t) => `${t.type} ${t.id} ${t.target}`)).toEqual([]);
});

test('the shared landing helper aims at the rows the step names (landingTargets.js, owner 12/13/2026)', () => {
  for (const t of bringingSteps) {
    const r = resolveRoute(STEP_TARGETS[t.target].route);
    const sel = landingSelectors(r);
    if (r.group) expect(sel, `${t.type} ${t.id}`).toEqual([`[data-food-section="bringing"] [data-bringer-group="${r.group}"]`]);
    else expect(sel, `${t.type} ${t.id}`).toBeNull();
  }
});

test('the bringing label is written once; every bringing target reads it', () => {
  const src = readFileSync(new URL('../../src/lib/stepTarget.js', import.meta.url), 'utf8');
  expect(src.split(STEP_TARGETS.bringing.label).length - 1).toBe(1);
});
