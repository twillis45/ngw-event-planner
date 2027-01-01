// W15 (audit batch 9): Calls to make counts its calls in one line, in the default look too, never "x of 3 done" over the
// three headings of the board.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';

for (const [w, h] of [[390, 844], [1440, 900]]) {
  test(`the calls page counts calls in one line at ${w}`, async ({ page }) => {
    await page.addInitScript(() => { if (!sessionStorage.getItem('fresh')) { localStorage.clear(); sessionStorage.setItem('fresh', '1'); } });
    await page.setViewportSize({ width: w, height: h });
    await page.goto('./?elegant=1');
    await page.getByRole('button', { name: 'Start my event' }).first().click();
    await page.getByPlaceholder(/crab feast/i).first().fill('Dinner party at my house on Saturday March 6, 2027 for 12 guests');
    await page.getByRole('button', { name: /^Put my plan together$/ }).click({ timeout: 20000 });
    await page.getByRole('button', { name: /^Open your plan$/ }).click({ timeout: 20000 });
    await settled(page);
    await openSectionByName(page, 'Calls to make');
    const fold = page.locator('[data-path-fold]:visible').first();
    await expect(fold).toContainText(/\d+ of \d+ settled\./);
    await expect(fold).not.toContainText(/\d+ of \d+ done/);
    // The rows above the line show the same figures: the plan's facts (date, venue, headcount) are not calls in either.
    const [, done, total, now, later] = /(\d+) of (\d+) settled\. (\d+) to settle now, (\d+) later\./.exec(await fold.innerText().then((t) => t.replace(/\s+/g, ' ')));
    const row = async (key) => { const v = page.locator(`[data-row="${key}"]:visible .val`); return (await v.count()) ? Number(await v.first().innerText()) : 0; };
    expect(await row('settled'), 'the Settled row').toBe(Number(done));
    expect(await row('soon'), 'the Comes up closer row').toBe(Number(later));
    expect(Number(total)).toBe(Number(done) + Number(now) + Number(later));
  });
}
