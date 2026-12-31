// Owner, 12/11/2026 04:59 (Ryan's watch party, light): "Name who brings each
// dish" on Next step "doesn't take the user to the step". The step routes to
// the Food page's Bringing section, which rendered nothing until a dish was
// already guest-brought. Opened from a step it now always has rows to name.
import { readFileSync } from 'node:fs';
import { it as test, expect } from 'vitest';
const shell = readFileSync(new URL('../src/HostShellV2.jsx', import.meta.url), 'utf8');
const target = readFileSync(new URL('../../src/lib/stepTarget.js', import.meta.url), 'utf8');

// Owner, 12/30/2026: the hand-off list shows with or without a step, drinks included (the rows: lib/whoBrings).
test('opened from a step, Bringing renders when only her own lines exist', () => {
  expect(shell).toContain("const fromStep = sheet.kind === 'bringing';");
  expect(shell).toContain('const yours = handOffRows(event, foodPlan)');
  expect(shell).toContain('if (!rows.length && !taken.length && !yours.length && !own) return null;'); // 12/30/2026 (BYOB): the "everyone brings their own" line also keeps the section
});
test('drinks can be handed off, and a step opens the list', () => {
  expect(shell).not.toContain("i.group !== 'Drinks'");
  expect(shell).toContain('(fromStep && !rows.length)');
});
test('the button says what it opens, not "each dish" for a drinks step', () => {
  expect(target).toContain("label: 'Name who’s bringing what'");
  expect(String(target.includes('Name who brings each dish'))).toBe('false');
});
