// ─── YOUR MONEY, THE ⋯ SHEET (?neu=1; canvas MN10) ──────────────────────────────────────────────────────────
// The sheet names the budget and the expected costs as doors of their own, in the board's order, each with its
// own line; every key is a real target; the old look is unchanged. Made-up plan. Not red-proofed yet.
import { test, expect, settled, quietDateIn, openSectionByName } from './fixtures.mjs';

const PLAN = { id: 'e2e-mn10', name: 'Test Friendsgiving', type: 'Friendsgiving', date: quietDateIn(24), startTime: '4:00 PM', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 800,
  budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example' };
const boot = async (page, w, h, q) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1&parts=new&shell=new' + q); await settled(page);
  await openSectionByName(page, 'Your money'); await page.waitForTimeout(700);
  await page.locator('[data-parts-kit="money"]').getByRole('button', { name: 'More', exact: true }).first().click(); await page.waitForTimeout(500);
  return page.locator('[data-more="money"]');
};
const labels = (sheet) => sheet.locator('button').evaluateAll((bs) => bs.map((b) => b.innerText.replace(/\s+/g, ' ').trim()));

for (const [w, h] of [[390, 844], [820, 1180]]) {
  test('MN10 at ' + w + ': the money ⋯ names the budget and the expected costs, each with its line, in order', async ({ page }) => {
    const sheet = await boot(page, w, h, '&neu=1');
    const l = await labels(sheet);
    const at = (re) => l.findIndex((t) => re.test(t));
    expect(at(/^Your budget change it/)).toBe(0);
    expect(l[0]).toMatch(/^Your budget change it/);
    expect(at(/^Log a payment a receipt, a deposit/)).toBeGreaterThan(0);
    expect(at(/^Split the costs who paid, who owes/)).toBeGreaterThan(at(/^Log a payment/));
    expect(at(/^Expected costs line by line, with sources/)).toBeGreaterThan(at(/^Split the costs/));
    expect(at(/^Everything on one page/)).toBeGreaterThan(at(/^Expected costs/));
    const small = await sheet.locator('button').evaluateAll((bs) => bs.map((b) => { const r = b.getBoundingClientRect(); return { who: b.textContent.trim().slice(0, 24), h: Math.round(r.height), w: Math.round(r.width) }; }).filter((x) => x.h < 44 || x.w < 44));
    expect(small).toEqual([]);
    await sheet.getByRole('button', { name: /^Your budget/ }).click();
    await expect(page.locator('.sheet').last()).toBeVisible();
  });
}

test('MN10: the old look keeps its four rows', async ({ page }) => {
  const sheet = await boot(page, 390, 844, '');
  const l = await labels(sheet);
  expect(l.some((t) => /^Your budget/.test(t))).toBe(false);
  expect(l.some((t) => /^Expected costs/.test(t))).toBe(false);
  expect(l.some((t) => /^Log a payment/.test(t))).toBe(true);
});
