// ─── WHAT'S NEW: OLDER ENTRIES FOLD, IN A REAL BROWSER (owner, 12/30/2026 and 1/2/2027) ─
// The newest entry is open; older ones are date-and-headline rows that a tap, Enter or Space
// opens and closes, at least 44px tall, under month headings, with no sideways scroll.
// Both looks, phone to very wide. The markup is pinned in test/whatsNewOlderEntriesFold.test.mjs.
// SHOTS=<dir> also writes a picture of each size and look there.
import { test, expect, openMenuDoor } from './fixtures.mjs';

const SIZES = [[360, 800], [390, 844], [820, 1180], [1194, 834], [1440, 900], [2560, 1440]];

const open = async (page, neu) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-last-event', 'test-day-before-vendors');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  });
  await page.goto('?elegant=1' + (neu ? '&parts=new&shell=new&neu=1' : '&neu=0'));
  await page.waitForFunction(() => {
    const s = document.querySelector('.splash');
    if (s && parseFloat(getComputedStyle(s).opacity) > 0.01) return false;
    const a = document.querySelector('.app');
    return !!a && (a.innerText || '').trim().length > 120;
  }, null, { timeout: 20000 });
  const header = page.locator('[aria-label="You and settings"]').first();
  if (await header.count() && await header.isVisible()) await header.click();
  else if (await header.count()) await header.dispatchEvent('click');
  else await openMenuDoor(page, 'You & settings');
  await expect(page.locator('#sheet-title')).toHaveText('You & settings', { timeout: 8000 });
  expect(await page.evaluate(() => !!document.querySelector('[data-neu]'))).toBe(neu);
  await page.locator('[data-whats-new]').click();
  await expect(page.locator('[data-whats-new-list]')).toBeVisible();
};

for (const [w, h] of SIZES) {
  for (const neu of [false, true]) {
    const look = neu ? 'depth' : 'flat';
    test(`older entries fold and open, ${look} ${w}x${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await open(page, neu);
      const list = page.locator('[data-whats-new-list]');
      const newest = list.locator('.whats-new-entry').first();
      expect(await newest.locator('li').count()).toBeGreaterThan(0);
      await expect(newest.locator('button')).toHaveCount(0);
      await expect(list.locator('.whats-new-month').first()).toHaveText(/^[A-Z][a-z]+ \d{4}$/);
      const rows = list.locator('.whats-new-fold');
      const row = rows.first();
      const entry = list.locator('.whats-new-entry').nth(1);
      await expect(row).toHaveAttribute('aria-expanded', 'false');
      await expect(entry.locator('li')).toHaveCount(0);
      const short = await rows.evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().height < 44 || e.getBoundingClientRect().width < 44).length);
      expect(short, 'rows under 44px').toBe(0);

      const shots = process.env.SHOTS;
      const picture = async (name) => {
        if (!shots) return;
        await page.locator('#sheet-title').scrollIntoViewIfNeeded();
        await newest.evaluate((e) => e.scrollIntoView({ block: 'start' }));
        await page.screenshot({ path: `${shots}/${name}-${look}-${w}x${h}.png` });
      };
      await picture('closed');

      await row.click();
      await expect(row).toHaveAttribute('aria-expanded', 'true');
      await expect(entry.locator('li').first()).toBeVisible();
      await picture('open');
      await row.click();
      await expect(entry.locator('li')).toHaveCount(0);

      // The keyboard: Enter and Space work it, and Tab reaches the next row with a ring drawn.
      await row.focus();
      await page.keyboard.press('Enter');
      await expect(row).toHaveAttribute('aria-expanded', 'true');
      await page.keyboard.press(' ');
      await expect(row).toHaveAttribute('aria-expanded', 'false');
      await page.keyboard.press('Tab');
      const next = rows.nth(1);
      await expect(next).toBeFocused();
      expect(await next.evaluate((e) => getComputedStyle(e).outlineStyle)).not.toBe('none');
      await picture('focus');

      const over = await list.evaluate((l) => [...l.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > l.getBoundingClientRect().right + 0.5).length);
      expect(over, 'anything wider than the list').toBe(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    });
  }
}
