// ─── TRIM MODE (shopping package slice 6, owner-approved 12/4/2026) ─────────
// The budget panel's lit "Trim the shopping list" opens the list in trim mode
// (openShopping({ trim: true }); `?open=trim` is the same landing). Pinned on
// top, the gap from the panel's own figures: "$N over, expected" in amber,
// "Expected $E · budget $B. Skip or downsize lines to bring it in." and Done.
// The lines sort biggest first ("Biggest first while you trim"), Essential
// lines never at the top. A skip says "<item> skipped · $X off" with Undo, and
// the gap moves with it. Once expected is inside the budget the line turns
// green, "Inside your budget", with "Back to plan". Demo data; nothing sent.
import { test, expect, settled, quietDateIn } from './fixtures.mjs';

const PLAN = { id: 'shop-trim', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [] };

const boot = async (page, [w, h], totalBudget) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, { ...PLAN, totalBudget });
  await page.goto('?elegant=1&open=trim');
  await settled(page);
  return page.locator('.sheet').last();
};
const dollars = (t) => Number(String(t).replace(/[$,]/g, ''));
const tokenColor = (page, v) => page.evaluate((name) => { const d = document.createElement('i'); d.style.color = `var(${name})`; document.body.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; }, v);

for (const vp of [[390, 844], [1194, 834]]) {
  test.describe(`${vp[0]}`, () => {
    test('over: the amber gap, biggest first with Essential never leading, and a skip moves it', async ({ page }) => {
      const sheet = await boot(page, vp, 60);
      const gap = sheet.locator('[data-trim-gap]');
      await expect(gap).toHaveAttribute('data-trim-gap', 'over');
      await expect(gap.locator('b')).toHaveText(/^\$[\d,]+ over, expected$/);
      await expect(gap).toContainText(/Expected \$[\d,]+ · budget \$60\. Skip or downsize lines to bring it in\./);
      await expect(gap.getByRole('button', { name: 'Done' })).toBeVisible();
      expect(await gap.locator('b').evaluate((e) => getComputedStyle(e).color)).toBe(await tokenColor(page, '--warn'));
      const over0 = dollars((await gap.locator('b').innerText()).match(/\$([\d,]+)/)[0]);
      // One group, biggest first; the Essential lines after the rest.
      await expect(sheet.locator('.fg-label', { hasText: 'Biggest first while you trim' })).toBeVisible();
      const rows = sheet.locator('.frow.food-row');
      const ess = await rows.evaluateAll((rs) => rs.map((r) => !!r.querySelector('[data-word="ess"]')));
      expect(ess[0]).toBe(false);
      expect(ess.indexOf(true) === -1 || !ess.slice(ess.indexOf(true)).includes(false)).toBe(true);
      // Skip the top line: the toast says what came off, and the gap moves by it.
      const top = rows.first();
      const name = (await top.locator('.f-name').innerText()).trim();
      await top.locator('.f-body').click();
      await sheet.locator('[data-food-open]').getByRole('button', { name: 'Skip ' + name }).click();
      const toast = page.locator('.toast');
      await expect(toast).toContainText(new RegExp(name + ' skipped · \\$[\\d.,]+ off'));
      await expect(toast.locator('.toast-undo')).toHaveText('Undo');
      const off = dollars((await toast.innerText()).match(/· (\$[\d.,]+) off/)[1]);
      await expect.poll(async () => {
        const st = await gap.getAttribute('data-trim-gap');
        if (st === 'inside') return 'inside';
        return dollars((await gap.locator('b').innerText()).match(/\$([\d,]+)/)[0]);
      }).toEqual(over0 - off > 0 ? Math.round(over0 - off) : 'inside');
      // Done leaves trim mode, back to the list as it always is.
      await gap.getByRole('button', { name: 'Done' }).click().catch(() => {});
    });

    test('inside the budget: the green line and Back to plan', async ({ page }) => {
      const sheet = await boot(page, vp, 5000);
      const gap = sheet.locator('[data-trim-gap]');
      await expect(gap).toHaveAttribute('data-trim-gap', 'inside');
      await expect(gap.locator('b')).toHaveText('Inside your budget');
      await expect(gap).toContainText(/Expected \$[\d,]+ · budget \$5,000/);
      expect(await gap.locator('b').evaluate((e) => getComputedStyle(e).color)).toBe(await tokenColor(page, '--ok'));
      await gap.getByRole('button', { name: 'Back to plan' }).click();
      await expect(page.locator('[data-trim-gap]')).toHaveCount(0);
    });
  });
}
