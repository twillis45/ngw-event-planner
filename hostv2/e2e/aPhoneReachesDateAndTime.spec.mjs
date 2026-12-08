// ─── A PHONE REACHES DATE & TIME (live check 12/1/2026, bug 5) ───────────────
//
// In the default shell at 390 the line under the title ("Thursday, December
// 31 · 30 days") was plain text. "What's counted" and "Everything in your
// plan" offered no Date & time, so a phone host could not reach the editor
// where she confirms the hour we suggested. At 1440 the header's "Date & time"
// chip opens it (openPart). On the phone, the date line is now that same door:
// the same handler and the same accessible name pattern ("Date & time — still
// open. Open it."). ?shell=new is not touched (its Your plan tab reaches it).
import { test, expect, goToStage, partTitle, partSurface } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const WHY = 'Most dinner parties are evening gatherings.';
const EV = { id: 'E2E_dt390', type: 'Dinner Party', name: 'Supper at ours', date: day(30),
  startTime: '18:00', startTimeSource: 'derived', startTimeWhy: WHY,
  createdAt: new Date().toISOString(), guestCount: 8, budget: [], timeline: [], vendors: [], guests: [] };

const seed = async (page, url = './') => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript((e) => {
    if (localStorage.getItem('ngw-hostv2-last-event')) return;
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-welcomed', '1');
  }, EV);
  await page.goto(url);
};

// Date & time is a part page by default (?parts=new) and a sheet on ?parts=old;
// partTitle and partSurface read either.
// The header's date line is a door only in the old shell, so this test is
// pinned to ?shell=old (flip triage (a)). The new shell's way in, Your plan's
// Date & time row, is covered by theShellHasFourTabs:115 and by the test below.
test(`at 390 the header date opens ${PART_NAME.date}, where the suggested hour says why`, async ({ page }) => {
  await seed(page, './?shell=old');
  const door = page.locator('[data-tt-head]').getByRole('button', { name: new RegExp('^' + PART_NAME.date + ' — (still open|handled)\\. Open it\\.$') });
  await expect(door).toBeVisible({ timeout: 20000 });
  // It reads as the date line she already sees.
  await expect(door).toContainText(/\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday), \w+ \d{1,2}\b/);
  const box = await door.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  await door.click();
  await expect(partTitle(page)).toHaveText(PART_NAME.date, { timeout: 8000 });
  await expect(partSurface(page).getByText(WHY, { exact: false }).first()).toBeVisible();
});

// The new shell (the default since 12/1/2026): a phone host reaches Date & time
// from Your plan, and the suggested hour still says why there.
test(`at 390 Your plan opens ${PART_NAME.date}, where the suggested hour says why`, async ({ page }) => {
  await seed(page);
  await goToStage(page, 'Your plan');
  const row = page.locator('[data-your-plan] [data-yp-part="datetime"]');
  await expect(row).toBeVisible({ timeout: 20000 });
  await expect(row).toContainText(PART_NAME.date);
  await row.click();
  await expect(partTitle(page)).toHaveText(PART_NAME.date, { timeout: 8000 });
  await expect(partSurface(page).getByText(WHY, { exact: false }).first()).toBeVisible();
});
