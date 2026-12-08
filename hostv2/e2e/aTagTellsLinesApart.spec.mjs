// ─── A TAG TELLS LINES APART, OR IT GOES (owner, 12/2/2026: "Approve dropping
// the tag") ──────────────────────────────────────────────────────────────────
// "essential" is shown only where it tells a group's lines apart. A tag on
// every line says nothing, and neither does one on a group's only line
// (Dessert's lone cake). 390 and 1194, ?parts=new&shell=new. Made-up plan.
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';
import { PART_NAME, nameRe } from './partNames.mjs';

const PLAN = { id: 'tag-apart', name: 'Rosa’s 40th', type: 'Birthday Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 600,
  foodChoices: { food_style: 'Cook/grill yourself' } };

for (const [w, h] of [[1194, 834], [390, 844]]) {
  test(`${w}: "essential" only where it tells a group's lines apart`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript((e) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, PLAN);
    await page.goto('?elegant=1&parts=new&shell=new');
    await settled(page);
    await openSectionByName(page, nameRe(PART_NAME.food), { settle: 700 });
    await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
    const sheet = page.locator('.sheet[role="dialog"]').last();
    const group = (g) => sheet.locator('.fgroup').filter({ has: page.locator('.fg-label', { hasText: new RegExp('^' + g) }) }).first();
    for (const g of ['Food', 'Drinks', 'Dessert', 'Supplies']) {
      const b = sheet.getByRole('button', { name: new RegExp('^' + g + ' \\d+ of \\d+ bought') });
      if (!(await b.evaluate((e) => e.closest('.fgroup').classList.contains('open')))) await b.click();
      await expect(group(g).locator('.frow.food-row').first()).toBeVisible();
    }
    const row = (nm) => sheet.locator('.frow.food-row').filter({ has: page.locator('.f-name', { hasText: nm }) }).first();
    // A group's only line: nothing to tell it apart from.
    await expect(group('Dessert').locator('.frow.food-row')).toHaveCount(1);
    await expect(group('Dessert').locator('[data-word="ess"]')).toHaveCount(0);
    // Every line essential: the tag says nothing.
    await expect(group('Supplies').locator('[data-word="ess"]')).toHaveCount(0);
    // Mixed groups keep it where it tells lines apart.
    for (const nm of ['Soft drinks', 'Juice', 'Bottled water', 'Ice']) await expect(row(nm).locator('[data-word="ess"]')).toHaveCount(1);
    await expect(row('Beer / wine').locator('[data-word="ess"]')).toHaveCount(0);
    await expect(group('Food').locator('[data-word="ess"]')).toHaveCount(2);
    // ROUND 7 (approved 12/4/2026): a word on the amount line, not a pill, and
    // OWNER 12/4: Essential is not a warning, so it is never amber. It reads in
    // the amount line's own secondary color.
    const ess = row('Soft drinks').locator('[data-word="ess"]');
    await expect(ess).toHaveText('Essential');
    await expect(row('Soft drinks').locator('.tag')).toHaveCount(0);
    const [own, line] = await ess.evaluate((e) => [getComputedStyle(e).color, getComputedStyle(e.closest('[data-amount-line]')).color]);
    expect(own).toBe(line);
    const warn = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--warn').trim());
    expect(warn.length).toBeGreaterThan(0);
    expect(own).not.toBe(await page.evaluate((w) => { const d = document.createElement('i'); d.style.color = w; document.body.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; }, warn));
  });
}
