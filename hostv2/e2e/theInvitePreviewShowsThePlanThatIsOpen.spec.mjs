// ─── THE INVITE PREVIEW SHOWS THE PLAN THAT IS OPEN (owner screenshot, 12/2/2026) ─
// The owner's Your invite preview read "That plan isn’t saved in this browser,
// so there’s nothing to preview" over an empty box, on a plan open in front of
// her. The frame (./?invite-preview=ID, hostv2/src/main.jsx) looked the plan up
// again in ngw-hostv2-custom-events, the list of plans created in THIS browser,
// so any plan that came from elsewhere (loaded from her account, synced, or a
// sample) had nothing to show. The frame now takes the plan the app already has
// open, handed over by the page that frames it (src/guestsKit/InvitePreview.jsx);
// the saved list stays the fallback for a frame opened on its own.
//
// The open plan here is not in the saved list: Wanda's plan, which the app
// carries in its own pool. Made-up plan and names.
import { test, expect, partTitle, openInviteDesign } from './fixtures.mjs';

const NOT_SAVED = /isn’t saved in this browser/;
const seed = async (page, last) => {
  await page.addInitScript((id) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', '[]');
    localStorage.setItem('ngw-hostv2-last-event', id);
    localStorage.setItem('ngw-hostv2-patch-' + id, JSON.stringify({ name: 'Wanda’s Fiftieth, Preview Check' }));
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, last);
};

test('a plan open in the app, but not in this browser’s saved list, previews as the guest’s page', async ({ page }) => {
  await seed(page, 'ev-x-wanda');
  await page.goto('?open=invite');
  await openInviteDesign(page);   // Your invite → Design this page (F-24)
  // Premise: the open plan is not in the saved list the frame used to read.
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]')
    .some((e) => e && e.id === 'ev-x-wanda'))).toBe(false);
  const framed = page.frameLocator('[data-invite-preview]');
  await expect(framed.locator('.inv2-name')).toHaveText('Wanda’s Fiftieth, Preview Check', { timeout: 15_000 });
  await expect(framed.getByText(NOT_SAVED)).toHaveCount(0);
});

test('NEGATIVE CONTROL: the frame opened on its own, for a plan this browser does not have, still says so', async ({ page }) => {
  await seed(page, 'ev-x-wanda');
  await page.goto('?invite-preview=no-such-plan');
  await expect(page.getByText(NOT_SAVED)).toBeVisible({ timeout: 15_000 });
});
