// ─── A GUEST'S FIELDS SHOW WHAT THE PLAN NOW SAYS ───────────────────────────
// Seen by the owner on live 2314e8e1, 11/29/2026, at 1194: Ada Pine open in the
// Guests kit's pane, then a list imported that gave her an email. The pane's
// "Email" button appeared (it read the plan) but "How to reach them" still showed
// an empty Email field: the fields took their value once, when the pane first
// showed her. Any change that comes from elsewhere (an import, Undo, another tab,
// a guest's own reply) must show in the fields too. Made-up names only.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

const EV = {
  id: 'gk-follow', name: 'Thanksgiving at ours', type: 'Thanksgiving', createdAt: '2026-11-20', date: dateIn(20),
  guestMode: 'list', guestEstimate: 14, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(10),
  vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Ada Pine', rsvp: 'Yes' }, { id: 'g1', name: 'Bo Reed', email: 'bo@example.com' }],
};
const CSV = 'name,email,phone,rsvp_status\nAda Pine,ada@example.com,(555) 010-0100,yes\n';

for (const [w, h] of [[1194, 834], [390, 844]])
test(`an import that gives Ada an email and a phone shows in her fields — ${w}x${h}`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1&guests=kit');
  await settled(page);
  await openSectionByName(page, 'Guests', { settle: 700 });
  const kit = page.locator('[data-guests-kit]');
  // Ada open first: in the iPad's pane, or her sheet on a phone (then closed).
  const yes = kit.locator('[data-group="yes"]');
  if ((await yes.getAttribute('aria-expanded')) !== 'true') await yes.click();
  await kit.locator('[data-guest="g0"]').click();
  const email = page.getByRole('textbox', { name: 'Email', exact: true });
  await expect(email).toHaveValue('');
  if (w < 700) await page.locator('.gk-sheet').getByRole('button', { name: 'Done' }).click();
  await kit.getByRole('button', { name: 'More' }).click();
  await kit.locator('[data-import]').click();
  const sheet = kit.locator('[data-import-sheet]');
  await sheet.locator('input[aria-label="Guest CSV file"]').setInputFiles({ name: 'f.csv', mimeType: 'text/csv', buffer: Buffer.from(CSV) });
  await sheet.getByRole('button', { name: 'Bring them in' }).click();
  if (w < 700) { await kit.locator('[data-guest="g0"]').click(); }
  await expect(email).toHaveValue('ada@example.com');
  await expect(page.getByRole('textbox', { name: 'Phone', exact: true })).toHaveValue(/555.*010.*0100/);
});

test('her name follows too: an Undo after a rename puts the old name back in the field', async ({ page }) => {
  await page.setViewportSize({ width: 1194, height: 834 });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1&guests=kit');
  await settled(page);
  await openSectionByName(page, 'Guests', { settle: 700 });
  const kit = page.locator('[data-guests-kit]');
  const yes = kit.locator('[data-group="yes"]');
  if ((await yes.getAttribute('aria-expanded')) !== 'true') await yes.click();
  await kit.locator('[data-guest="g0"]').click();
  const name = kit.getByRole('textbox', { name: 'Name', exact: true });
  await name.fill('Ada Pine-Lee');
  await name.blur();
  await kit.locator('[data-done]').getByRole('button', { name: 'Undo' }).click();
  await expect(name).toHaveValue('Ada Pine');
});
