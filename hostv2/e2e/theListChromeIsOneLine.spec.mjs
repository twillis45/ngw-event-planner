// ─── THE LIST'S CHROME, ONE LINE EACH (shopping package slice 3, round 7,
// approved renders 12/4/2026) ─────────────────────────────────────────────
// "The list" carries one quiet Share, which opens our own sheet (Copy, Mail,
// Messages, Print, and the Instacart search: no cart is wired, so it never says
// "Order"). One price line opens Prices (Typical prices / A store near you).
// Its button says what it does (owner, 12/5/2026, "Do it", after asking where
// the store check went): "Check a store near you" while prices are typical,
// "Change" once a store is picked (whatItActuallyPriced). The "Shopping at" chip rail is ONE line, "All
// stores ⌄", 44px tall, that never clips at 390; its menu checks the current
// store and counts items. The broadcast tip leads the food page, without the
// "Open the food plan" that linked to itself. Demo data; nothing is sent.
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';
import { PART_NAME, nameRe } from './partNames.mjs';

const PLAN = { id: 'shop-chrome', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707',
  // The host picked butcher (12/5/2026): grocery is the default now, and this spec's
  // "Butcher" store run exists only for a host who chose it.
  sourcing: 'butcher' };

const boot = async (page, [w, h], theme) => {
  await page.setViewportSize({ width: w, height: h });
  if (theme) await page.addInitScript((th) => { localStorage.setItem('ngw-theme', th); }, theme);
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1&parts=new&shell=new');
  await settled(page);
  await openSectionByName(page, nameRe(PART_NAME.food), { settle: 700 });
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  return page.locator('.sheet[role="dialog"]').last();
};

for (const vp of [[390, 844], [1194, 834]]) {
  test.describe(`${vp[0]}`, () => {
    test('Share is one header button that opens our own sheet of real actions', async ({ page }) => {
      const sheet = await boot(page, vp);
      const head = sheet.locator('[data-food-section="list"]');
      await expect(head).toContainText('The list');
      await head.getByRole('button', { name: 'Share' }).click();
      const share = page.locator('[data-shop-share-sheet]');
      await expect(share).toBeVisible();
      await expect(page.locator('#sheet-title')).toHaveText('Share the list');
      const acts = await share.locator('[data-share-act]').evaluateAll((bs) => bs.map((b) => b.getAttribute('data-share-act')));
      expect(acts).toEqual(['Copy', 'Mail', 'Messages', 'Print', 'Search on Instacart']);
      await expect(share).not.toContainText(/Order/);
      // The old full-width blocks are gone from the list.
      await page.keyboard.press('Escape');
      await expect(page.locator('[data-food-section="list"]')).toBeVisible();
      const list = page.locator('.sheet[role="dialog"]').last();
      await expect(list.getByRole('button', { name: 'Copy the shopping list' })).toHaveCount(0);
      await expect(list.getByRole('button', { name: 'Search Instacart' })).toHaveCount(0);
    });

    test('one price line; "Check a store near you" opens Prices with typical or a store near you', async ({ page }) => {
      const sheet = await boot(page, vp);
      const line = sheet.locator('[data-price-line]');
      await expect(line).toHaveText(/^Prices: typical\s*Check a store near you$/);
      const btn = line.getByRole('button', { name: 'Check a store near you' });
      // One row, nothing clipped, inside the screen. Its 44px tap area is
      // measured by everyActionIsReallyFortyFour ([data-price-change]).
      const m = await line.evaluate((l) => {
        const b = l.querySelector('[data-price-change]'); const r = b.getBoundingClientRect(); const lr = l.getBoundingClientRect();
        const k = l.querySelector('.sl-k').getBoundingClientRect();
        return { h: r.height, right: Math.max(r.right, lr.right), vw: document.documentElement.clientWidth,
          oneRow: Math.abs((k.top + k.height / 2) - (r.top + r.height / 2)) < 4, clipped: b.scrollWidth > b.clientWidth + 1 };
      });
      expect(m.right).toBeLessThanOrEqual(m.vw);
      expect(m.oneRow, 'the label and its button share one row').toBe(true);
      expect(m.clipped).toBe(false);
      await btn.click();
      await expect(page.locator('#sheet-title')).toHaveText('Prices');
      const prices = page.locator('[data-shop-prices-sheet]');
      await expect(prices.locator('[data-price-opt="typical"]')).toHaveAttribute('aria-checked', 'true');
      await expect(prices.locator('[data-price-opt="store"]')).toContainText('A store near you');
    });

    test('"All stores ⌄" is one 44px line that never clips, and its menu picks the run', async ({ page }) => {
      const sheet = await boot(page, vp);
      await expect(sheet).not.toContainText('Shopping at');
      await expect(sheet.locator('.chiprail')).toHaveCount(0);
      const btn = sheet.locator('[data-store-pick] .store-line');
      await expect(btn).toHaveText(/^All stores\s*⌄$/);
      const m = await btn.evaluate((b) => {
        const r = b.getBoundingClientRect(); const t = b.querySelector('.sp-t');
        return { h: r.height, right: r.right, vw: document.documentElement.clientWidth, clipped: t.scrollWidth > t.clientWidth };
      });
      expect(m.h).toBeGreaterThanOrEqual(44);
      expect(m.right).toBeLessThanOrEqual(m.vw);
      expect(m.clipped).toBe(false);
      await btn.click();
      const menu = sheet.locator('.store-menu[role="menu"]');
      await expect(menu).toBeVisible();
      const rows = menu.locator('[role="menuitemradio"]');
      await expect(rows.first()).toContainText('All stores');
      await expect(rows.first()).toHaveAttribute('aria-checked', 'true');
      // Every row counts its items.
      for (const t of await rows.allInnerTexts()) expect(t.replace(/\s+/g, ' ')).toMatch(/\d+$/);
      const butcher = rows.filter({ hasText: 'Butcher' });
      await butcher.click();
      await expect(btn).toHaveText(/^I’m at Butcher\s*⌄$/);
      await btn.click();
      await expect(menu.locator('[role="menuitemradio"]', { hasText: 'Butcher' })).toHaveAttribute('aria-checked', 'true');
      await expect(sheet.locator('p.grounding', { hasText: 'walk in expecting' })).toContainText('left at Butcher');
    });

    test('the tip leads the food page, without a link to itself; Dismiss stays', async ({ page }) => {
      const sheet = await boot(page, vp);
      const tip = sheet.locator('.later-row').first();
      await expect(tip).toBeVisible();
      await expect(tip.getByRole('button', { name: 'Dismiss' })).toBeVisible();
      await expect(sheet.getByRole('button', { name: 'Open the food plan' })).toHaveCount(0);
      // It sits above the list, not inside it.
      const [tipY, listY] = await Promise.all([tip.evaluate((e) => e.getBoundingClientRect().top), sheet.locator('[data-food-section="list"]').evaluate((e) => e.getBoundingClientRect().top)]);
      expect(tipY).toBeLessThan(listY);
    });
  });
}

// MEASURED, NOT EYEBALLED: the row's words on its background, both themes. The
// amber word (a diet conflict) and Essential (plain) each clear 4.5:1 as text.
for (const theme of ['light', 'dark']) {
  test(`${theme}: the row's words clear 4.5:1 on the row`, async ({ page }) => {
    const sheet = await boot(page, [390, 844], theme);
    const food = sheet.getByRole('button', { name: /^Food \d+ of \d+ bought/ });
    if (!(await food.evaluate((e) => e.closest('.fgroup').classList.contains('open')))) await food.click();
    await expect(sheet.locator('[data-word="ess"]').first()).toBeVisible();
    const r = await sheet.locator('[data-word="ess"]').first().evaluate((el) => {
      const rgb = (c) => (c.match(/[\d.]+/g) || []).slice(0, 4).map(Number);
      const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
      const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
      let n = el; let bg = null;
      while (n && n !== document.documentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.length === 3 || (c[3] !== undefined && c[3] > 0.99)) { bg = c.slice(0, 3); break; } n = n.parentElement; }
      bg = bg || rgb(getComputedStyle(document.body).backgroundColor).slice(0, 3);
      const probe = document.createElement('span'); probe.className = 'f-warn'; el.parentElement.appendChild(probe);
      const warn = rgb(getComputedStyle(probe).color).slice(0, 3); probe.remove();
      return { ess: ratio(rgb(getComputedStyle(el).color).slice(0, 3), bg), warn: ratio(warn, bg) };
    });
    console.log(theme, 'contrast', JSON.stringify(r));
    expect(r.ess).toBeGreaterThanOrEqual(4.5);
    expect(r.warn).toBeGreaterThanOrEqual(4.5);
  });
}
