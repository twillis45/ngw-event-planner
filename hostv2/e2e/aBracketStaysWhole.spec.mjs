// ─── A GUEST'S WORDS STAY WHOLE, AND ONLY AN ALLERGY IS CALLED ONE (owner's iPad, 12/26/2026) ──
// The Food page's reply card read "9) allergy" and "Wheelchair-accessible seating allergy". Run here: the card shows each
// reply as written, and the guest editor's list box keeps a bracketed entry as one. The reader is src/lib/splitList and
// lib/dietRows (jest: aGuestsWordsAreNotAnAllergy).
// Self-pinned: drives a 390 phone itself. Made-up names only.
import { test, expect, settled, quietDateIn, openSectionByName } from './fixtures.mjs';

const PLAN = { id: 'm', name: 'Cookout', type: 'The Cookout', createdAt: '2026-11-20', date: quietDateIn(30), guestMode: 'list', budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707' };
const ALL = { grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Full bar + punch', game_day: 'No — cookout only', fire_type: 'Charcoal' };
test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

const boot = async (page, plan, query) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, plan);
  await page.goto(query);
  await settled(page);
};

test('the reply card shows each request as written, and calls none of them an allergy', async ({ page }) => {
  await boot(page, {
    ...PLAN, foodChoices: ALL, dietaryNoted: true, dietaryNotedTags: [],
    guests: [
      { id: 'a', name: 'Sam Test', rsvp: 'Yes', needs: 'Two kids’ meals (ages 6, 9)' },
      { id: 'b', name: 'Kim Test', rsvp: 'Yes', needs: 'Wheelchair-accessible seating' },
    ],
  }, '?elegant=1&parts=new&shell=new&neu=1');
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
  const card = page.locator('[data-diet-reopen]');
  await expect(card.locator('[data-chip]')).toHaveText(['Two kids’ meals (ages 6, 9) · new', 'Wheelchair-accessible seating · new']);
  await expect(card).not.toContainText(/allergy/i);
  if (process.env.KN_SHOTS) await page.screenshot({ path: process.env.KN_SHOTS });
});

test('the guest’s Allergies box keeps a bracketed entry whole', async ({ page }) => {
  await boot(page, { ...PLAN, guests: [{ id: 'a', name: 'Sam Test', rsvp: 'Yes' }] }, '?elegant=1&guests=old');
  await openSectionByName(page, 'Guests');
  await settled(page);
  await page.locator('.rrow', { hasText: 'Sam Test' }).locator('.grow button').first().click();
  const box = page.getByRole('textbox', { name: /Allergies for Sam/ });
  await box.fill('tree nuts (almonds, cashews), kiwi');
  await box.press('Enter');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].guests[0].allergens))
    .toEqual(['tree nuts (almonds, cashews)', 'kiwi']);
});
