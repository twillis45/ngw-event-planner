// ─── ON A TRIP WITH NO MENU TO PLAN, THE FOOD PAGE READS ONE WAY (owner rulings 12/16/2026) ───
// A couple's trip in ?neu=1, per stay, at 390 and 1440. The Food page (reached the way a host does: "Open the plan", then the
// "Meals & groceries" row on Your plan) must show:
//   A. a lit key that names the real work ("Answer the 3 meal questions"), never "Make the 3 menu calls";
//   B. no "Nothing is priced yet" (nothing is said until a meal is planned; "Included" when the stay serves the meals);
//   C. no hero figure that is only a dash (a large "—" reads like a divider rule);
//   D. (12/17/2026) a stay that serves the meals (all-inclusive, a cruise) offers no caterer and no dishes to bring: the meals come with the stay;
//      and no stay's page says "Menu, shopping list and who brings what" under a key that names meal questions.
// A normal-home event (a cookout) is the control: it keeps its menu words. Captures: review-artifacts/couples-food-copy/<tag>.png|txt.
// Unit twin: test/couplesFoodReading.test.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { test, expect, settled, dateIn } from './fixtures.mjs';

const OUT = path.join(process.cwd(), 'review-artifacts', 'couples-eatenout');
const couple = (stay) => ({ id: 'cfr1', type: 'Couples Trip', name: 'Charleston for two', isDestination: true, date: dateIn(60), endDate: dateIn(63), guestCount: 2, guestMode: 'count', venueCity: 'Charleston', state: 'SC', startTime: '18:00', venue: 'TBD', totalBudget: 3000, vendors: [], guests: [], budget: [], timeline: [], foodChoices: {}, createdAt: '2026-11-01', guestCountSource: 'host', ...stay });
const cookout = { id: 'cfr2', name: 'Lee’s cookout', type: 'Backyard BBQ', date: dateIn(12), startTime: '15:00', venueKind: 'home', venue: 'Home', venueAddress: '12 Elm St, Springfield, VA 22150', venueCity: 'Springfield', venueState: 'VA', guestMode: 'count', guestCount: 20, vendors: [], guests: [], timeline: [], budget: [], totalBudget: 500, createdAt: '2026-11-01', guestCountSource: 'host', foodChoices: {} };
const CASES = [
  ['rental', couple({ stayType: 'rental' }), 'stay'],
  ['hotel', couple({ stayType: 'hotel' }), 'stay'],
  ['allinclusive', couple({ stayType: 'allInclusive' }), 'stay'],
  ['cruise', couple({ stayType: 'cruise' }), 'stay'],
  ['cabin', couple({ stayType: 'cabin' }), 'stay'],
  ['family', couple({ stayType: 'family' }), 'stay'],
  ['hostel', couple({ stayType: 'hostel' }), 'stay'],
  ['mix', couple({ stayType: 'mix' }), 'stay'],
  ['daytrip', couple({ stayType: 'dayTrip' }), 'stay'],
  ['cookout', cookout, 'control'],
];
const boot = async (page, w, h, ev) => {
  await page.setViewportSize({ width: w, height: h });
  page.setDefaultTimeout(10_000);
  await page.route('**/*', (r) => (r.request().method() !== 'GET' ? r.abort() : r.fallback()));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.clear(); localStorage.setItem('ngw-theme', 'dark');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  const go = page.locator('[data-neu-calm-go]');
  if (await go.count()) await go.first().click().catch(() => {});
  else await page.locator('[data-neu-calm]').getByRole('button', { name: /Open the plan/ }).click().catch(() => {});
  await page.waitForTimeout(500);
};
const toFood = async (page, kind) => {
  await page.locator('[data-shell-place="plan"]:visible, [data-shell-tab="plan"]:visible').first().click().catch(() => {});
  await expect(page.locator('.board[data-shell-view="plan"] .yp-row').first()).toBeVisible({ timeout: 10_000 });
  const row = page.locator('.yp-row').filter({ hasText: kind === 'control' ? /Food & supplies/ : /Meals & groceries/ }).first();
  await row.click(); await settled(page); await page.waitForTimeout(700);
  // Past 600px the row opens a plate with the section's one lit key; the page is one tap further (theLitKeyNamesTheWork walks it the same way).
  const plate = await page.evaluate(() => [...document.querySelectorAll('[data-dp-key]')].filter((e) => e.getClientRects().length).map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
  const dp = page.locator('[data-dp-key]:visible').first();
  if (!(await page.locator('[data-parts-kit="food"]').count()) && (await dp.count())) { await dp.click(); await settled(page); await page.waitForTimeout(700); }
  await expect(page.locator('[data-parts-kit="food"]')).toBeVisible({ timeout: 10_000 });
  return plate;
};
const read = (page) => page.evaluate(() => {
  const vis = (el) => !!(el.getClientRects().length) && getComputedStyle(el).visibility !== 'hidden';
  const kit = document.querySelector('[data-parts-kit="food"]');
  const keys = [...kit.querySelectorAll('.neu-af-cta, [data-part-action]')].filter(vis).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const heroes = [...kit.querySelectorAll('[data-part-hero], .neu-vp-fig')].filter(vis).map((e) => e.innerText.replace(/\s+/g, ' ').trim());
  return { text: kit.innerText, keys, heroes };
});

for (const [tag, ev, kind] of CASES) for (const [w, h] of [[390, 844], [1440, 900]]) {
  test(`${tag} at ${w}: the Food page reads one way`, async ({ page }) => {
    test.setTimeout(120_000);
    await boot(page, w, h, ev);
    const plate = await toFood(page, kind);
    fs.mkdirSync(OUT, { recursive: true });
    const r = await read(page);
    fs.writeFileSync(path.join(OUT, `${tag}-${w}.txt`), JSON.stringify({ plateKeys: plate, keys: r.keys, heroes: r.heroes }, null, 1) + '\n---\n' + r.text);
    await page.screenshot({ path: path.join(OUT, `${tag}-${w}.png`) });
    expect(r.text, 'no "Nothing is priced yet" on any Food page').not.toMatch(/priced yet/i);
    expect(r.heroes.filter((t) => /^[—–-]$/.test(t)), 'no hero that is only a dash').toEqual([]);
    expect(plate.join(' | '), 'the plate’s key (past 600px) names the work too').not.toMatch(/menu call/i);
    if (kind === 'stay') {
      expect(r.keys.join(' | '), 'no menu calls on a trip with no menu to plan').not.toMatch(/menu call/i);
      expect(r.text, 'no menu calls on a trip with no menu to plan').not.toMatch(/menu call/i);
      expect(r.text, 'a trip’s Food page never says Menu in its subtitle').not.toMatch(/Menu, shopping list and who brings what/);
      if (/allinclusive|cruise/.test(tag)) {
        expect(r.text, 'meals come with the stay: no caterer, no dishes to bring').not.toMatch(/caterer|ready to eat|ready-to-eat|Who brings what/i);
        expect(await page.locator('[data-parts-kit="food"] [data-nk-door]').count(), 'no doors on the card').toBe(0);
      }
      if (/hotel|daytrip/.test(tag) && r.text.includes('Nothing to shop for')) {
        // 12/17/2026: eating out is no reason to hire a caterer or bring dishes.
        expect(r.text, 'a trip eating out offers no caterer and no dishes to bring').not.toMatch(/Hire a caterer|Ready-to-eat dishes/i);
        expect(await page.locator('[data-parts-kit="food"] [data-nk-door]').count(), 'no doors on the card').toBe(0);
      }
      if (/hotel|daytrip/.test(tag)) expect(r.text, 'the no-kitchen card shows on this page').toMatch(/Nothing to shop for|eat out/i);
      expect(r.text, 'no row leads with a dash and a dot').not.toMatch(/(^|\n)\s*[—–-]\s*·/);
      if (/rental|hotel|allinclusive|cruise/.test(tag)) expect(r.text, 'the stay’s calls say meal questions').toMatch(/meal question/i);
    } else {
      expect(r.text, 'the control keeps its words').not.toMatch(/(stay|meal) question/i);
    }
  });
}
