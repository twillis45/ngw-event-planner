// CAPTURE INSTRUMENT (env-gated): the helper form's Who drop down, closed and open, ?neu=1, dark and light, 390 and 1440, full-size PNGs.
//   HELPER_PICKER_CAPTURE=1 npx playwright test e2e/_helperPickerCapture.spec.mjs --project=desktop
// A native <select> draws its list outside the page, so "open" is the form with the list's options laid out (size attribute), which is
// the same list the browser shows. Made-up people only.
import { test } from './fixtures.mjs';
import { bootSpace, openSpaceSheet, PLAN } from './spaceSheetFixture.mjs';
import fs from 'node:fs';

test.skip(!process.env.HELPER_PICKER_CAPTURE, 'capture instrument — set HELPER_PICKER_CAPTURE=1 to run');
const OUT = new URL('../review-artifacts/helper-picker/', import.meta.url).pathname;
const plan = () => PLAN({
  guestMode: 'list',
  guests: [{ id: 'g1', name: 'Jordan Avery', rsvp: 'Yes' }, { id: 'g2', name: 'Sam Ortiz', rsvp: 'Yes' }, { id: 'g3', name: 'Priya Nair', rsvp: 'Yes' }],
  timeline: [{ id: 't1', task: 'Pick up the ice', owner: 'Sam Ortiz', week: 'Week of' }, { id: 't2', task: 'Set out the cups', owner: 'Neighbor Ned', week: 'Week of' }],
});
for (const [w, h] of [[390, 844], [1440, 900]]) for (const theme of ['dark', 'light']) {
  test(`helper picker ${w} ${theme}`, async ({ page }) => {
    fs.mkdirSync(OUT, { recursive: true });
    await bootSpace(page, { vp: { width: w, height: h }, theme, plan: plan() });
    const sheet = await openSpaceSheet(page);
    await sheet.locator('[data-helper-add]').click();
    const form = sheet.locator('[data-helper-form]');
    await form.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}${w}-${theme}-closed.png`, fullPage: false });
    await form.getByRole('combobox', { name: 'Who is helping' }).evaluate((s) => { s.size = s.options.length + 2; });
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${OUT}${w}-${theme}-open.png`, fullPage: false });
  });
}
