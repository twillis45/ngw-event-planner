// ─── EVERY REFERENCE OPENS ITS PLACE (owner 12/15/2026 19:21: "look for everything in the app that references something that should click") ───────────────
// The audit (docs/audits/2026-12-15_SHOULD_CLICK.md) found copy that NAMES a place or a count and was plain text. The shared recipe is <Ref> (src/Ref.jsx):
// a real <button> through the shell's own door (goToSection / routeSheet), or <RefOut> (an <a>) for an address, with the accent ink and an underline.
// Each case: the reference is a control, it is named for where it goes, a tap opens that place, and (inline) its target is at least 24px tall.
// Plus the owner's 19:38 note: the Calendar's add key says what it adds in words. Made-up plan; nothing is sent, bought or deleted.
import { test, expect, settled, hitAreaTall } from './fixtures.mjs';
import { newPage } from './focusLandingKit.mjs';
import { BRUNCH, TODAY } from './shouldClickKit.mjs';

const VPS = [{ name: '1440x900', w: 1440, h: 900 }, { name: '390x844', w: 390, h: 844, touch: true, mobile: true }];
async function boot(browser, vp, theme = 'dark') {
  const { ctx, page } = await newPage(browser, vp);
  await page.clock.setFixedTime(new Date(TODAY + 'T10:00:00'));
  await page.addInitScript(([e, th]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th);
  }, [BRUNCH(), theme]);
  await page.goto('?elegant=1&neu=1&theme=' + theme + '&noanalytics=1');
  await settled(page);
  const calm = page.locator('[data-neu-calm-go]'); if (await calm.count()) { await calm.click(); await page.waitForTimeout(600); }
  return { ctx, page };
}
const layer = (page) => page.locator('[role="dialog"][aria-modal="true"], .sheet, [data-part-surface]').last();
// inline target size: the button's own box plus its ::after must put a 24px-tall hit area under the thumb (WCAG 2.2 SC 2.5.8)
const hitTall = (page, sel) => hitAreaTall(page, sel);

for (const theme of ['dark', 'light']) {
  test(`the desk Next step's tiles open what they count, ${theme}, 1440`, async ({ browser }) => {
    test.setTimeout(90_000);
    const { ctx, page } = await boot(browser, VPS[0], theme);
    try {
      // this seed's 17 late rows are 11 vendor promises and 6 calls (no steps; measured with calendarItems/lateItems). Neither the checklist nor Calls to make
      // holds a vendor promise, so the number opens the Calendar's Late list, which holds all of them (12/29/2026); calls only still opens Calls to make (theDesktopNextStep.spec.mjs)
      const late = page.locator('[data-dn-tiles] button.neu-ref[data-ref="late"]').first();
      await expect(late, 'the "N late" in Today’s session is a control').toBeVisible({ timeout: 8000 });
      await expect(late).toContainText(/\d+ late/);
      await expect(late, 'named for where it goes').toContainText('opens Calendar');
      expect(await hitTall(page, '[data-dn-tiles] button.neu-ref[data-ref="late"]'), 'a 24px-tall hit area').toBe(true);
      const n = Number((await late.innerText()).match(/(\d+) late/)[1]);
      await late.click(); await page.waitForTimeout(900);
      await expect(layer(page).locator('[data-cal-late] .cal-group-label')).toHaveText(`Late · ${n}`);
      await expect(layer(page).locator('[data-cal-late] .cal-item').first().locator('button.cal-open'), 'on the oldest late row').toBeFocused();
    } finally { await ctx.close(); }
  });
  test(`the Calendar rail's title opens the Calendar, ${theme}, 1440`, async ({ browser }) => {
    test.setTimeout(90_000);
    const { ctx, page } = await boot(browser, VPS[0], theme);
    try {
      const head = page.locator('.neu-vp-rail-t button.neu-ref[data-ref="calendar"]');
      await expect(head, 'the "Calendar" title is a control').toBeVisible({ timeout: 8000 });
      await head.click(); await page.waitForTimeout(900);
      await expect(layer(page)).toContainText(/Calendar/);
    } finally { await ctx.close(); }
  });
}
// At 1440 the venue's address also sits in the step row's value text (a plain string through NeuVpParts); that row is the open finding #3b in the audit, not covered here.
for (const vp of VPS) {
  if (vp.w < 1024) test(`the venue's address is a maps link, ${vp.name}`, async ({ browser }) => {
    test.setTimeout(90_000);
    const { ctx, page } = await boot(browser, vp);
    try {
      await (vp.w >= 1024 ? page.locator('[data-shell-place="plan"]') : page.locator('[data-shell-tab="plan"]')).click(); await page.waitForTimeout(500);
      await page.locator('[data-yp-section="venue"]').first().click(); await page.waitForTimeout(1000);
      const a = page.locator('[data-part="venue"] [data-part-guide] a.neu-ref, [data-part-guide] a.neu-ref').first();
      await expect(a, 'the address is a link').toBeVisible({ timeout: 8000 });
      await expect(a).toContainText('42 Elm Ct');
      const href = await a.getAttribute('href');
      expect(href, 'a maps link, never a search').toMatch(/^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=/);
      expect(href).not.toMatch(/google\.com\/search|[?&]q=/);
      await expect(page.locator('.pageacts button.ic').first(), 'the ⋯ key says what it is on hover').toHaveAttribute('title', /More/);
    } finally { await ctx.close(); }
  });
  test(`the Calendar's add key says what it adds, ${vp.name}`, async ({ browser }) => {
    test.setTimeout(90_000);
    const { ctx, page } = await boot(browser, vp);
    try {
      if (vp.w >= 1024) await page.locator('[data-vp-rail-open]').first().click();
      else { await page.locator('[data-shell-tab="plan"]').click(); await page.waitForTimeout(500); await page.locator('[data-yp-section="calendar"]').first().click(); }
      await page.waitForTimeout(1000);
      const add = page.locator('[data-cal-add]').first();
      await expect(add).toBeVisible({ timeout: 8000 });
      await expect(add, 'a word beside the plus, not a bare "+"').toHaveText(/Add a date/);
      const b = await add.boundingBox(); expect(b.height, 'at least 44px tall').toBeGreaterThanOrEqual(44);
      await add.click(); await page.waitForTimeout(600);
      await expect(page.locator('[data-cal-add-sheet]')).toBeVisible();
    } finally { await ctx.close(); }
  });
}
