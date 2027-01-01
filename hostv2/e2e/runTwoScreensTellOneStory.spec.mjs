// ─── RUN 2: EACH SCREEN TELLS THE SAME STORY ─────────────────────────────────
//
// Run 2 break run (11/6/2026), the P2s that reach a screen. A Vida-shaped
// event: an address and no venue name, created today, the event tomorrow, a
// caterer considered. Rail viewports, as theCouplesSheSaidReachTheList explains.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import { openGear, openAboutPlace } from './spaceSheetFixture.mjs';

const RAIL = /tablet-land|tablet-tall|desktop|wide/;
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const EV = () => ({
  id: 'E2E_run2', type: 'Game Night', name: 'Game night', date: day(1), createdAt: new Date().toISOString(),
  guestMode: 'count', guestEstimate: 10, totalBudget: 5000, venueAddress: '12 Sample Rd', venueCity: 'Pasadena', venueState: 'MD',
  budget: [], timeline: [], guests: [],
  vendors: [{ id: 'v1', category: 'Catering', name: '', status: 'Considering' }],
});
const open = async (page, section) => {
  await page.addInitScript((e) => {
    if (localStorage.getItem('ngw-hostv2-last-event')) return;
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV());
  await page.goto('./');
  // The door wherever this viewport has it: the rail, or a tall iPad's index.
  await settled(page);
  await openSectionByName(page, section, { settle: 800 });
};
const sheetText = (page) => page.evaluate(() => (([...document.querySelectorAll('[role=dialog], .sheet')].pop() || document.body).innerText || '').replace(/\s+/g, ' '));

test('R2-10: an address is a place — no "No venue named yet" under it', async ({ page }, testInfo) => {
  test.skip(!RAIL.test(testInfo.project.name), 'rail viewports');
  // UPDATED 12/28/2026 (owner approved): Gear and About the place (on Venue) replace Space; neither prints "No venue named yet" or the address.
  await open(page, 'Gear');
  const gear = (await (await openGear(page)).innerText()).replace(/\s+/g, ' ');
  expect(gear).not.toMatch(/No venue named yet/);
  expect(gear).not.toMatch(/12 Sample Rd/);
  await openAboutPlace(page);
  const t = await sheetText(page);
  expect(t).not.toMatch(/No venue named yet/);
  expect(t).not.toMatch(/12 Sample Rd/);
});

test('R2-11: a vendor deadline on an event planned today is not "overdue", and never ISO', async ({ page }, testInfo) => {
  test.skip(!RAIL.test(testInfo.project.name), 'rail viewports');
  await open(page, 'People you');
  const t = await sheetText(page);
  expect(t).not.toMatch(/overdue/i);
  expect(t).not.toMatch(/\d{4}-\d{2}-\d{2}/);
});

test('R2-17/18: Ask speaks the expected total and never says "crab" on a game night', async ({ page }, testInfo) => {
  test.skip(!RAIL.test(testInfo.project.name), 'rail viewports');
  await open(page, 'Ask No Guesswork');
  await page.getByLabel('Your question').fill('Will $5,000 cover it?');
  await page.getByRole('button', { name: 'Ask', exact: true }).click();
  await page.waitForTimeout(1200);
  const t = await sheetText(page);
  expect(t).toMatch(/Your plan comes to about \$/);
  expect(t).not.toMatch(/crab/i);
});

test('R2-20: "$650" is a price; $1,000,000 is asked about once, then kept', async ({ page }, testInfo) => {
  test.skip(!RAIL.test(testInfo.project.name), 'rail viewports');
  await open(page, 'People you');
  await page.getByText('Catering', { exact: true }).filter({ visible: true }).first().click();   // the v1 vendor row: an unnamed vendor reads by its category (VendorsPartPage, d87c0d8ab 12/3/2026)
  const pay = page.getByLabel('What you agreed to pay').first();
  const cost = () => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].vendors[0].cost);
  await pay.fill('$650'); await pay.press('Enter');
  await expect.poll(cost).toBe(650);
  await pay.fill('1,000,000'); await pay.press('Enter');
  await expect(page.getByText(/\$1,000,000.* is more than your whole plan/)).toBeVisible();
  expect(await cost()).toBe(650);
  await pay.press('Enter');
  await expect.poll(cost).toBe(1000000);
});

// R2-15 (owner-approved): "team-oriented games" becomes her pick, with the
// team-split task on the checklist and labeled suggestions on the decision.
test('R2-15: Vida\'s "team-oriented games" is recorded as her pick', async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.clear(); } catch { /* private */ } });
  await page.goto('./?elegant=1');
  await page.getByRole('button', { name: 'Start my event' }).first().click();
  await page.getByPlaceholder(/crab feast/i).first().fill('Vida is hosting a girls’ game night on Saturday, March 13, 2027 at 12 Sample Rd in Pasadena, Maryland. Ten girlfriends are coming. We want fun, team-oriented games, food, drinks, and a relaxed atmosphere.');
  const creation = await page.evaluate(() => document.body.innerText || '');
  expect(creation).not.toMatch(/didn.t make it into the plan[\s\S]{0,200}team-oriented/i);
  await page.getByRole('button', { name: /^Put my plan together$/ }).click();
  await expect.poll(() => page.evaluate(() => { try { return JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').length; } catch { return 0; } }), { timeout: 15000 }).toBeGreaterThan(0);
  const ev = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
  expect(ev.foodChoices && ev.foodChoices.game_type).toBe('Team games');
  expect(ev.choiceSource && ev.choiceSource.game_type).toBe('host');
  expect((ev.timeline || []).some((t) => /Plan the teams/.test(t.task))).toBe(true);
});

// Owner request (11/6/2026): the host adds the games she has; each counts
// toward the game library's need, and she can take one back off.
test('her own games: added, counted toward the library, removable', async ({ page }, testInfo) => {
  test.skip(!RAIL.test(testInfo.project.name), 'rail viewports');
  await open(page, 'Gear');   // UPDATED 12/28/2026: the game library is a row on Gear
  await page.getByRole('button', { name: /game library/i }).first().click();
  const box = page.getByLabel('Add a game you have');
  const ev = () => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
  await box.fill('Codenames'); await box.press('Enter');
  await box.fill('Catan'); await box.press('Enter');
  await box.fill('codenames'); await box.press('Enter');
  await expect.poll(async () => ((await ev()).gameLineup || []).map((g) => g.name).join('|')).toBe('Codenames|Catan');
  const key = Object.keys((await ev()).capacityHave || {}).find((k) => /game/i.test(k));
  expect(key, 'the library item has a have-count').toBeTruthy();
  expect((await ev()).capacityHave[key]).toBe(2);
  await page.getByRole('button', { name: 'Remove Catan' }).click();
  await expect.poll(async () => (await ev()).capacityHave[key]).toBe(1);
  expect(((await ev()).gameLineup || []).map((g) => g.name)).toEqual(['Codenames']);
});

// Run 2 P3s that reach a screen.
test('R2-21: an item the list already has is added, and the list says so', async ({ page }, testInfo) => {
  test.skip(!RAIL.test(testInfo.project.name), 'rail viewports');
  await page.addInitScript(() => { window.__t = []; new MutationObserver(() => document.querySelectorAll('[role=status]').forEach((n) => { const x = (n.innerText || '').trim(); if (x && window.__t[window.__t.length - 1] !== x) window.__t.push(x); })).observe(document, { subtree: true, childList: true, characterData: true }); });
  await open(page, 'Food & supplies');
  // One food page (owner, 11/24/2026): no Shop tab; adding to the list is on the page.
  // On the Food part page the add row is in its ⋯ (flip triage C2): open that
  // first. A no-op under ?parts=old.
  const foodKit = page.locator('[data-parts-kit="food"]:not([data-under])');
  if (await foodKit.count()) await foodKit.getByRole('button', { name: 'More', exact: true }).first().click();
  await page.getByRole('button', { name: /Add an item you/ }).first().click();
  const box = page.getByPlaceholder(/Aunt Carol/).first();
  // Return makes a new line now (owner, 11/18/2026: several items at once), so
  // the item goes in with the Add button, as a host on a phone adds it.
  await box.fill('Ice'); await page.locator('[data-food-add-commit]').first().click();
  await expect.poll(() => page.evaluate(() => window.__t.join(' | '))).toMatch(/Ice added to the plan\. Your list already has “Ice/);
});

test('R2-8 / R2-9: a typo still names the occasion; a guess quotes her own word', async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.clear(); } catch { /* private */ } });
  await page.goto('./?elegant=1');
  await page.getByRole('button', { name: 'Start my event' }).first().click();
  const box = page.getByPlaceholder(/crab feast/i).first();
  await box.fill('graduaton party for 40 on June 5 2027');
  // The Occasion row (rows, owner 12/1/2026) names it, settled.
  const occasion = page.locator('[data-heard-row="type"] .heard-v');
  await expect(occasion).toHaveText('Graduation');
  await expect(occasion).not.toHaveClass(/unset/);
  await box.fill('Fiesta de cumpleaños para mi mamá, 30 personas');
  await expect(page.getByText(/because you said “fiesta”/)).toBeVisible();
});
