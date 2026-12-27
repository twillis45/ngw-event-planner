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

const reply = (guests) => ({ ...PLAN, foodChoices: ALL, dietaryNoted: true, dietaryNotedTags: [], guests });
const NEU = '?elegant=1&parts=new&shell=new&neu=1';
const card = async (page, guests, shot) => {
  await boot(page, reply(guests), NEU);
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
  const c = page.locator('[data-diet-reopen]');
  await expect(c).toBeVisible();
  if (process.env.KN_SHOTS) await page.screenshot({ path: process.env.KN_SHOTS + '-' + shot + '.png', fullPage: true });
  return c;
};
// Nothing on the card is wider than its box: a long reply wraps.
const wraps = (c) => c.evaluate((el) => [el, ...el.querySelectorAll('*')].filter((n) => n.scrollWidth > n.clientWidth + 1 && n.clientWidth > 0
  && n.getBoundingClientRect().right > el.getBoundingClientRect().right + 1).map((n) => n.className || n.tagName));

// The sentences are the owner's (approved 12/26/2026).
test('two requests the app cannot sort: each shown as written, and the host is asked', async ({ page }) => {
  const c = await card(page, [
    { id: 'a', name: 'Sam Test', rsvp: 'Yes', needs: 'Two kids’ meals (ages 6, 9)' },
    { id: 'b', name: 'Kim Test', rsvp: 'Yes', needs: 'Wheelchair-accessible seating' },
  ], 'requests');
  await expect(c.locator('[data-chip]')).toHaveText(['Two kids’ meals (ages 6, 9) · new', 'Wheelchair-accessible seating · new']);
  await expect(c.locator('.nr-line')).toHaveText('We’re not sure what some guests meant. Read their notes and ask if any could be an allergy. It’s open again until you note these.');
  expect(await wraps(c)).toEqual([]);
});

test('a severe reaction leads as an allergy report and stays in the title', async ({ page }) => {
  const c = await card(page, [{ id: 'a', name: 'Ana Test', rsvp: 'Yes', needs: 'severe kiwi allergy, vegan' }], 'severe-kiwi');
  await expect(c.locator('.nr-title')).toHaveText('Ana Test reported severe kiwi allergy, vegan.');
  await expect(c.locator('.nr-line')).toContainText('A guest reported an allergy.');
  await expect(c.locator('[data-chip]').first()).toHaveText('Severe kiwi allergy, vegan · new');
});

test('an allergy beside an unsorted reply: the report, then the question', async ({ page }) => {
  const c = await card(page, [
    { id: 'a', name: 'Ana Test', rsvp: 'Yes', allergens: ['Peanut'] },
    { id: 'b', name: 'Ben Test', rsvp: 'Yes', needs: 'celery gives me hives' },
  ], 'mixed');
  await expect(c.locator('.nr-line')).toHaveText('A guest reported an allergy. We’re also not sure what one note meant. Read it and ask if it could be an allergy. It’s open again until you note these.');
  await expect(c.locator('[data-chip]')).toHaveText(['Nut allergy · new', 'Celery gives me hives · new']);
  expect(await wraps(c)).toEqual([]);
});

test('a long note is never cut; the chip wraps', async ({ page }) => {
  const needs = 'vegetarian, no onions, celery makes her stop breathing';
  const c = await card(page, [{ id: 'a', name: 'Ana Test', rsvp: 'Yes', needs }], 'long-celery');
  await expect(c.locator('[data-chip]', { hasText: 'celery' })).toHaveText('Vegetarian, no onions, celery makes her stop breathing · new');
  await expect(c.locator('.nr-title')).toHaveText('Ana Test sent a food note.');   // owner, 12/26/2026: the words are said once, below
  await expect(c.locator('.nr-line')).toContainText('We’re not sure what a guest meant.');
  expect(await wraps(c)).toEqual([]);
});

test('a long reply that says allergy still reads as an allergy', async ({ page }) => {
  const needs = 'Please seat us by the door, and I am allergic to mustard';
  const c = await card(page, [{ id: 'a', name: 'Ana Test', rsvp: 'Yes', needs }], 'long-allergy');
  await expect(c.locator('.nr-title')).toHaveText('Ana Test sent a food note.');
  await expect(c.locator('.nr-line')).toContainText('A guest reported an allergy.');
  await expect(c.locator('[data-chip]')).toContainText([/allergic to mustard/i]);
  expect(await wraps(c)).toEqual([]);
});

test('a note that says more than the chips is shown on the guest’s row', async ({ page }) => {
  await boot(page, { ...PLAN, guests: [{ id: 'a', name: 'Sam Test', rsvp: 'Yes', allergens: ['Peanut'], needs: 'Peanut, kiwi allergy' }] }, '?elegant=1&guests=old');
  await openSectionByName(page, 'Guests');
  await settled(page);
  const row = page.locator('.rrow', { hasText: 'Sam Test' });
  await expect(row.locator('[data-guest-words]')).toContainText('In their words');
  await expect(row.locator('[data-guest-words]')).toContainText('Peanut, kiwi allergy');
  if (process.env.KN_SHOTS) await page.screenshot({ path: process.env.KN_SHOTS + '-guest-row.png', fullPage: true });
});

test('the Guests page names each Allergies entry once', async ({ page }) => {
  await boot(page, { ...PLAN, venueKind: 'home', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: quietDateIn(14),
    guests: [{ id: 'a', name: 'Sam Test', rsvp: 'Yes', allergens: ['Peanut allergy', 'kiwi'] }] }, '?elegant=1');
  await openSectionByName(page, 'Guests', { settle: 700 });
  await page.locator('[data-guests-kit] [data-group]').first().click();
  const row = page.locator('[data-guests-kit] [data-guest="a"]');
  await expect(row).toContainText('Kiwi allergy');
  await expect(row).toContainText('Peanut allergy');
  await expect(row).not.toContainText(/allergy allergy/i);
  if (process.env.KN_SHOTS) await page.screenshot({ path: process.env.KN_SHOTS + '-kit-row.png', fullPage: true });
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
