// L3 (lodging audit 2026-12-14, G4): the guest note for a house the host rented. It told 8 guests "The rate is $727 a
// night - give them the code CONF-12345 when you book" ($727 is the whole house, the code is the host's own) and
// said "that that". Seed: a rented house, typed $3,200, 8 guests, a host code.
import { test, expect } from './fixtures.mjs';
import { groupBooked, bootCockpit } from './lodgingFixesSeed.mjs';

test('L3 a rental seed: the note says where we stay and what each owes, and never the host-only parts', async ({ page }) => {
  await bootCockpit(page, groupBooked());
  const note = (await page.locator('.lc-draft').innerText()).replace(/\s+/g, ' ');
  expect(note).toMatch(/We’re staying at Lakeside House/);
  expect(note).toMatch(/\$400/);
  expect(note).not.toMatch(/give them/i);
  expect(note).not.toMatch(/CONF-12345/);
  expect(note).not.toMatch(/\$727/);
  expect(note).not.toMatch(/that that/i);
});
