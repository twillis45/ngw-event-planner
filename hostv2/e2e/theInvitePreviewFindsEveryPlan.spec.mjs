// ─── THE INVITE PREVIEW FINDS EVERY PLAN THIS BROWSER HAS (owner screenshot,
// 12/2/2026) ─────────────────────────────────────────────────────────────────
// Your invite's "The page they open" frames ./?invite-preview=PLAN_ID. On
// Wanda's plan (a sample, not one the host created) the frame read "That plan
// isn’t saved in this browser, so there’s nothing to preview" over an empty
// box: the preview looked only in the store of created plans. It now resolves
// the plan as the host shell does (src/invitePreviewPlan.js).
import { test, expect, dateIn } from './fixtures.mjs';

const boot = async (page, seed) => {
  await page.addInitScript((s) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, seed);
};
const NOT_SAVED = /isn’t saved in this browser/;

test('a sample plan’s invite preview shows the guest’s page, with the host’s edits', async ({ page }) => {
  await boot(page, { 'ngw-hostv2-patch-ev-x-wanda': JSON.stringify({ name: 'Wanda’s Fiftieth, Preview Check' }) });
  await page.goto('?invite-preview=ev-x-wanda');
  await expect(page.locator('.inv2-name')).toHaveText('Wanda’s Fiftieth, Preview Check', { timeout: 15_000 });
  await expect(page.getByText(NOT_SAVED)).toHaveCount(0);
});

test('a plan the host created still previews from their own store', async ({ page }) => {
  const ev = { id: 'cust-preview-own', rsvpCode: 'preview-own-0001', name: 'Dana’s Supper Club', type: 'Dinner Party', date: dateIn(10), startTime: '19:00', startTimeSource: 'host', guests: [], vendors: [], budget: [], timeline: [] };
  await boot(page, { 'ngw-hostv2-custom-events': JSON.stringify([ev]) });
  await page.goto('?invite-preview=cust-preview-own');
  await expect(page.locator('.inv2-name')).toHaveText('Dana’s Supper Club', { timeout: 15_000 });
});

test('a plan this browser does not have still says so', async ({ page }) => {
  await boot(page, {});
  await page.goto('?invite-preview=ev-nowhere');
  await expect(page.getByText(NOT_SAVED)).toBeVisible({ timeout: 15_000 });
});
