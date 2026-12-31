// ─── THE FOOD ASK SAYS ITSELF ONCE, AND SAYS WHAT IT ASKS (audit 2 lane A P2) ──
//
// P2-2: the generic cook / cater / potluck ask printed "How you handle the food
// shapes both the budget and your day-of workload." twice, one above the other.
// P2-1: "Decide the menu." headlined food asks that are not about the menu —
// The Cookout's grill master among them. The headline is the call's own question.
import { test, expect, dateIn, settled } from './fixtures.mjs';

const seed = (type, id, extra) => ({
  id, name: 'Food ' + type, type, date: dateIn(70),
  guestMode: 'count', guestCount: 12, guestCountSource: 'host',
  venue: 'Home', venueKind: 'home', venueAddress: '12 Oak St, Austin, TX', venueCity: 'Austin, TX',
  startTime: '18:00', startTimeSource: 'host', totalBudget: 60000,
  budget: [], vendors: [], guests: [], timeline: [], createdAt: new Date().toISOString(),
  ...extra,
});
const boot = async (page, ev, look = '') => {
  await page.addInitScript((e) => {
    if (localStorage.getItem('ngw-hostv2-last-event')) return;
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1&noanalytics=1' + look);
  await settled(page);
  await page.locator('.escreen.on h2.ask').first().waitFor();
};
// Walk the hero until it shows the food ask (a decopt row naming a food option).
const toFoodAsk = async (page, re) => {
  for (let k = 0; k < 8; k++) {
    const hero = page.locator('.escreen.on').first();
    if (await hero.locator('.decopt').filter({ hasText: re }).count()) return hero;
    const pick = page.locator('[data-pick-go]:visible');
    if (await pick.count()) { await pick.first().click(); await page.waitForTimeout(600); continue; }
    const mini = hero.locator('button.mini').filter({ hasText: /^Start at /i });
    if (await mini.count()) { await mini.first().click(); await page.waitForTimeout(600); continue; }
    const opt = hero.locator('button.decopt');
    if (await opt.count()) { await opt.first().click(); await page.waitForTimeout(600); continue; }
    break;
  }
  return null;
};

test.use({ deviceScaleFactor: 2 });
test('m7 picture: our pick, dark', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await boot(page, seed('Dinner Party', 'ev-food-diy', { allergiesNoted: true, date: dateIn(25) }), '&neu=1&theme=dark');
  await page.evaluate(() => localStorage.setItem('ngw-theme', 'dark'));
  await page.reload();
  const hero = page.locator('.escreen.on').first();
  await expect(hero).toBeVisible();
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  await expect(hero.locator('.decopt.pick')).toContainText('our pick');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: process.env.M7_OUT });
});
