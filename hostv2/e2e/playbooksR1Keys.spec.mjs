// Round 1 follow-up (coordinator, 12/16/2026). Two defects a host would see:
//  1. the chosen stay on "Your days" must read as chosen by the app's one selection recipe (pressed in), not by color alone;
//  2. with a caterer picked and the style question open, the Food page's one lit key names the work (menu calls) and one
//     tap lands on the style question, instead of saying "Open the food plan".
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';

const boot = async (page, ev, theme = 'dark', q = '?elegant=1') => {
  await page.addInitScript(([e, th]) => {
    localStorage.clear(); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-theme', th);
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([{ id: 'pb1', startTime: '18:00', startTimeSource: 'host', venue: 'TBD', guestMode: 'count', vendors: [], guests: [], budget: [], timeline: [], foodChoices: {}, ...e }]));
    localStorage.setItem('ngw-hostv2-last-event', 'pb1');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [ev, theme]);
  await page.goto(q);
  await settled(page);
};
const GROUP = { type: 'Group Trip', name: 'Nashville house', isDestination: true, date: dateIn(60), endDate: dateIn(63), guestCount: 8, venueCity: 'Nashville', state: 'TN', foodChoices: { dest_lodging: 'A host-arranged Airbnb' } };
const LUNCH = { type: 'Team Retreat', name: 'Team lunch', date: dateIn(40), guestCount: 25, venueCity: 'Baltimore', state: 'MD', foodChoices: { sourcing: 'caterer' } };
const VIEWS = [[390, 844], [1440, 900]];

for (const [mode, q] of [['plain', '?elegant=1'], ['depth', '?elegant=1&neu=1']]) for (const theme of ['dark', 'light']) for (const [w, h] of VIEWS) {
  test(`the chosen stay reads as chosen, the others do not: ${mode} ${theme} ${w}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await boot(page, GROUP, theme, q);
    await openSectionByName(page, 'Your days');
    await settled(page);
    const card = page.locator('[data-stay-ask]');
    await card.scrollIntoViewIfNeeded();
    const chosen = card.locator('[aria-checked="true"], [aria-pressed="true"]');
    await expect(chosen).toHaveCount(1);
    const look = (el) => el.evaluate((n) => { const c = getComputedStyle(n); return { sig: c.boxShadow + '|' + c.backgroundColor }; });
    const picked = await look(chosen);
    const others = card.locator('button:not([aria-checked="true"]):not([aria-pressed="true"])');
    expect(await others.count()).toBeGreaterThanOrEqual(5);
    const n = Math.min(await others.count(), 8);
    for (let i = 0; i < n; i += 1) {
      const o = await look(others.nth(i));
      expect(o.sig, `option ${i} looks the same as the chosen one`).not.toBe(picked.sig);
      if (mode === 'depth') expect(picked.sig.split('|')[0], 'depth look: the chosen one is pressed in').not.toBe('none');
    }
    // every row is a real tap target
    for (let i = 0; i < n; i += 1) expect((await others.nth(i).boundingBox()).height).toBeGreaterThanOrEqual(44);
  });
}

for (const [w, h] of VIEWS) {
  test(`caterer picked, the style open: the lit key names the work and one tap lands on the question: ${w}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await boot(page, LUNCH);
    await openSectionByName(page, 'Food, drinks & supplies');
    await settled(page);
    const key = page.locator('[data-parts-kit="food"] [data-part-action], [data-parts-kit="food"] [data-vp-key]').first();
    await expect(key).toBeVisible();
    await expect(key).toHaveText(/^Make the (menu call|\d+ menu calls)/);
    await expect(key).not.toHaveText(/Open the food plan/);
    await key.click();
    await settled(page);
    await expect(page.getByText('How is the food served?').first()).toBeVisible();
    // landed ON the ask: the first style option is inside the screen, and the options are a tap target (44px on a phone)
    const first = page.getByRole('button', { name: 'Drop-off or delivery' }).first();
    await expect(first).toBeInViewport();
    const box = await first.boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(w < 600 ? 44 : 30);
  });
}
