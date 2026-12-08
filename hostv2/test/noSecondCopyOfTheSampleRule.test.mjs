// ─── ONE RULE FOR "THIS PLAN IS A SAMPLE" (lib/samplePlan) ──────────────────
// hostv2's cloud-hydration filter once kept its own /^demo-/ copy of
// isRealHostEvent, so 28 sample rows in an account (ev-x-*, ev-dmv-*) flowed
// into the plan switcher and a signed-in edit uploaded them. The rule is
// lib/samplePlan.isSampleEventId, reached through lib/welcomeGate
// isRealHostEvent. This is a claim about FILE CONTENT (no second regex), so a
// text gate is the direct evidence; the behavior (a sample id is refused) is
// proved in src/lib/__tests__/samplePlanIsOneRule.test.js and
// src/lib/api/__tests__/aSamplePlanNeverSyncs.test.js.
import { describe, test, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const HOSTV2 = fileURLToPath(new URL('..', import.meta.url));
const REPO = join(HOSTV2, '..');
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
  const p = join(dir, d.name);
  if (d.isDirectory()) return d.name === '__tests__' || d.name === 'node_modules' ? [] : walk(p);
  return /\.(jsx?|mjs)$/.test(d.name) ? [p] : [];
});

describe('nobody re-states the sample rule', () => {
  test('no /^demo-/ test of an event id in hostv2/src or src/lib (App.js is the frozen donor)', () => {
    const offenders = [...walk(join(HOSTV2, 'src')), ...walk(join(REPO, 'src/lib'))]
      .filter((f) => /\/\^demo-\//.test(readFileSync(f, 'utf8')))
      .map((f) => relative(REPO, f));
    expect(offenders).toEqual([]);
  });
  test('the hydration filter reads isRealHostEvent', () => {
    const shell = readFileSync(join(HOSTV2, 'src/HostShellV2.jsx'), 'utf8');
    expect(shell).toMatch(/const fresh = evs\.filter\([^\n]*isRealHostEvent\(e\)\)/);
  });
});
