// ─── A PESCATARIAN GETS A MAIN (owner, 12/2/2026) ────────────────────────────
//
// "Make sure the food list gets alternatives based on guest responses. Ex. Guest
// is pescatarian and food includes pescatarian dish."
//
// A cookout has no fish. When a guest's meal is set to Pescatarian, and no
// other guest needs the meatless main, the food list gains a fish main for one
// guest (owner decision, option B, 12/3/2026), and the ribs are bought for one
// fewer. The count reads the guest's own meal (dietCountsFor), so the host's
// edit in the Guests sheet is what moves it. Opened, the line says who it is
// for (owner OK, 12/2/2026).
//
// Self-pinned: drives a 390 phone and a 1194 iPad landscape itself.
// Made-up names only.
import { test, expect, settled, dateIn, openSectionByName, toFoodSheet } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const EVENT = {
  id: 'pesc-cookout', name: 'Block Cookout', type: 'Cookout', date: dateIn(30),
  startTime: '14:00', startTimeSource: 'host', venue: 'Elm Court Park', venueCity: 'Springfield, VA',
  guestMode: 'list', passRequired: false, passReasons: [], budget: [], vendors: [], timeline: [],
  guests: [
    { id: 'g1', name: 'Avery Lane', rsvp: 'Yes', meal: '—' },
    { id: 'g2', name: 'Riley Stone', rsvp: 'Yes', meal: 'Standard' },
    { id: 'g3', name: 'Morgan Vale', rsvp: 'Yes', meal: 'Standard' },
  ],
};

const SIZES = [
  { label: 'phone 390', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } },
  { label: 'iPad 1194', use: { viewport: { width: 1194, height: 834 }, hasTouch: true } },
];

const boot = async (page) => {
  await page.addInitScript((e) => {
    if (localStorage.getItem('ngw-hostv2-custom-events')) return;
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EVENT);
  await page.goto('?elegant=1&guests=old');
  await settled(page);
};

const openFoodList = async (page) => {
  await openSectionByName(page, PART_NAME.food);
  // The food door lands on the Food page; its list is one tap down (#417 flip).
  await toFoodSheet(page);
  await expect(page.locator('#sheet-title')).toBeVisible({ timeout: 8000 });
  const sheet = page.locator('.sheet').last();
  // The group remembers it was open, so open it only when its rows are hidden.
  const ribs = sheet.getByRole('button', { name: /^Open Ribs/ }).first();
  if (!(await ribs.isVisible())) await sheet.getByRole('button', { name: /^Food.*of \d+ bought/ }).first().click();
  await expect(ribs).toBeVisible();
  return sheet;
};

const meatlessMain = (sheet) => sheet.getByRole('button', { name: /^Open Grilled portobello burgers/ });
const fishMain = (sheet) => sheet.getByRole('button', { name: /^Open Fish fillets \(catfish or whiting\)/ });

for (const size of SIZES) {
  test.describe(size.label, () => {
    test.use(size.use);

    test('setting a guest’s meal to Pescatarian gives them a fish main', async ({ page }, testInfo) => {
      await boot(page);
      // Before: nobody needs it, so the line is not there.
      let sheet = await openFoodList(page);
      const ribsRow = (s) => s.getByRole('button', { name: /^Open Ribs/ }).first();
      const ribsBefore = await ribsRow(sheet).innerText();
      await expect(meatlessMain(sheet)).toHaveCount(0);
      await expect(fishMain(sheet)).toHaveCount(0);
      await page.keyboard.press('Escape');
      await settled(page);

      // The host sets Avery's meal in the Guests sheet.
      await openSectionByName(page, PART_NAME.guests);
      await settled(page);
      await page.locator('.rrow', { hasText: 'Avery Lane' }).locator('.grow button').first().click();
      const ed = page.locator('[data-guest-editor]');
      await expect(ed).toBeVisible();
      await ed.getByRole('combobox', { name: 'Meal for Avery Lane' }).selectOption('Pescatarian');
      await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].guests[0].meal))
        .toBe('Pescatarian');
      await page.keyboard.press('Escape');
      await settled(page);

      // After: the fish main is on the list, for one guest, and says who it is
      // for; the meatless main is not added for them.
      sheet = await openFoodList(page);
      await expect(meatlessMain(sheet)).toHaveCount(0);
      const main = fishMain(sheet).first();
      await main.scrollIntoViewIfNeeded();
      await expect(main).toBeVisible();
      // Reachable, not just in the DOM: toBeVisible does not see an ancestor's
      // clip, and the open group capped its height at 2000px, so on a phone the
      // last lines of a long list sat below the cut (measured 12/2/2026).
      const clipped = await main.evaluate((el) => {
        const r = el.getBoundingClientRect();
        for (let e = el.parentElement; e; e = e.parentElement) {
          if (getComputedStyle(e).overflowY === 'visible') continue;
          const b = e.getBoundingClientRect();
          if (e.scrollHeight <= e.clientHeight + 1 && r.bottom > b.bottom + 1) return String(e.className);
        }
        return null;
      });
      expect(clipped, 'the line is cut off by its group').toBeNull();
      // The row wears the line's short form: the dish and how many it is for.
      await expect(main).toHaveAttribute('aria-label', 'Open Fish fillets (catfish or whiting) · 1');
      // They are not bought ribs: the amount drops.
      expect(await ribsRow(sheet).innerText()).not.toBe(ribsBefore);
      // Opened, the line says who it is for (diet spec decision 1, owner OK 12/2/2026).
      await main.click();
      const note = sheet.locator('[data-food-open] [data-diet-note]');
      await expect(note).toHaveText('So your pescatarian guests have a real main, not just sides.');
      await note.scrollIntoViewIfNeeded();
      await expect(note).toBeInViewport();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({ path: testInfo.outputPath(`pescatarian-fish-main-${size.use.viewport.width}.png`) });
    });
  });
}
