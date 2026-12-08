// ─── THE GUESTS KIT SAYS EACH THING ONCE (Guests path audit, 12/3/2026) ─────
// On the audit's plan (src/lib/__tests__/fixtures/guestsAuditSeed.json, the one
// seed the jest pairings read too), at 390:
//   F-09  the Coming group counted rows ("Coming 1") while the headline counted
//         people ("2 of 12 coming"): the group says the people, 2.
//   F-17  the guest sheet's Reply control said "No" where the list and groups
//         say "Can't make it"; "Remove from the list" didn't say whom.
//   F-23  the bottom button said "Review your invite" where the path row says
//         "Your invite": one name, "Open your invite".
// The wording is the proposal in the renders (12/3/2026). Read from this browser
// only; nothing is sent.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import fs from 'node:fs';
import { PART_NAME } from './partNames.mjs';

const SEED = JSON.parse(fs.readFileSync(new URL('../../src/lib/__tests__/fixtures/guestsAuditSeed.json', import.meta.url), 'utf8'));

const openGuests = async (page, ev = SEED.plan) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-analytics-notice-seen', '1');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1&parts=new');
  await settled(page);
  await openSectionByName(page, PART_NAME.guests, { settle: 700 });
  await expect(page.locator('[data-guests-kit] [data-path]')).toBeVisible({ timeout: 10_000 });
};

test('F-09: the Coming group counts the people coming, as the headline does', async ({ page }) => {
  await openGuests(page);
  await expect(page.locator('[data-guests-kit] [data-group="yes"] .val')).toHaveText(String(SEED.truth.comingPeople));
});

test('F-23: the bottom button and the path row name the invite one way', async ({ page }) => {
  await openGuests(page);
  await expect(page.locator('[data-guests-kit] [data-step="invite"] .nm')).toHaveText('Your invite');
  await expect(page.locator('[data-guests-kit] .action .primary')).toHaveText('Open your invite');
});

test('F-17: the guest sheet says "Can’t make it" and names whom Remove removes', async ({ page }) => {
  await openGuests(page);
  await page.locator('[data-guests-kit] [data-group="pending"]').click();
  await page.locator('[data-guests-kit] [data-names]').getByText('Riley Park', { exact: true }).first().click();
  const sheet = page.getByRole('dialog').last();
  await expect(sheet.getByRole('group', { name: 'Reply' }).getByRole('button')).toHaveText(['Coming', 'Maybe', 'Can’t make it', 'No reply']);
  await expect(sheet.locator('button.danger')).toHaveText('Remove Riley Park');
});
