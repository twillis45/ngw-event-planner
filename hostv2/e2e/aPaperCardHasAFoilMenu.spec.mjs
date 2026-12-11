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

// MIGRATED (2c, round 3): "Foil: On" became the paper's gold by name ("Foil:
// Gold" on Plum), with Silver and Rose gold before Off.
test('a paper card: Foil Gold by default; Off is tried on, then saved by Use', async ({ page }) => {
  await open(page);
  await pick(page, 'plum-suede');
  await expect(page.locator('[data-look-name]')).toHaveText('Plum suede');
  await expect(sheet(page)).toHaveAttribute('data-foil', 'on', { timeout: 10_000 });
  const foil = page.locator('[data-foil-menu]');
  await expect(foil).toHaveText(/Foil: Gold/);
  await expect(page.locator('[data-colors-menu]')).toHaveCount(0);
  const box = await foil.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);

  await foil.click();
  await expect(page.getByRole('menuitemradio', { name: /^Gold/ })).toHaveAttribute('aria-checked', 'true');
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
  await expect(page.getByRole('menu', { name: 'Foil', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu', { name: 'Foil', exact: true })).toHaveCount(0);
  await expect(page.locator('[data-foil-menu]')).toBeFocused();
  await expect(page.locator('[data-looks-deck]')).toBeVisible();
});

// ─── ROUND 3 (2c): Silver/Pewter and Rose gold in the Foil menu, and Finish ───
test('the Foil menu names each paper’s metals; Pewter on Ivory; a pick is tried on, then saved by Use', async ({ page }) => {
  await open(page);
  await pick(page, 'ivory-paper');
  await page.locator('[data-foil-menu]').click();
  await expect(page.getByRole('menuitemradio')).toHaveText([/^Antique gold/, /^Pewter/, /^Rose gold/, /^Off/]);
  await page.getByRole('menuitemradio', { name: /^Pewter/ }).click();
  await expect(page.locator('[data-foil-menu]')).toHaveText(/Foil: Pewter/);
  await expect(sheet(page)).toHaveAttribute('data-metal', 'silver', { timeout: 10_000 });
  expect((await stored(page)).inviteStyle, 'tried on, not saved').toBe('auto');
  await lit(page).click();
  await expect.poll(async () => (await stored(page)).inviteStyle).toBe('ivory-paper:silver');
});

test('Finish: Flat / Embossed / Debossed on a paper card only, keeping the foil; Embossed by default', async ({ page }) => {
  await open(page, { inviteStyle: 'taupe-suede:rose' });
  const fin = page.locator('[data-finish-menu]');
  await expect(fin).toHaveText(/Finish: Embossed/);
  expect((await fin.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await fin.click();
  await expect(page.getByRole('menuitemradio')).toHaveText([/^Flat/, /^Embossed/, /^Debossed/]);
  await page.getByRole('menuitemradio', { name: /^Debossed/ }).click();
  // On her own paper a pick saves, as Colors does on her own palette.
  await expect.poll(async () => (await stored(page)).inviteStyle).toBe('taupe-suede:rose:debossed');
  await expect(sheet(page)).toHaveAttribute('data-press', 'debossed', { timeout: 10_000 });
  await pick(page, 'cloud-clay');
  await expect(page.locator('[data-finish-menu]')).toHaveCount(0);
});
