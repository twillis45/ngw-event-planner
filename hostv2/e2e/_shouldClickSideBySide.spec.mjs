// Survey tool: the AFTER shots and the BEFORE | AFTER composites for the should-click build. BEFORE shots are the audit's (data/shots, taken on the baseline build);
// the BOARD is the canvas frame (dark only; accent link ink is not drawn on boards). Skips unless SHOULD_CLICK_SBS is set (an output dir).
import fs from 'node:fs';
import path from 'node:path';
import { test, settled } from './fixtures.mjs';
import { newPage } from './focusLandingKit.mjs';
import { BRUNCH, TODAY } from './shouldClickKit.mjs';
const OUT = process.env.SHOULD_CLICK_SBS;
test.skip(!OUT, 'survey: set SHOULD_CLICK_SBS=<dir>');
const BEFORE = new URL('../review-artifacts/should-click/data/shots/', import.meta.url).pathname;
const CELLS = [
  { id: 'next-1440', vp: { w: 1440, h: 900 }, go: async () => {}, before: 'brunch-1440-dark-next-step.png' },
  { id: 'venue-390', vp: { w: 390, h: 844, touch: true, mobile: true }, go: async (page) => { await page.locator('[data-shell-tab="plan"]').click(); await page.waitForTimeout(500); await page.locator('[data-yp-section="venue"]').first().click(); await page.waitForTimeout(1000); }, before: 'brunch-390-dark-part-venue.png' },
  { id: 'calendar-390', vp: { w: 390, h: 844, touch: true, mobile: true }, go: async (page) => { await page.locator('[data-shell-tab="plan"]').click(); await page.waitForTimeout(500); await page.locator('[data-yp-section="calendar"]').first().click(); await page.waitForTimeout(1000); }, before: 'brunch-390-dark-part-calendar.png' },
];
for (const c of CELLS) test('side by side ' + c.id, async ({ browser }) => {
  test.setTimeout(90_000);
  const { ctx, page } = await newPage(browser, c.vp);
  await page.clock.setFixedTime(new Date(TODAY + 'T10:00:00'));
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', 'dark'); }, BRUNCH());
  await page.goto('?elegant=1&neu=1&theme=dark&noanalytics=1'); await settled(page);
  const calm = page.locator('[data-neu-calm-go]'); if (await calm.count()) { await calm.click(); await page.waitForTimeout(600); }
  await c.go(page); fs.mkdirSync(OUT, { recursive: true });
  await page.screenshot({ path: path.join(OUT, 'after-' + c.id + '.png') });
  if (fs.existsSync(BEFORE + c.before)) fs.copyFileSync(BEFORE + c.before, path.join(OUT, 'before-' + c.id + '.png'));
  await ctx.close();
});
