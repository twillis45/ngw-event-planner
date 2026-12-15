// ─── EVERY DIALOG TAKES THE FOCUS AND HAS A WAY OUT (dead-ends audit F6, F7, F8, 12/14/2026) ────────
//  F7  Who's going and Messages (the Guests kit) are aria-modal, but focus stayed on the row behind them. It moves in on open and goes
//      back to the row on close.
//  F6  Escape closes the vendor card's ⋯ sheet (it did nothing), and only that: the card stays.
//  F8  The Calendar, on a landscape tablet or phone, has a visible Done (the depth look hides the sheet's own head from 1024; a touch screen
//      has no Escape). Pressing it leaves the Calendar.
// Made-up plan; 1180x820 and 844x390, touch.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import { readFileSync } from 'node:fs';

const EV = JSON.parse(readFileSync(new URL('./deadControlsCouples.json', import.meta.url), 'utf8'));
const VENDOR_EV = { createdAt: '2026-11-20', date: '2027-10-09', guestCount: 40, guestCountSource: 'host', guestMode: 'count', budget: [], timeline: [], guests: [], venue: '', venueCity: 'Annapolis', venueState: 'MD', id: 'vc-dead', name: 'Dana’s send-off', type: 'Retirement Party', vendors: [] };

const boot = async (page, plan, size) => {
  await page.setViewportSize(size);
  await page.clock.setFixedTime(new Date('2027-04-20T10:00:00'));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    sessionStorage.setItem('ngw-neu-calm-seen', '1');
  }, plan);
  await page.goto('?elegant=1&neu=1&theme=dark');
  await settled(page);
};
const SIZES = { 'iPad landscape 1180x820': { width: 1180, height: 820 }, 'phone landscape 844x390': { width: 844, height: 390 }, 'desktop 1440x900': { width: 1440, height: 900 } };

test.describe('touch landscape', () => {
  test.use({ hasTouch: true });
  for (const [label, size] of Object.entries(SIZES)) {
    for (const name of ['Who’s going', 'Messages']) {
      test(`${label}: ${name} takes the focus on open and gives it back on close`, async ({ page }) => {
        test.setTimeout(60_000);
        await boot(page, EV, size);
        // With a sidebar the door is its rail row; on a phone it is the row on Your plan. At 1024 and up, Messages has no rail row and Your
        // plan's row opens it beside the list, not as a dialog: only the dialog case is this test's.
        const wide = size.width >= 1024;
        test.skip(wide && name === 'Messages', 'Messages is not a dialog at this width (opens beside Your plan)');
        if (wide) await openSectionByName(page, name, { settle: 900 });
        else {
          await page.locator('[data-shell-place="plan"], [data-shell-tab="plan"]').first().click({ timeout: 8000 }).catch(() => {});
          await page.waitForTimeout(500);
          await page.getByRole('button', { name: new RegExp('^' + name.replace('’', '.')) }).first().click({ timeout: 8000 });
          await page.waitForTimeout(900);
        }
        const kit = page.locator('[data-guests-kit]');
        await expect(kit).toHaveCount(1);
        expect(await kit.evaluate((el) => el.contains(document.activeElement)), 'focus is inside the dialog').toBe(true);
        await page.keyboard.press('Escape');
        await page.waitForTimeout(700);
        await expect(kit).toHaveCount(0);
        const where = await page.evaluate(() => { const a = document.activeElement; return a && a !== document.body ? (a.innerText || a.getAttribute('aria-label') || '') : ''; });
        expect(where, 'focus returned to the door that opened it').toContain(name);
      });
    }
    test(`${label}: the Calendar has a visible way out, and it works`, async ({ page }) => {
      test.setTimeout(60_000);
      await boot(page, EV, size);
      await openSectionByName(page, 'Calendar', { settle: 900 });
      const cal = page.locator('[data-calendar]');
      await expect(cal).toHaveCount(1);
      const exits = page.locator('.sheet .sheet-done:visible, [data-cal-done]:visible, .sheet .backbtn:visible');
      expect(await exits.count(), 'a Done or Back is on screen').toBeGreaterThan(0);
      const box = await exits.first().boundingBox();
      expect(box.height, 'it is a touch target').toBeGreaterThanOrEqual(40);
      await exits.first().click();
      await page.waitForTimeout(700);
      await expect(page.locator('[data-calendar]'), 'pressing it leaves the Calendar').toHaveCount(0);
    });
  }
});

test('Escape closes the vendor ⋯ sheet and leaves the card open', async ({ page }) => {
  test.setTimeout(60_000);
  await boot(page, VENDOR_EV, { width: 1440, height: 900 });
  await openSectionByName(page, 'People you’re hiring', { settle: 900 });
  await page.getByRole('button', { name: /^Hire$/ }).first().click();
  await page.waitForTimeout(900);
  await page.locator('[data-vendor-more]').click();
  await expect(page.locator('[data-vendor-more-sheet]')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  await expect(page.locator('[data-vendor-more-sheet]'), 'the ⋯ sheet closed').toHaveCount(0);
  await expect(page.locator('.vcard.open'), 'the card is still open').toHaveCount(1);
});
