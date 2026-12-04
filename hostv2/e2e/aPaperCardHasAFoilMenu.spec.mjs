// ─── A PAPER CARD HAS A FOIL MENU (round 2b, coordinator 12/4/2026: "Keep
// 'Foil: On ⌄' as a menu, shown only on paper cards") ─────────────────────────
// In the Looks deck: Plum suede, Taupe suede and Ivory paper are cards, foil on.
// On a paper card, "Foil: On ⌄" sits with Layout (and no Colors); Off is tried
// on with the card (the preview's foil goes flat) and saved only by Use. A
// palette card has no Foil menu. Escape closes the menu first.
// Made-up names only; nothing leaves the browser (every non-GET is aborted).
import { test, expect, settled, dateIn, openInviteDesign } from './fixtures.mjs';

const EVENT = (over = {}) => ({
  id: 'cust-paper-menu', rsvpCode: 'paper-menu-code-000000001', name: 'Sample Spring Dinner', type: 'Dinner',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venue: 'Example Hall', venueCity: 'Springfield', venueState: 'VA',
  hostName: 'Dana Example', guestEstimate: 12, guestMode: 'count', guests: [], vendors: [], budget: [], timeline: [],
  inviteStyle: 'auto', ...over,
});
const open = async (page, over) => {
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-analytics-notice-seen', '1');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EVENT(over));
  await page.goto('?open=invite');
  await settled(page);
  await openInviteDesign(page);
  await expect(page.locator('[data-looks-deck] [data-invite-preview]')).toBeVisible({ timeout: 10_000 });
};
const sheet = (page) => page.frameLocator('[data-looks-deck] [data-invite-preview]').locator('.inv2-sheet');
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
const lit = (page) => page.locator('[data-guests-kit] .primary:visible:not([disabled])');
const pick = async (page, value) => {
  await page.locator('[data-see-all]').click();
  await page.locator(`[data-look-tile="${value}"]`).click();
};

test('a paper card: Foil On by default; Off is tried on, then saved by Use', async ({ page }) => {
  await open(page);
  await pick(page, 'plum-suede');
  await expect(page.locator('[data-look-name]')).toHaveText('Plum suede');
  await expect(sheet(page)).toHaveAttribute('data-foil', 'on', { timeout: 10_000 });
  const foil = page.locator('[data-foil-menu]');
  await expect(foil).toHaveText(/Foil: On/);
  await expect(page.locator('[data-colors-menu]')).toHaveCount(0);
  const box = await foil.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);

  await foil.click();
  await expect(page.getByRole('menuitemradio', { name: /^On/ })).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('menuitemradio', { name: /^Off/ }).click();
  await expect(foil).toHaveText(/Foil: Off/);
  await expect(sheet(page)).toHaveAttribute('data-foil', 'off', { timeout: 10_000 });
  expect((await stored(page)).inviteStyle, 'tried on, not saved').toBe('auto');

  await expect(lit(page)).toHaveText('Use Plum suede');
  await lit(page).click();
  await expect.poll(async () => (await stored(page)).inviteStyle).toBe('plum-suede:flat');
  await expect(page.locator('[data-look-in-use]')).toContainText('Plum suede is on your invite.');
});

test('on her own paper, a Foil pick saves, as Colors does on her own palette', async ({ page }) => {
  await open(page, { inviteStyle: 'ivory-paper' });
  await expect(page.locator('[data-look-name]')).toHaveText('Ivory paper');
  await page.locator('[data-foil-menu]').click();
  await page.getByRole('menuitemradio', { name: /^Off/ }).click();
  await expect.poll(async () => (await stored(page)).inviteStyle).toBe('ivory-paper:flat');
});

test('a palette card has no Foil menu; Escape closes the Foil menu first', async ({ page }) => {
  await open(page);
  await pick(page, 'cloud-clay');
  await expect(page.locator('[data-look-name]')).toHaveText('Cloud & Clay');
  await expect(page.locator('[data-foil-menu]')).toHaveCount(0);
  await pick(page, 'taupe-suede');
  await page.locator('[data-foil-menu]').click();
  await expect(page.getByRole('menu', { name: 'Foil' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu', { name: 'Foil' })).toHaveCount(0);
  await expect(page.locator('[data-foil-menu]')).toBeFocused();
  await expect(page.locator('[data-looks-deck]')).toBeVisible();
});
