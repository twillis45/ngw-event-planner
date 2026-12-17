// ─── "SOMETHING ELSE DOESN'T SHOW AN EXTENDED EVENT LIST, IT GOES BACK TO THE CREATION SCREEN" (owner 12/17/2026) ───
// Under "What's the occasion?" the six chips end in "Something else". It closed the questions and put a cursor in the field: to a host,
// nothing happened. It now shows the rest of the catalog (the same list the type browser reads) in place of the six chips. A pick goes on with
// the same three questions, Back returns to the short list, and "Describe it in my own words" is the old behavior, with the cursor in the
// field INSIDE the tap (a phone keyboard opens only for a focus() made in the tap itself, not from a timer after it).
import { test, expect } from './fixtures.mjs';

const LOOKS = [['classic', './?elegant=1'], ['neu', './?neu=1']];
const SIZES = [['desktop', { width: 1440, height: 900 }], ['phone', { width: 390, height: 844 }]];

for (const [look, url] of LOOKS) for (const [vp, size] of SIZES) {
  test(`SOMETHING ELSE SHOWS MORE KINDS OF EVENTS (${look}, ${vp})`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.addInitScript(() => { try { localStorage.clear(); } catch { /* private */ } });
    await page.goto(url);
    await page.getByRole('button', { name: 'Start my event' }).first().click();
    await expect(page.getByText(/what are we planning/i)).toBeVisible({ timeout: 20000 });
    await page.getByRole('button', { name: /quick questions/i }).click();
    const more = page.getByRole('button', { name: 'Something else', exact: true });
    await expect(more).toBeVisible();
    await more.click();

    // More than the six, in place of them.
    const list = page.locator('[data-more-kinds]');
    await expect(list).toBeVisible();
    expect(await list.locator('.chip').count(), 'the extended list is more than the six chips').toBeGreaterThan(6);
    await expect(page.getByRole('button', { name: 'Wedding', exact: true })).toBeVisible();
    await expect(more).toHaveCount(0);

    // Back returns to the short list.
    await page.locator('[data-short-list]').click();
    await expect(list).toHaveCount(0);
    await expect(more).toBeVisible();

    // A pick goes on with the same intake, and builds the sentence the parser reads.
    await more.click();
    await page.getByRole('button', { name: 'Wedding', exact: true }).click();
    await expect(page.locator('[data-picked-kind]')).toHaveText('Wedding');
    await expect(page.getByText(/about how many people/i)).toBeVisible();
    await page.getByRole('button', { name: '50', exact: true }).click();
    await page.getByRole('button', { name: 'Build my plan' }).click();
    await expect(page.locator('#smart-text-input')).toHaveValue(/wedding.*50/i);

    // The own-words row: the old behavior, cursor in the field inside the tap.
    await page.locator('#smart-text-input').fill('');
    await page.getByRole('button', { name: /quick questions/i }).click();
    await page.getByRole('button', { name: 'Something else', exact: true }).click();
    const inTheTap = await page.evaluate(() => {
      document.querySelector('[data-own-words]').click();
      const a = document.activeElement;
      return { id: a && a.id, landed: !!(a && a.hasAttribute('data-landed')) };
    });
    expect(inTheTap.id, 'the cursor is in the field inside the tap').toBe('smart-text-input');
    expect(inTheTap.landed).toBe(true);
  });
}
