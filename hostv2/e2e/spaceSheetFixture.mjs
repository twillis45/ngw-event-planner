// Shared by the Space & seats sheet specs: a made-up Brunch (the owner's plan: 25 guests, a home address, Sat Dec 26),
// booted in the depth look at a chosen viewport and theme, and each screen opened the way a host reaches it. Made-up plan only.
import { expect } from '@playwright/test';
import { pinToday, settled, sheetSettled, openSectionByName } from './fixtures.mjs';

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

// THE WAYS IN SINCE 12/28/2026 (owner approved). "Space & gear" is the Gear screen; the place is Venue's "About the place" sheet;
// helpers are the Helpers screen; the table count is on Who sits where.
export const openGear = async (page) => {
  await openSectionByName(page, 'Gear');
  const view = page.locator('[data-view="space"]');
  await view.waitFor({ state: 'visible', timeout: 8000 });
  await page.waitForTimeout(700);
  await expect(page.locator('[data-parts-kit="space"]')).toHaveCount(1);   // the page is up before anything is called absent
  await expect(view.locator('[data-space-dates], [data-space-days]')).toHaveCount(0);
  await expect(view.locator('input[type="date"], .day-crud'), 'Gear holds no dates or days editor').toHaveCount(0);
  return view;
};
export const openAboutPlace = async (page) => {
  await openSectionByName(page, 'Venue');
  await page.getByRole('button', { name: /About the place/ }).first().click();
  const sheet = page.locator('.sheet').last();
  await sheet.waitFor({ state: 'visible', timeout: 8000 });
  await sheetSettled(page);
  await expect(sheet.locator('[data-about-place]'), 'About the place drew').toHaveCount(1);
  return sheet;
};
export const openHelpers = async (page) => {
  await openSectionByName(page, 'Helpers');
  const view = page.locator('[data-view="helpers"]');
  await view.waitFor({ state: 'visible', timeout: 8000 });
  await page.waitForTimeout(700);
  return view;
};
// One helper added the way a host does it on the Helpers screen: ＋, who (a new name), a job in her own words, Add.
export const addHelper = async (page, name, job) => {
  await page.locator('[data-hp-add]').click();
  const form = page.locator('[data-helper-form]');
  const who = form.locator('#hp-helper-who');
  await who.waitFor();
  if ((await who.evaluate((n) => n.tagName)) === 'SELECT') await who.selectOption({ label: 'Someone new…' });
  await form.getByLabel('Who: helper name').fill(name);
  await form.locator('[data-hp-jobpick]').selectOption('else');
  await form.getByLabel('The job, in your words').fill(job);
  await form.locator('[data-helper-add-save]').click();
  await expect(form).toHaveCount(0);
};
export const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
