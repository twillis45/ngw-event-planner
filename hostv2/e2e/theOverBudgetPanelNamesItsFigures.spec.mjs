// ─── THE OVER-BUDGET PANEL NAMES ITS FIGURES (owner-approved renders, 12/4/2026)
//
// Live: the hero said "Bring the plan inside your budget." and its only button
// was "Change the number"; Where you stand read "$0 spoken for · $77 spent
// (est.) · $24 over, expected" and never printed the expected total the
// overrun is measured against, so $77 of $200 read as under budget.
//
// Now: one sentence under the headline names the expected cost and the
// budget; one panel shows the overrun, both figures, one bar and the expected
// cost by part, each part a door to its own place; and the two actions are
// "Trim the shopping list" (lit) and "Change the budget" (quiet).
//
// Runs on every project (no pinned viewport), under both shells: the panel
// sits under the hero or in Where you stand, never in both, on any layout.
// Made-up plan only; nothing is sent.
import { test, expect, settled } from './fixtures.mjs';
import { OVER_PLAN, bootOver, visiblePanel } from './overBudgetPlan.mjs';

for (const shell of ['new', 'old']) {
  test.describe(`shell=${shell}`, () => {
    test('the hero says what the plan is expected to cost and what the budget is', async ({ page }) => {
      await bootOver(page, shell);
      const s = page.locator('[data-bop-sentence]').first();
      await expect(s).toBeVisible();
      await expect(s).toHaveText(/^The plan is expected to cost \$[\d,]+( \(planned\)| \(\$[\d,]+ planned\))?\. Your budget is \$200\.$/);
    });

    test('one panel: the overrun, both figures, the bar and the parts', async ({ page }) => {
      await bootOver(page, shell);
      const shown = await visiblePanel(page);
      expect(shown.length, 'exactly one over-budget panel on screen').toBe(1);
      const p = shown[0];
      await expect(p.locator('[data-bop-head]')).toHaveText(/^\$[\d,]+ over, expected$/);
      await expect(p.locator('[data-bop-figures]')).toHaveText(/^Expected \$[\d,]+ \/ Budget \$200$/);
      await expect(p.locator('[data-bop-legend]')).toContainText(/\$[\d,]+ bought so far/);
      await expect(p.locator('[data-bop-legend]')).toContainText('your budget');
      // The bar has the budget tick inside it (expected is past the budget).
      const tick = await p.locator('[data-bop-tick]').evaluate((el) => parseFloat(el.style.left));
      expect(tick).toBeGreaterThan(0);
      expect(tick).toBeLessThan(100);
      // The head and the expected figure agree: over = expected - budget.
      const head = Number((await p.locator('[data-bop-head]').innerText()).replace(/[^\d]/g, ''));
      const exp = Number((await p.locator('[data-bop-figures]').innerText()).match(/Expected \$([\d,]+)/)[1].replace(/,/g, ''));
      expect(exp - 200).toBe(head);
      // Parts: host words, each a 44px door; the list's parts say so.
      const rows = p.locator('[data-bop-part]');
      expect(await rows.count()).toBeGreaterThan(0);
      const labels = await rows.evaluateAll((els) => els.map((e) => e.getAttribute('data-bop-part')));
      expect(labels).toContain('Food');
      expect(labels).not.toContain('Catering');
      expect(labels).not.toContain('Bar / Beverage');
      for (let i = 0; i < await rows.count(); i++) {
        const box = await rows.nth(i).boundingBox();
        expect(box.height, `part row ${labels[i]} is a 44px target`).toBeGreaterThanOrEqual(44);
      }
      await expect(p.locator('[data-bop-part="Food"]')).toContainText('on the shopping list');
    });

    test('Trim the shopping list is the lit action and opens the list', async ({ page }) => {
      await bootOver(page, shell);
      const trim = page.locator('[data-bop-trim]:visible').first();
      await expect(trim).toBeVisible();
      await expect(trim).toHaveText('Trim the shopping list');
      await expect(trim).toHaveClass(/\bcta\b/);
      await expect(page.getByRole('button', { name: 'Change the number' })).toHaveCount(0);
      await trim.click();
      const sheet = page.locator('.sheet[role="dialog"]').last();
      await expect(sheet).toBeVisible();
      await expect(sheet.locator('[data-food-section="list"]')).toBeVisible();
      await expect(sheet).toHaveAttribute('data-trim', '1');
    });

    test('Change the budget is the quiet action and opens the change drawer', async ({ page }) => {
      await bootOver(page, shell);
      const change = page.locator('[data-bop-change]:visible').first();
      await expect(change).toHaveText('Change the budget');
      await expect(change).not.toHaveClass(/\bcta\b/);
      await change.click();
      await expect(page.getByText('Change your budget').first()).toBeVisible();
    });

    test('a list part opens the shopping list; another part opens its own place', async ({ page }) => {
      await bootOver(page, shell);
      const [p] = await visiblePanel(page);
      await p.locator('[data-bop-part="Food"]').click();
      const sheet = page.locator('.sheet[role="dialog"]').last();
      await expect(sheet.locator('[data-food-section="list"]')).toBeVisible();
      // Back out to the board: the list's Back is the Food page (part pages,
      // the default since #417), whose Back is the board.
      const layers = page.locator('.sheet[role="dialog"]:visible, [data-parts-kit]:visible');
      for (let i = 0; i < 4 && await layers.count(); i++) {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(400);
      }
      await expect(layers).toHaveCount(0);
      const [p2] = await visiblePanel(page);
      expect(p2, 'back on the board, the panel is there again').toBeTruthy();
      const rentals = p2.locator('[data-bop-part="Rentals"]');
      if (await rentals.count()) {
        await rentals.click();
        // Its own place: the Space part page (part pages are the default
        // since #417), or the Space sheet under ?parts=old.
        await expect(page.locator('[data-parts-kit="space"]:visible, .sheet[role="dialog"]:has(#sheet-title:text-is("Space, seats & helpers"))').first()).toBeVisible();
      }
    });
  });
}

test('no panel when the plan sits inside its budget', async ({ page }) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, { ...OVER_PLAN, totalBudget: 900 });
  await page.goto('?elegant=1&shell=new');
  await settled(page);
  await page.waitForTimeout(500);
  await expect(page.locator('[data-bop]')).toHaveCount(0);
  await expect(page.locator('[data-bop-sentence]')).toHaveCount(0);
});
