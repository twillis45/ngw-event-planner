// ─── A PHONE REACHES DATE & TIME (live check 12/1/2026, bug 5) ───────────────
//
// In the default shell at 390 the line under the title ("Thursday, December
// 31 · 30 days") was plain text. "What's counted" and "Everything in your
// plan" offered no Date & time, so a phone host could not reach the editor
// where she confirms the hour we suggested. At 1440 the header's "Date & time"
// chip opens it (openPart). On the phone, the date line is now that same door:
// the same handler and the same accessible name pattern ("Date & time — still
// open. Open it."). ?shell=new is not touched (its Your plan tab reaches it).
import { test, expect } from './fixtures.mjs';

const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const WHY = 'Most dinner parties are evening gatherings.';
const EV = { id: 'E2E_dt390', type: 'Dinner Party', name: 'Supper at ours', date: day(30),
  startTime: '18:00', startTimeSource: 'derived', startTimeWhy: WHY,
  createdAt: new Date().toISOString(), guestCount: 8, budget: [], timeline: [], vendors: [], guests: [] };

const seed = async (page) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript((e) => {
    if (localStorage.getItem('ngw-hostv2-last-event')) return;
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-welcomed', '1');
  }, EV);
  // The header's date line ([data-tt-head]) is the old shell's phone header, and
  // it opens the old Date & time sheet; the new views reach Date & time from Your
  // plan (theShellHasFourTabs "Your plan has Date & time, and it opens";
  // theNewShellKeepsEveryFeature :157).
  await page.goto('./?shell=old&parts=old');
};

test('at 390 the header date opens Date & time, where the suggested hour says why', async ({ page }) => {
  await seed(page);
  const door = page.locator('[data-tt-head]').getByRole('button', { name: /^Date & time — (still open|handled)\. Open it\.$/ });
  await expect(door).toBeVisible({ timeout: 20000 });
  // It reads as the date line she already sees.
  await expect(door).toContainText(/\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday), \w+ \d{1,2}\b/);
  const box = await door.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  await door.click();
  await expect(page.locator('#sheet-title')).toHaveText('Date & time', { timeout: 8000 });
  await expect(page.locator('.sheet').getByText(WHY, { exact: false }).first()).toBeVisible();
});
