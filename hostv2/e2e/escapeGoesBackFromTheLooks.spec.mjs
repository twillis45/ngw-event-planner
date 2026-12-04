// ─── ESCAPE GOES BACK FROM THE LOOKS (coordinator, 12/4/2026) ───────────────
// On an iPad with a keyboard, Design this page (the Looks deck) is one level
// down from Your invite. Escape is back one level: it leaves the deck for Your
// invite. Inside the deck, Escape first closes what is open on top (a Layout or
// Colors menu, the "See them all" sheet), and while she types in Your message it
// belongs to the field. Measured at tablet-land (1194x834) and tablet-tall
// (834x1194). Made-up names only; every non-GET is aborted.
import { test, expect, settled, dateIn, openInviteDesign } from './fixtures.mjs';

const EV = {
  id: 'cust-esc-back', rsvpCode: 'esc-back-code-0000000001', name: 'Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'count', guestEstimate: 8, guestCountSource: 'host', hostName: 'Dana Example', hostContact: '(555) 010-2299',
  vendors: [], budget: [], timeline: [], guests: [], inviteStyle: 'auto',
};
const SIZES = [['tablet-land', 1194, 834], ['tablet-tall', 834, 1194]];
const DESIGN = '[data-guests-kit] [data-view="invite-design"]';
const INVITE = '[data-guests-kit] [data-view="invite"]';

const open = async (page, [w, h]) => {
  await page.setViewportSize({ width: w, height: h });
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?open=invite');
  await settled(page);
  await openInviteDesign(page);
  await expect(page.locator('[data-looks-deck]')).toBeVisible({ timeout: 10_000 });
};

for (const [label, w, h] of SIZES) {
  test(`${label}: Escape on the Looks goes back to Your invite`, async ({ page }) => {
    await open(page, [w, h]);
    await page.keyboard.press('Escape');
    await expect(page.locator(INVITE)).toBeVisible({ timeout: 5_000 });
    await expect(page.locator(DESIGN)).toHaveCount(0);
    expect((await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0])).inviteStyle, 'nothing saved').toBe('auto');
  });

  test(`${label}: Escape closes an open menu first, then the "See them all" sheet, and only then goes back`, async ({ page }) => {
    await open(page, [w, h]);
    await page.locator('[data-layout-menu]').click();
    await expect(page.getByRole('menu', { name: 'Layout' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu', { name: 'Layout' })).toHaveCount(0);
    await expect(page.locator(DESIGN)).toBeVisible();
    await expect(page.locator('[data-layout-menu]')).toBeFocused();

    await page.locator('[data-see-all]').click();
    await expect(page.locator('[data-looks-grid]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-looks-grid]')).toHaveCount(0);
    await expect(page.locator(DESIGN)).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.locator(INVITE)).toBeVisible({ timeout: 5_000 });
  });

  test(`${label}: while she types in Your message, Escape stays with the field`, async ({ page }) => {
    await open(page, [w, h]);
    const m = page.locator(DESIGN).getByRole('textbox', { name: 'Your message' });
    await m.click();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    await expect(page.locator(DESIGN)).toBeVisible();
  });
}
