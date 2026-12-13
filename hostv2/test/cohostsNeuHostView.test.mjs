// CO1 (?neu=1) is a SOURCE-text check only: the signed-in host list needs a real sign-in the e2e bundle cannot give. It pins that the host view
// gets its depth-look class, the inline "Invite sent to" line, the initial avatar and the remove-is-a-hold footnote, all behind neuIsOn().
import { test, expect } from 'vitest';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../src/CohostsSheet.jsx', import.meta.url), 'utf8');
test('CO1 host view is gated and carries its parts', () => {
  expect(src).toMatch(/className=\{neu \? 'neu-cohost-host' : undefined\}/);
  expect(src).toMatch(/neu && sentTo && !warn/);
  expect(src).toMatch(/Invite sent to \{sentTo\}\./);
  expect(src).toMatch(/neu && <i className="neu-co-ava"/);
  expect(src).toMatch(/Remove is a hold: they lose the plan at once\./);
});
