// ─── THE GUEST PANEL IS IN PLACE (owner 12/15/2026: "never can see or input the guests at the point a change needs to be made") ───
// Seats and Food each wear a "Guests" key. It opens one panel over the surface: the guests that surface needs, a tap opens the guest's own
// sheet, an "Add a guest" box adds one, and when the panel closes the surface shows its new number and focus is back on the key.
// Made-up plans; nothing is sent.
import { test, expect, settled, openSectionByName, dateIn } from './fixtures.mjs';
import { newPage } from './focusLandingKit.mjs';

const G = (i, extra) => ({ id: 'g' + i, name: 'Guest Number' + i, email: 'g' + i + '@example.com', rsvp: 'Yes', ...extra });
const PLAN = { id: 'gp-plan', name: 'Sunday Brunch', type: 'Brunch', date: dateIn(30), guestMode: 'list', guestEstimate: 3, guestCountSource: 'host',
  plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(10), invitesSentAt: new Date().toISOString(), vendors: [], budget: [], timeline: [],
  guests: [G(1), G(2, { allergens: ['Peanut'] }), G(3, { meal: 'Vegan' })] };
const VPS = [{ name: '1440x900', w: 1440, h: 900, touch: false }, { name: '390x844', w: 390, h: 844, touch: true, mobile: true }];

const boot = async (browser, vp, theme) => {
  const { ctx, page } = await newPage(browser, vp);
  await page.clock.setFixedTime(new Date('2026-12-14T10:00:00'));
  await page.addInitScript(([e, th]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th);
  }, [PLAN, theme]);
  await page.goto('?elegant=1&neu=1&theme=' + theme + '&noanalytics=1'); await settled(page);
  return { ctx, page };
};
const panel = (page, filter) => page.locator('[data-guest-panel="' + filter + '"] [role="dialog"]');
const exercise = async (page, key, filter, title, seesName) => {
  await expect(key, 'the Guests key is on screen').toBeVisible({ timeout: 6000 });
  const b = await key.boundingBox(); expect(b.height, 'the key is at least 44px tall').toBeGreaterThanOrEqual(44);
  await key.click();
  const dlg = panel(page, filter);
  await expect(dlg).toBeVisible({ timeout: 4000 });
  await expect(dlg).toHaveAttribute('aria-label', title);
  await expect(dlg.locator('[data-guest-panel-row]').filter({ hasText: seesName }).first(), 'the guest is listed').toBeVisible();
  // one tap opens the guest's own sheet (the same pieces the Guests part uses), Back returns to the list
  await dlg.locator('[data-guest-panel-row]').first().click();
  await dlg.locator('[data-neu-row="meal"]').click();
  await expect(dlg.locator('select[aria-label^="Meal for"]').first()).toBeVisible();
  await dlg.getByRole('button', { name: 'Back' }).click();
  // add one in place
  await dlg.getByLabel('Add a guest').first().fill('Zed Newcomer');
  await dlg.locator('[data-guest-panel-addgo]').click();
  return dlg;
};

for (const theme of ['dark', 'light']) for (const vp of VPS) {
  test(`Seats: the Guests key lists who needs a seat and adds one in place, at ${vp.name}, ${theme}`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ctx, page } = await boot(browser, vp, theme);
    try {
      await openSectionByName(page, /Who sits where|Seats/, { settle: 800 });
      const key = page.locator('[data-seat-guests] [data-guests-key="unseated"]').first();
      const before = await page.locator('[data-parts-kit="seating"], .sheet').last().innerText();
      expect(before).toMatch(/0 of 3/);
      const dlg = await exercise(page, key, 'unseated', 'Guests who need a seat', 'Guest Number1');
      await expect(dlg.locator('[data-guest-panel-row]').filter({ hasText: 'Zed Newcomer' }), 'the added guest is listed, as coming').toBeVisible();
      await dlg.getByRole('button', { name: 'Done' }).click();
      await expect(dlg).toHaveCount(0);
      await expect(key, 'focus is back on the key that opened it').toBeFocused();
      await expect(page.locator('[data-parts-kit="seating"], .sheet').last(), 'the surface shows the new number').toContainText(/0 of 4/);
    } finally { await ctx.close(); }
  });
}

for (const vp of VPS) {
  test(`Food: the Guests key lists the guests and what they eat and adds one in place, at ${vp.name}`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ctx, page } = await boot(browser, vp, 'dark');
    try {
      await openSectionByName(page, /Food, drinks & supplies/, { settle: 800 });
      const pick = page.locator('[data-parts-kit="food"] [data-question] [data-our-pick]').first();
      if (await pick.count()) { await pick.click(); await settled(page); }
      const key = page.locator('[data-guests-key="dietary"]').first();
      const dlg = await exercise(page, key, 'dietary', 'Guests and what they eat', 'Guest Number2');
      await dlg.getByRole('button', { name: 'Done' }).click();
      await expect(dlg).toHaveCount(0);
      await expect(key, 'focus is back on the key that opened it').toBeFocused();
    } finally { await ctx.close(); }
  });
}
