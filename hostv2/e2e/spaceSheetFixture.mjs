// Shared by the Space, seats & helpers sheet specs: a made-up Brunch (the owner's plan: 25 guests, a home address, Sat Dec 26),
// booted in the depth look at a chosen viewport and theme, and the sheet opened the way a host reaches it (the part page's
// More > Everything on one page). Made-up plan only.
import { expect } from '@playwright/test';
import { pinToday, settled, sheetSettled, openSectionByName, openPartMore } from './fixtures.mjs';

// THE DAY THESE SPECS ARE LOOKED AT (12/26/2026). The made-up plans are dated Sat Dec 26; on that real day the event is "today", the sidebar is
// the event day's, it has no "Space, seats" row, and every spec that opens the sheet by it went red (CI run 51891142144). bootSpace pins the
// browser's clock to this one day, eight days before the plan's own, so the real date never decides what is under test.
const SPACE_TODAY = '2026-12-18';

export const PLAN = (over = {}) => ({
  id: 'e2e-space', name: 'Saturday Brunch', type: 'Brunch', date: '2026-12-26', startTime: '11:00 AM', recordKind: 'host_event',
  venue: '271 Whitaker Road, Pasadena, MD 21122', venueAddress: '271 Whitaker Road, Pasadena, MD 21122', venueKind: 'home', venueConfirmed: true,
  venueCity: 'Pasadena', venueState: 'MD', guestMode: 'count', guestEstimate: 25, guestCountSource: 'host',
  budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example', ...over,
});

export const bootSpace = async (page, { vp = { width: 390, height: 844 }, theme = 'dark', plan = PLAN(), look = 'neu=1' } = {}) => {
  await page.setViewportSize(vp);
  await pinToday(page, SPACE_TODAY);
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, plan);
  await page.goto('?elegant=1&parts=new&shell=new&' + look + '&theme=' + theme);
  await settled(page);
};

// Opens Space, then its sheet. Returns the sheet. Where the sheet comes by the part page's More, the part page must be up (it throws, not passes
// quietly, without it). The sheet is then checked to have drawn (its "About the place" door) and to hold no dates row, date input, days row or
// day editor: Space Option 2 (owner 12/18/2026, 1b1b36fc3) moved those to Date & time and Your days; the part page keeps their link rows.
export const openSpaceSheet = async (page) => {
  await openSectionByName(page, 'Space, seats');
  await page.waitForTimeout(600);
  // Below 1100px the part page has a More with "Everything on one page"; from 1100px the two-pane board has the What to bring door,
  // which opens the same sheet (a.space).
  if (await page.locator('[data-bx-bring]').count()) await page.locator('[data-bx-bring]').first().click();
  else {
    await expect(page.locator('[data-parts-kit="space"]'), 'the Space part page is up').toHaveCount(1);
    await openPartMore(page, 'space', 'Everything on one page');
  }
  await page.locator('.sheet').last().waitFor({ state: 'visible', timeout: 8000 });
  await sheetSettled(page);
  await page.waitForTimeout(400);
  const sheet = page.locator('.sheet').last();
  await expect(sheet.locator('[data-space-about]'), 'the Space sheet drew').toHaveCount(1);
  await expect(sheet.locator('[data-space-dates], [data-space-days], input[type="date"], .day-crud')).toHaveCount(0);
  await expect(sheet.getByLabel('Last day of the event')).toHaveCount(0);
  return sheet;
};
export const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
