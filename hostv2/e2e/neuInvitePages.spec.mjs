// GA2 Message / IV2 the words (counter) / GA3 Rules (?neu=1): the Message deck's arrows are 44px round keys and the dots mark where you are; the
// words view counts its characters against 200; Rules lists its five rows, each a 44px+ tap. Mobile only; not red-proofed.
import { test, expect, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';
const g = (n, name) => ({ id: 'g' + n, name, rsvp: 'Pending', email: 'g' + n + '@example.com' });
const EV = { id: 'e2e-ip', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(9), startTime: '14:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX', venueAddress: '12 Elm St',
  guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', vendors: [], totalBudget: 600, budget: [], foodChoices: {}, timeline: [], hostName: 'Todd', guests: [g(1, 'Jordan'), g(2, 'Dee')] };
test('GA2, IV2, GA3 on the invite pages', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await openSectionByName(page, 'Guests'); await sheetSettled(page); await page.waitForTimeout(500);
  const kit = page.locator('[data-guests-kit]');
  const back = () => kit.locator('.backbtn').first().click();
  await kit.getByRole('button', { name: /^Your invite/ }).first().click();
  // GA2
  await kit.getByRole('button', { name: /^Message/ }).first().click();
  const arrows = kit.locator('.lk-arrow');
  await expect(arrows).toHaveCount(2);
  for (const a of await arrows.all()) { const b = await a.boundingBox(); expect(b.width).toBeGreaterThanOrEqual(44); expect(b.height).toBeGreaterThanOrEqual(44); expect(await a.evaluate((el) => getComputedStyle(el).borderTopLeftRadius)).toBe('50%'); }
  expect(await kit.locator('.lk-dot.on').evaluate((el) => el.getBoundingClientRect().width)).toBeGreaterThan(await kit.locator('.lk-dot:not(.on)').first().evaluate((el) => el.getBoundingClientRect().width));
  await back();
  // GA3
  await kit.getByRole('button', { name: /^Rules/ }).first().click();
  await expect(kit.locator('.row, button.row, [data-rule]').filter({ hasText: /Plus-ones|Kids|Mailing addresses|Gifts|Replies by|Reply by/ })).toHaveCount(5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await back();
  // IV2
  await kit.getByRole('button', { name: /^Design/ }).first().click();
  await page.getByRole('button', { name: 'Your words' }).first().click();
  const count = page.locator('[data-message-count]');
  const len = await page.getByRole('textbox', { name: 'Your message' }).evaluate((el) => el.value.length);
  await expect(count).toHaveText(len + ' / 200');
  await page.getByRole('textbox', { name: 'Your message' }).fill('Bring a chair and an appetite');
  await expect(count).toHaveText('29 / 200');
});
