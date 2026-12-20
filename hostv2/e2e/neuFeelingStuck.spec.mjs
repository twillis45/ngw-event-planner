// ─── HP1 · FEELING STUCK? (?neu=1) ───────────────────────────────────────────
// Not red-proofed yet. Demo data; nothing sent.
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';

const PLAN = { id: 'hp1', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707' };

const boot = async (page) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1&parts=new&shell=new&neu=1');
  await settled(page);
  await openSectionByName(page, /Feeling stuck/);
  return page.locator('[data-neu-stuck]');
};

test('HP1: a breath, one plate with the one move and one lit key, where you stand, the how folded, and the way to ask', async ({ page }) => {
  const s = await boot(page);
  await expect(s).toBeVisible();
  await expect(s).toContainText('Take a breath');
  const plate = s.locator('[data-stuck-move]');
  await expect(plate).toContainText(/^Next move/);
  expect((await plate.locator('h2').innerText()).length).toBeGreaterThan(3);
  expect((await s.locator('[data-stuck-go]').boundingBox()).height).toBeGreaterThanOrEqual(44);
  // Before the day the count reads "N of M basics are set" (planProgress.planPartsLine; c7d088c11, 12/17/2026); "handled" is the after-the-day word.
  await expect(s.locator('[data-stuck-standing]')).toContainText(/\b(?:\d+ of \d+|All \d+) basics are set\b/);
  const how = s.locator('[data-stuck-how]');
  expect(await how.evaluate((e) => e.open)).toBe(false);
  expect((await how.locator('summary').boundingBox()).height).toBeGreaterThanOrEqual(44);
  await how.locator('summary').click();
  await expect(how.locator('p')).toHaveCount(4);
  // no sideways scroll, and the old headline is gone
  expect(await s.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
  await expect(page.getByText('Have a specific question?')).toHaveCount(0);
  const ask = s.locator('[data-stuck-ask]');
  expect((await ask.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await ask.click();
  await expect(page.locator('[data-neu-stuck]')).toHaveCount(0);
});

test('HP1: the lit key takes the one move (the sheet closes onto it)', async ({ page }) => {
  const s = await boot(page);
  await s.locator('[data-stuck-go]').click();
  await expect(page.locator('[data-neu-stuck]')).toHaveCount(0);
});

test('HP1: without ?neu=1 the old sheet is unchanged', async ({ page }) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1&parts=new&shell=new');
  await settled(page);
  await openSectionByName(page, /Feeling stuck/);
  await expect(page.getByText('Have a specific question?')).toBeVisible();
  await expect(page.locator('[data-neu-stuck]')).toHaveCount(0);
});
