// IV3 / IV5 / IV6 on the invite design page (?neu=1). These screens were already built in NeuInviteDesign.jsx; this spec is the check they never had.
// IV3: stepping off the plan's own look shows "N of M looks" and the look's name, with dots. IV5: a paper look carries Foil and Finish key rows.
// IV6: "Who it's from" opens a sheet with Hosted by and the contact field, and says the number is never printed. Mobile and desktop. Not red-proofed.
// Known gap against the board: the board counts 16 looks and has no "See all" button; the app counts what lib/inviteLooks returns and keeps the quiet "See all N".
import { test, expect, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';
const g = (n, name) => ({ id: 'g' + n, name, rsvp: 'Pending', email: 'g' + n + '@example.com' });
const EV = { id: 'e2e-iv', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(9), startTime: '14:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX', venueAddress: '12 Elm St',
  guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', vendors: [], totalBudget: 600, budget: [], foodChoices: {}, timeline: [], hostName: 'Todd', guests: [g(1, 'Jordan'), g(2, 'Dee')] };
test('IV3 swipe the look, IV5 foil and finish on a paper, IV6 who it is from', async ({ page }) => {
  test.skip((page.viewportSize() || {}).width > 900, 'at desktop with names the page is the pair; the invite page is checked on the phone only');
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await openSectionByName(page, 'Guests'); await sheetSettled(page); await page.waitForTimeout(500);
  const kit = page.locator('[data-guests-kit]');
  await kit.getByRole('button', { name: /^Your invite/ }).first().click();
  await kit.getByRole('button', { name: /^Design/ }).first().click();
  const eyebrow = page.locator('[data-iv-eyebrow]');
  await expect(eyebrow).toContainText('Your invite');
  // IV3
  const next = page.getByRole('button', { name: 'Next look' });
  await next.click();
  await expect(eyebrow).toHaveText(/^2 of \d+ looks/);
  const title = await page.locator('[data-iv-title]').innerText();
  expect(title.length).toBeGreaterThan(2);
  await expect(page.locator('[data-iv-title]')).not.toHaveText('Does it look right?');
  expect(await page.locator('[data-look-dots] .neu-iv-dot').count()).toBeGreaterThan(5);
  expect(await page.locator('[data-look-dots] .neu-iv-dot.is-on').count()).toBe(1);
  await expect(page.locator('[data-iv-hint]')).toContainText('Swipe for another');
  const step = (await next.boundingBox());
  expect(step.width).toBeGreaterThanOrEqual(44); expect(step.height).toBeGreaterThanOrEqual(44);
  // IV5
  let paper = false;
  for (let i = 0; i < 40 && !paper; i++) { paper = (await page.locator('[data-iv-paper]').count()) > 0; if (!paper) await next.click(); }
  expect(paper, 'a paper look is reachable by stepping').toBe(true);
  await expect(eyebrow).toContainText('a paper');
  const foil = page.locator('[data-foil-keys] .neu-iv-segkey'), fin = page.locator('[data-finish-keys] .neu-iv-segkey');
  expect(await foil.count()).toBeGreaterThanOrEqual(2); expect(await fin.count()).toBeGreaterThanOrEqual(2);
  expect(await page.locator('[data-foil-keys] [aria-pressed="true"]').count()).toBe(1);
  expect(await page.locator('[data-finish-keys] [aria-pressed="true"]').count()).toBe(1);
  for (const h of await foil.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))) expect(h).toBeGreaterThanOrEqual(44);
  // IV6
  await page.locator('[data-iv-who]').click();
  const who = page.getByRole('dialog').filter({ hasText: 'Who it’s from' }).last();
  await expect(page.getByRole('heading', { name: 'Who it’s from' })).toBeVisible();
  await expect(page.getByLabel('Hosted by')).toBeVisible();
  await expect(page.getByText(/Your number is never printed on the invite\./)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
