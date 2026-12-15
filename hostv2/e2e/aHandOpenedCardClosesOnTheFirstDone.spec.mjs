// ─── DONE ON A CARD THE HOST OPENED CLOSES IT, ONCE (dead-ends round 2, item 1, 12/15/2026) ────────
// From 1180 wide a part page opens its lead item beside the list on its own (`auto`). A card the host opens by hand on top of that went back
// to the page on Done, and the page opened its lead again, so the first Done looked dead and the second closed it. The close rule
// (`leadShut` in closeSheet) now covers every card opened from a part page. Check: open a row by hand, press Done ONCE (Escape in the
// look that draws no Done there), and no sheet is left up. Checklist, Risks and Calls, both looks, four sizes.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import { readFileSync } from 'node:fs';

// The seed's plan was made on 4/20/2027, 51 days before the trip. Since the lodging audit (playbookChecklist, 12/14/2026) a trip step is never
// dated before the day its plan was made, so a plan made that late has no February: its early steps pile into April, and the "February" row this
// spec opens does not exist. The plan is made in October here, with the whole runway, as when the row was first written; the clock stays fixed.
const EV = { ...JSON.parse(readFileSync(new URL('./deadControlsCouples.json', import.meta.url), 'utf8')), createdAt: '2026-10-01T14:00:00.000Z' };
const SIZES = [
  { n: '1180x820', viewport: { width: 1180, height: 820 }, hasTouch: true },
  { n: '1440x900', viewport: { width: 1440, height: 900 }, hasTouch: false },
  { n: '820x1180', viewport: { width: 820, height: 1180 }, hasTouch: true },
  { n: '390x844', viewport: { width: 390, height: 844 }, hasTouch: true },
];
// The row a host opens by hand, per look (read off the pages: the default look's rows are phase/risk/call rows; the depth look draws steps, risk rows and call chips).
const PAGES = [['Your checklist', 'February', 'button[data-step-row]:not([data-up-next])'], ['What could go wrong', 'A passport', '.neu-rk-row'], ['Calls to make', 'What kind of trip is it', '[data-neu-call]']];
const layers = (page) => page.evaluate(() => [...document.querySelectorAll('[role=dialog]:not([data-parts-kit]):not([data-guests-kit])')]
  .filter((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed')
  .map((e) => (e.getAttribute('aria-label') || e.className || '').toString().slice(0, 40)));

// The door to a page: its rail row where there is a rail, else the Your plan tab and the row (the rail folds some rows out of a short window).
const door = async (page, name) => {
  if (await page.locator('.srail-row').count()) {
    for (let i = 0; i < 2 && await page.locator('.sheet').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
    const row = page.locator('.srail-row:not([data-shell-plan])', { hasText: name }).first();
    const vis = await row.evaluate((e) => { const r = e.getBoundingClientRect(); return r.height > 0 && e.offsetParent !== null; }).catch(() => false);
    if (vis) { try { await row.click({ timeout: 2500 }); await page.waitForTimeout(1000); return; } catch { /* tucked rail */ } }
    try { await openSectionByName(page, name, { settle: 1000, timeout: 3000 }); return; } catch { /* fall through to Your plan */ }
    await page.locator('.srail-row').filter({ hasText: /^Your plan/ }).first().click({ timeout: 4000 }).catch(() => {}); await page.waitForTimeout(800);
    await page.locator('[data-yp-more][aria-expanded="false"]').first().click().catch(() => {});
    await page.locator('[data-yp-section]', { hasText: name }).first().click({ timeout: 6000 }); await page.waitForTimeout(1000); return;
  }
  const hb = page.getByRole('button', { name: /show places|^menu$/i }).first();
  if (!(await page.locator('[data-shell-tab]:visible, [data-shell-place]:visible').count()) && (await hb.count())) { await hb.click().catch(() => {}); await page.waitForTimeout(500); }
  await page.locator('[data-shell-place="plan"], [data-shell-tab="plan"]').first().click({ timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(500);
  const re = new RegExp('^' + String(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!(await page.getByRole('button', { name: re }).first().count())) await page.locator('[data-yp-more][aria-expanded="false"]').first().click().catch(() => {});
  await page.getByRole('button', { name: re }).first().click({ timeout: 8000 }); await page.waitForTimeout(1000);
};

for (const S of SIZES) for (const look of ['', '&neu=1']) for (const [name, pick, neuPick] of PAGES) {
  test.describe(`${S.n} ${look ? 'depth' : 'default'} look, ${name}`, () => {
    test.use({ viewport: S.viewport, hasTouch: S.hasTouch });
    test('a card opened by hand: one Done leaves no layer', async ({ page }) => {
      test.setTimeout(90_000);
      await page.clock.setFixedTime(new Date('2027-04-20T10:00:00'));
      await page.addInitScript((e) => {
        if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
        localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
        localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
        sessionStorage.setItem('ngw-neu-calm-seen', '1');
      }, EV);
      await page.goto('?elegant=1&theme=dark' + look);
      await settled(page);
      await door(page, name);
      const row = look ? page.locator('[data-parts-kit]').locator(neuPick).filter({ visible: true }).first() : page.locator('[data-parts-kit] button:visible', { hasText: pick }).first();
      if (look && !(await row.count())) test.skip(true, `the depth look draws no "${name}" row to open at this size`);
      await expect(row, `the "${pick}" row is on the page`).toHaveCount(1);
      await row.click(); await page.waitForTimeout(900);
      const up = await layers(page);
      // The depth look's call chips and some rows pick in place and open no card: nothing to close, nothing to test there.
      if (look && !up.length) test.skip(true, 'this row opens no card in the depth look');
      expect(up.length, 'a card is up before Done').toBeGreaterThan(0);
      const kitBefore = await page.locator('[data-parts-kit]').count();
      const done = page.getByRole('button', { name: /^Done$/ }).filter({ visible: true });
      if (await done.count()) await done.last().click(); else await page.keyboard.press('Escape');
      await page.waitForTimeout(900);
      expect(await layers(page), 'one press leaves no card up').toEqual([]);
      expect(await page.locator('[data-parts-kit]').count(), 'and the page is still there').toBe(kitBefore);
    });
  });
}
