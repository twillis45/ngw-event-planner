// The food total is the shopping list (owner-approved mock-up, 12/29/2026, "Yes mock up"). Its headline counts only what is on the list,
// and says what it is: an estimate, paid plus estimate, paid, or "About". Gear is its own line while any is still needed. Checked on the
// Food page and the Food & supplies sheet, at a phone and a wide screen.
import { test, expect, settled, quietDateIn, openSectionByName, toFoodSheet } from './fixtures.mjs';

const PLAN = { id: 'food-total', name: 'Sunday brunch', type: 'Brunch', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCount: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 600 };
const EACH = 9.25;   // the amount typed on a paid line, with cents: paid keeps them
const n = (s) => Number(String(s).replace(/[$,]/g, ''));
const usd = (v) => '$' + v.toLocaleString('en-US', Number.isInteger(v) ? {} : { minimumFractionDigits: 2 });
const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const FIG = String.raw`(?:About )?\$[\d,.]+(?:–\$[\d,.]+)?`;

const boot = async (page, [w, h]) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1&parts=new&shell=new&neu=1');
  await settled(page);
};
const openFood = async (page) => { await openSectionByName(page, /The spread|Food/, { settle: 700 }); };
const sheetOf = (page) => page.locator('.sheet[role="dialog"]').last();
const rowIds = (page) => sheetOf(page).locator('.frow.food-row').evaluateAll((els) => els.map((e) => e.getAttribute('data-food-row')));
// Tick `bought` of the listed lines and type EACH on `paid` of them, the way the app stores it, then reload.
const seed = async (page, ids, bought, paid) => {
  await page.evaluate(([got, priced, amt]) => {
    const all = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'));
    Object.assign(all[0], { foodGot: Object.fromEntries(got.map((i) => [i, true])), foodLocked: Object.fromEntries(priced.map((i) => [i, amt])), foodReal: Object.fromEntries(priced.map((i) => [i, true])) });
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify(all));
  }, [ids.slice(0, bought), ids.slice(0, paid), EACH]);
  await page.reload();
  await settled(page);
};

// Each state: how many lines are ticked and typed, and what the sentence and the figure must be.
const STATES = {
  'nothing bought': { bought: () => 0, paid: () => 0, words: /estimate for your list · \$[\d,]+(?:–\$[\d,]+)? a head · 12 guests/i, fig: /^\$/ },
  // ticked, no price typed: she has paid nothing, so it is still our estimate for the list
  'ticked, none priced': { bought: () => 4, paid: () => 0, words: /estimate for your list · \$[\d,]+(?:–\$[\d,]+)? a head · 12 guests/i, fig: /^\$/ },
  'partly bought': { bought: () => 4, paid: () => 2, words: /what you’ve paid plus our estimate for the rest · \$[\d,]+(?:–\$[\d,]+)? a head · 12 guests/i, fig: /^\$/ },
  'all bought and priced': { bought: (k) => k, paid: (k) => k, words: /paid for everything on your list · \$[\d,]+ a head · 12 guests/i, fig: /^\$[\d,.]+$/ },
  'all bought, some not priced': { bought: (k) => k, paid: () => 2, words: /everything’s bought · \$18\.50 paid, about \$[\d,]+ is our estimate/i, fig: /^About \$[\d,]+$/ },
};

for (const vp of [[390, 844], [1194, 834]]) {
  for (const [name, want] of Object.entries(STATES)) {
    test(`${vp[0]} · ${name}: the page and the sheet say the same total for the list`, async ({ page }) => {
      await boot(page, vp);
      await openFood(page);
      await toFoodSheet(page);
      const ids = await rowIds(page);
      expect(ids.length).toBeGreaterThan(4);
      const [bought, paid] = [want.bought(ids.length), want.paid(ids.length)];
      await seed(page, ids, bought, paid);
      await openFood(page);

      const page$ = page.locator('[data-parts-kit="food"]');
      const hero = page$.locator('[data-part-hero]').getByRole('heading').or(page$.locator('p[data-part-hero]')).first();
      await expect(hero).toHaveText(want.fig);
      const figure = flat(await hero.innerText());
      const lead = flat(await page$.locator('[data-part-lead]').first().innerText());
      expect(lead).toMatch(want.words);
      const gearOnPage = flat(await page$.getByRole('button', { name: /^Also to borrow or rent: / }).innerText());
      expect(gearOnPage).toMatch(/^Also to borrow or rent: \$[\d,]+(?:–\$[\d,]+)? est\. ›$/);

      await toFoodSheet(page);
      const sheet = sheetOf(page);
      await expect(sheet).toContainText(want.words);
      const text = flat(await sheet.innerText());
      expect(text).toContain(figure + ' ' + text.match(want.words)[0].slice(0, 10));
      expect(text).toContain(gearOnPage);
      expect(text + ' ' + lead).not.toMatch(/all in|seating & gear/i);

      const bar = flat(await page.locator('[data-shop-bar]').innerText());
      const done = bought === ids.length;
      if (done) expect(bar).toMatch(/our estimate: \$[\d,]+/); else expect(bar).not.toMatch(/our estimate:/);
      expect(bar).not.toMatch(/plan \$/);
      await expect(sheet.locator('[data-neu-done]')).toHaveCount(done ? 1 : 0);

      const priced = done && paid === bought;
      await expect(sheet.getByRole('button', { name: 'What’s in the estimate' })).toHaveCount(priced ? 0 : 1);
      if (priced) expect(text).not.toMatch(/National average/); else expect(text).toMatch(/National average/);

      // The relationships. The head figure is the total over the guests; paid and About are sums of the parts.
      const ends = figure.replace('About ', '').split('–').map(n);
      const heads = text.match(want.words)[0].match(/\$([\d,]+)(?:–\$([\d,]+))? a head/);
      if (heads) {
        expect(n(heads[1])).toBe(Math.round(ends[0] / 12));
        expect(n(heads[2] || heads[1])).toBe(Math.round(ends[ends.length - 1] / 12));
      }
      if (name === 'partly bought') expect(ends[0]).toBeGreaterThanOrEqual(Math.floor(paid * EACH));
      if (priced) {
        expect(figure).toBe(usd(paid * EACH));
        expect(bar).toContain(usd(paid * EACH) + ' paid');
      }
      if (name === 'all bought, some not priced') {
        const e = n(text.match(/about (\$[\d,]+) is our estimate/)[1]);
        expect(Math.abs(ends[0] - (paid * EACH + e))).toBeLessThanOrEqual(1);
        expect(bar).toContain(`about ${usd(e)} estimated`);
      }
    });
  }

  test(`${vp[0]} · the gear line opens What to bring`, async ({ page }) => {
    await boot(page, vp);
    await openFood(page);
    await page.locator('[data-parts-kit="food"]').getByRole('button', { name: /^Also to borrow or rent: / }).click();
    await expect(page.locator('[data-space-bring]')).toBeVisible();
  });
}

test('Your money says a fully paid row is paid, not an estimate', async ({ page }) => {
  await boot(page, [390, 844]);
  await openFood(page);
  await toFoodSheet(page);
  const ids = await rowIds(page);
  await seed(page, ids, ids.length, ids.length);
  await openSectionByName(page, 'Your money', { settle: 700 });
  const rows = page.locator('[data-parts-kit="money"] [data-part-rows="costs"] [data-row]');
  const food = rows.filter({ hasText: 'from your shopping list' });
  expect(await food.count()).toBeGreaterThan(0);
  for (const t of await food.allInnerTexts()) { expect(flat(t)).toMatch(/paid · from your shopping list/i); expect(flat(t)).not.toMatch(/estimate/i); }
  // The list's rows add to what was paid, to the cent.
  const sum = (await food.locator('.neu-cr-v').allInnerTexts()).reduce((a, t) => a + n(t), 0);
  expect(Math.abs(sum - ids.length * EACH)).toBeLessThan(0.01);
});
