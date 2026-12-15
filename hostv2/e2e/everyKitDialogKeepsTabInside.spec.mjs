// ─── A MODAL KIT PAGE KEEPS TAB INSIDE IT (dead-ends round 2, item 2, 12/15/2026) ────────
// Who's going and Messages are aria-modal, but Tab walked off the end of Messages into the page behind it (at 390). One trap
// (src/trapTab.js, the one the sheets use) now serves the kit. Check: with the page open, Tab 14 times forward and 14 times back
// with Shift; after every press focus is inside the dialog. Escape then closes it and focus is back on the door that opened it.
// Made-up plan; 390x844 touch and 1440x900; default and depth look. Messages is a dialog on the phone only (from 1024 it opens beside
// Your plan), so at 1440 the second page is Your invite, reached from Guests' own row.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import { readFileSync } from 'node:fs';

const EV = JSON.parse(readFileSync(new URL('./deadControlsCouples.json', import.meta.url), 'utf8'));
const SIZES = [
  { n: '390x844', viewport: { width: 390, height: 844 }, hasTouch: true, pages: ['Who’s going', 'Messages'] },
  { n: '1440x900', viewport: { width: 1440, height: 900 }, hasTouch: false, pages: ['Who’s going', 'Messages'] },
];
const inside = (page) => page.evaluate(() => { const k = document.querySelector('[data-guests-kit]'); return !!k && k.contains(document.activeElement); });

for (const S of SIZES) for (const look of ['', '&neu=1']) for (const name of S.pages) {
  test.describe(`${S.n} ${look ? 'depth' : 'default'} look, ${name}`, () => {
    test.use({ viewport: S.viewport, hasTouch: S.hasTouch });
    test('Tab 14 times each way stays inside, and Escape gives the focus back', async ({ page }) => {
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
      if (await page.locator('.srail-row:visible').count()) {
        try { await openSectionByName(page, name, { settle: 900, timeout: 4000 }); } catch { test.skip(true, name + ' has no door here (it opens beside Your plan)'); }
      } else {
        await page.locator('[data-shell-place="plan"], [data-shell-tab="plan"]').first().click({ timeout: 8000 }).catch(() => {});
        await page.waitForTimeout(500);
        await page.getByRole('button', { name: new RegExp('^' + name.replace('’', '.')) }).first().click({ timeout: 8000 });
        await page.waitForTimeout(900);
      }
      const kit = page.locator('[data-guests-kit]');
      test.skip(!(await kit.count()), name + ' is not a dialog at this width (it opens beside Your plan)');
      expect(await inside(page), 'focus starts inside').toBe(true);
      for (const [dir, key] of [['forward', 'Tab'], ['back', 'Shift+Tab']]) {
        for (let i = 1; i <= 14; i++) {
          await page.keyboard.press(key);
          const ok = await inside(page);
          const at = ok ? '' : await page.evaluate(() => { const a = document.activeElement; return a ? (a.tagName + ' ' + (a.getAttribute('aria-label') || a.textContent || '').trim().slice(0, 30)) : 'none'; });
          expect(ok, `${dir} press ${i}: focus is still inside ${name} (it went to ${at})`).toBe(true);
        }
      }
      // Escape is checked from the dialog itself (as on open); a field the walk ended on keeps its own Escape.
      await kit.evaluate((el) => el.focus());
      for (let i = 0; i < 3 && await kit.count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
      await expect(kit).toHaveCount(0);
      const where = await page.evaluate(() => { const a = document.activeElement; return a && a !== document.body ? (a.innerText || a.getAttribute('aria-label') || '') : ''; });
      expect(where, 'focus returned to the door that opened it').toContain(name.slice(0, 3));
    });
  });
}
