// ─── WHAT'S SPENT HAS ONE SOURCE (owner, 12/2/2026, live v2026.12.02.3, iPad
// landscape, Your money: "What's spent not being tracked") ─────────────────
// The page read "$0 spent · $0 booked, not paid · of $300" with "What it
// should cost ✓ Nothing yet". Every way a host records money going out moves
// the page's one figure: "$X spent" in the lead, "What's spent" on the path,
// and the bar's room left. Made-up plans only; nothing is sent.
// Words approved by the owner 12/26/2026 ("Use Opus wording").
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';

const PLAN = { id: 'ws-money', name: 'Rosa’s 40th', type: 'Birthday Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300 };
const DJ = { id: 'dj', name: 'Sable & Sound', category: 'DJ', status: 'Contracted', cost: 200, depositAmt: 50, email: 'dj@example.com', phone: '(555) 010-2200' };

const boot = async (page, [w, h], ev) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1&parts=new&shell=new');
  await settled(page);
  await openSectionByName(page, 'Your money', { settle: 700 });
  const kit = page.locator('[data-parts-kit="money"]');
  await expect(kit).toBeVisible();
  return kit;
};
const openPath = async (kit) => {
  if (await kit.locator('[data-path-aside]').count()) return;
  const fold = kit.locator('[data-path-fold] button');
  if ((await fold.getAttribute('aria-expanded')) !== 'true') await fold.click();
  await expect(kit.locator('[data-path]')).toBeVisible();
};
// Spent is said by its path step (budget audit class D, 12/5/2026: the lead
// names the expected cost the headline is measured on, not spent and booked).
const spentReads = async (kit, figure) => {
  await openPath(kit);
  await expect(kit.locator('[data-step="spent"]')).toContainText(figure === '$0' ? 'Nothing yet' : figure + ' so far');
};
const backToPage = async (page, kit) => {
  await page.evaluate(() => { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); });
  await page.keyboard.press('Escape');
  await expect(kit).not.toHaveAttribute('data-under', '');
};

// What's bought so far, as the list says it: each group header's money
// ("$9 paid · about $36 still estimated"), its paid figure summed (only a price she typed is
// paid, owner ruling 1, 12/16/2026). The pinned bar splits paid from estimated
// across the whole list.
const cartTotal = async (page) => {
  const sheet = page.locator('.sheet[role="dialog"]').last();
  const subs = await sheet.locator('.fg-sub, [data-done-fold]').allInnerTexts();
  return subs.map((t) => t.replace(/\s+/g, ' ').match(/\$([\d,]+(?:\.\d\d)?) paid/))
    .filter(Boolean).reduce((a, m) => a + Number(m[1].replace(/,/g, '')), 0);
};
// The bar's figures add to the whole list's: paid + still estimated.
const barListed = async (page) => {
  const t = (await page.locator('.ftotal-r').innerText()).replace(/\s+/g, ' ');
  return (t.match(/\$[\d,]+(?:\.\d\d)?/g) || []).map((x) => Number(x.slice(1).replace(/,/g, ''))).reduce((a, b) => a + b, 0);
};
// Type what she paid on the first ticked row that has no price yet.
const payNext = async (sheet, price) => {
  const rows = sheet.locator('input[aria-label^="What you paid for "]');
  for (let i = 0; i < await rows.count(); i++) {
    if (await rows.nth(i).inputValue()) continue;
    await rows.nth(i).fill(String(price)); await rows.nth(i).press('Enter');
    return;
  }
  throw new Error('no ticked row is waiting for a price');
};
const usd = (n) => '$' + n.toLocaleString('en-US', { maximumFractionDigits: 2 });
const toMoney = async (page) => {
  for (let i = 0; i < 3 && await page.locator('.sheet[role="dialog"], [data-parts-kit]').count(); i++) {
    await page.evaluate(() => { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
  }
  await openSectionByName(page, 'Your money', { settle: 700 });
  const kit = page.locator('[data-parts-kit="money"]');
  await expect(kit).toBeVisible();
  return kit;
};

for (const vp of [[1194, 834], [390, 844]]) {
  test.describe(`${vp[0]}`, () => {
    // THE OWNER'S REPRO (12/2/2026): items ticked bought on the list ("$80 in
    // the cart") while Money read "$0 spent" and "Room left $300". Ticking moves
    // spent and the room left by the same total the list shows; unticking
    // takes it back out. Since ruling 1 (12/16/2026) a tick alone is not a price:
    // spent moves when she types what she paid, and the rest reads unpriced.
    test('ticking alone spends nothing; a typed price moves spent by the list’s own total', async ({ page }) => {
      const money0 = await boot(page, vp, { ...PLAN, foodChoices: { food_style: 'Cook/grill yourself' } });
      await spentReads(money0, '$0');
      await page.keyboard.press('Escape');
      await openSectionByName(page, /The spread|Food/, { settle: 700 });
      const food = page.locator('[data-parts-kit="food"]');
      await expect(food).toBeVisible();
      await food.locator('[data-part-rows="groups"] [data-row]').first().click();
      const sheet = page.locator('.sheet[role="dialog"]').last();
      // The list opens on its groups; Food holds the lines.
      const group = sheet.getByRole('button', { name: /^Food \d+ of \d+ bought/ });
      if (await group.count()) await group.click();
      const marks = sheet.locator('button[aria-label^="Mark "][aria-label$=" bought"]');
      for (let i = 0; i < 3; i++) { await marks.first().click(); await page.waitForTimeout(250); }
      expect(await cartTotal(page), 'ticks alone are not money paid').toBe(0);
      let kit = await toMoney(page);
      await openPath(kit);
      await expect(kit.locator('[data-step="spent"]')).toContainText('3 prices to add');
      await page.keyboard.press('Escape');
      await openSectionByName(page, /The spread|Food/, { settle: 700 });
      await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
      const back = page.locator('.sheet[role="dialog"]').last();
      if (!(await back.locator('button[aria-label^="Unmark "]').count())) await back.getByRole('button', { name: /^Food \d+ of \d+ bought/ }).click();
      await payNext(back, 9); await page.waitForTimeout(250);
      await payNext(back, 7); await page.waitForTimeout(250);
      const cart = await cartTotal(page);
      expect(cart).toBeGreaterThan(0);
      const listed = await barListed(page);
      kit = await toMoney(page);
      // Spent is its path step's now; the lead names expected (budget audit D).
      await expect(kit.locator('[data-part-lead]')).toContainText(usd(listed) + ' expected');
      // Room left is the budget less what the list expects in all (owner
      // ruling, 12/2/2026), and says est. while any of it is.
      await expect(kit).toContainText(usd(Math.abs(300 - listed)));
      await expect(kit).toContainText('(est.)');
      await openPath(kit);
      await expect(kit.locator('[data-step="spent"]')).toContainText(usd(cart) + ' so far');
      await expect(kit.locator('[data-step="spent"]')).toContainText('1 price to add');
      // Untick one: it leaves spent by its own price, as the list says.
      await page.keyboard.press('Escape');
      await openSectionByName(page, /The spread|Food/, { settle: 700 });
      await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
      const again = page.locator('.sheet[role="dialog"]').last();
      const group2 = again.getByRole('button', { name: /^Food \d+ of \d+ bought/ });
      // The group may still be open from the first visit.
      if (!(await again.locator('button[aria-label^="Unmark "]').count())) await group2.click();
      await again.locator('button[aria-label^="Unmark "]').first().click();
      await page.waitForTimeout(250);
      const cart2 = await cartTotal(page);
      expect(cart2).toBeLessThan(cart);
      kit = await toMoney(page);
      if (cart2 > 0) { await openPath(kit); await expect(kit.locator('[data-step="spent"]')).toContainText(usd(cart2) + ' so far'); }
      else { await openPath(kit); await expect(kit.locator('[data-step="spent"]')).toContainText('Nothing yet'); }
    });

    // THE OWNER'S SECOND REPRO (12/2/2026): the old sheet read "Your budget's
    // set — nothing priced yet", "$0 expected" and "Room left $300" while the
    // list priced $85 ($80 bought, $5 to buy). Ruling: expected reads the list,
    // spent reads what's bought, room left is budget − expected and says est.,
    // and "How we got this" names the list. Both money surfaces agree.
    test('a priced, partly bought list: Money’s expected, spent and room left match it', async ({ page }) => {
      await boot(page, vp, { ...PLAN, foodChoices: { food_style: 'Cook/grill yourself' } });
      await page.keyboard.press('Escape');
      await openSectionByName(page, /The spread|Food/, { settle: 700 });
      await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
      const sheet = page.locator('.sheet[role="dialog"]').last();
      const group = sheet.getByRole('button', { name: /^Food \d+ of \d+ bought/ });
      if (await group.count()) await group.click();
      const marks = sheet.locator('button[aria-label^="Mark "][aria-label$=" bought"]');
      for (let i = 0; i < 2; i++) { await marks.first().click(); await page.waitForTimeout(250); }
      await payNext(sheet, 9); await page.waitForTimeout(250);
      const bought = await cartTotal(page);
      expect(bought).toBeGreaterThan(0);
      const listed = await barListed(page);
      const room = 300 - listed;
      const kit = await toMoney(page);
      // The part page.
      // The lead names what the headline is measured on (budget audit class D, 12/5/2026).
      await expect(kit.locator('[data-part-lead]')).toContainText(usd(listed) + ' expected against your $300 budget');
      await expect(kit).toContainText(room >= 0 ? 'Room left in your budget (est.)' : 'Expected over by (est.)');
      await expect(kit).toContainText(usd(Math.abs(room)));
      await expect(kit.locator('[data-parts="costs"], [data-part-rows="costs"]').first()).toContainText('From your shopping list');
      await openPath(kit);
      await expect(kit.locator('[data-step="cost"]')).toContainText(usd(listed));
      await expect(kit.locator('[data-step="spent"]')).toContainText(usd(bought) + ' so far');
      // The old sheet, through "How we got this".
      await kit.locator('[data-how]').click();
      const old = page.locator('.sheet[role="dialog"]').last();
      await expect(old).not.toContainText('nothing priced yet');
      // One sentence whose parts add up, to the cent (budget audit D, E).
      await expect(old).toContainText(usd(listed) + ' expected: ' + usd(bought) + ' spent');
      await expect(old).not.toContainText('spoken for');
      await expect(old).toContainText('From your shopping list');
    });

    // THE OWNER (12/2/2026): "Allow entering paid without the extra click on the
    // food and beverage or shopping list screen." A bought row carries its own
    // Paid field; no opening the row first. A typed amount is what she paid.
    test('a bought row takes what was paid right on the row, and spent reads it', async ({ page }) => {
      await boot(page, vp, { ...PLAN, foodChoices: { food_style: 'Cook/grill yourself' } });
      await page.keyboard.press('Escape');
      await openSectionByName(page, /The spread|Food/, { settle: 700 });
      await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
      const sheet = page.locator('.sheet[role="dialog"]').last();
      const group = sheet.getByRole('button', { name: /^Food \d+ of \d+ bought/ });
      if (await group.count()) await group.click();
      const mark = sheet.locator('button[aria-label^="Mark "][aria-label$=" bought"]').first();
      const name = (await mark.getAttribute('aria-label')).replace(/^Mark /, '').replace(/ bought$/, '');
      // Not bought: no paid field on the row.
      await expect(sheet.getByLabel('What you paid for ' + name, { exact: true })).toHaveCount(0);
      await mark.click();
      // Bought: the field is on the row, with no row opened.
      const paid = sheet.getByLabel('What you paid for ' + name, { exact: true });
      await expect(paid).toBeVisible();
      await expect(sheet.locator('[data-food-open]')).toHaveCount(0);
      const box = await paid.boundingBox();
      expect(box.height).toBeGreaterThanOrEqual(44);
      await paid.fill('24');
      await paid.press('Enter');
      await expect.poll(() => page.evaluate((n) => {
        const ev = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0];
        const id = Object.keys(ev.foodGot || {}).find((k) => ev.foodGot[k]);
        return id ? [ev.foodLocked && ev.foodLocked[id], ev.foodReal && ev.foodReal[id]] : null;
      })).toEqual([24, true]);
      // The row says it was paid, and Money counts it as the host's own figure.
      await expect(sheet.locator('.frow.got').first()).toContainText('$24');
      // THE OWNER (12/2/2026): "the original ask was to allow host to input true
      // cost without the extra click of those lines." The field stays on the row
      // with what she paid in it, and a correction is typed right there.
      const again = sheet.getByLabel('What you paid for ' + name, { exact: true });
      await expect(again).toBeVisible();
      await expect(again).toHaveValue('24');
      await again.fill('26');
      await again.press('Enter');
      await expect.poll(() => page.evaluate(() => {
        const ev = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0];
        const id = Object.keys(ev.foodGot || {}).find((k) => ev.foodGot[k]);
        return ev.foodLocked[id];
      })).toBe(26);
      await expect(sheet.locator('[data-food-open]')).toHaveCount(0);
      // Opened anyway, its own box holds the amount, and the estimate buttons
      // give way to one way to clear it.
      await sheet.getByRole('button', { name: 'Open ' + name, exact: true }).click();
      const open = sheet.locator('[data-food-open]');
      await expect(open.locator('.fo-paid')).toHaveValue('26');
      await expect(open.getByRole('button', { name: /^Low end/ })).toHaveCount(0);
      await expect(open.getByRole('button', { name: /^High end/ })).toHaveCount(0);
      await expect(open.getByRole('button', { name: 'Clear what I paid' })).toBeVisible();
      // Closed: in place, its name bar's close; on an iPad's three panes the
      // detail pane has no close, and its selected row closes it (12/4/2026).
      await sheet.getByRole('button', { name: 'Close ' + name, exact: true }).first().click();
      await expect(sheet.locator('[data-food-open]')).toHaveCount(0);
      const kit = await toMoney(page);
      await spentReads(kit, '$26');
      await expect(kit.locator('[data-step="spent"]')).not.toContainText('est.');
    });

    // A PART PRICED WITH ITS DISH never reads "$0–$0" (owner's list, 12/2/2026):
    // bottled water and juice ride the soft drinks' price, and the row says so.
    test('a line priced with its dish says “with the soft drinks”, never $0–$0', async ({ page }) => {
      await boot(page, vp, { ...PLAN, guestEstimate: 12, guestCountSource: 'host', foodChoices: { food_style: 'Cook/grill yourself' } });
      await page.keyboard.press('Escape');
      await openSectionByName(page, /The spread|Food/, { settle: 700 });
      await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
      const sheet = page.locator('.sheet[role="dialog"]').last();
      const drinks = sheet.getByRole('button', { name: /^Drinks \d+ of \d+ bought/ });
      if (await drinks.count()) await drinks.click();
      for (const nm of ['Bottled water', 'Juice']) {
        const row = sheet.locator('.frow.food-row').filter({ has: page.locator('.f-name', { hasText: nm }) }).first();
        await expect(row).toBeVisible();
        await expect(row.locator('.f-price')).not.toContainText('$0');
        await expect(row.locator('.f-price')).toContainText('with the soft drinks');
        // Ticked, it takes no Paid field of its own: its price is the soft drinks'.
        await row.locator('button[aria-label^="Mark "]').click();
        await expect(sheet.getByLabel('What you paid for ' + nm, { exact: true })).toHaveCount(0);
      }
      await expect(sheet).not.toContainText('$0–$0');
    });

    // THE BAR'S LEFT IS THE HEADLINE'S (budget audit class A, owner-approved
    // 12/5/2026): "$300 of $300 not yet spoken for" and then "not yet spent or
    // booked" were each a left of their own beside a room-left headline. Left is
    // the budget less what the plan is expected to cost, on the bar too.
    test('the old sheet’s bar: left is budget − expected, the headline’s figure', async ({ page }) => {
      await boot(page, vp, { ...PLAN, foodChoices: { food_style: 'Cook/grill yourself' } });
      await page.keyboard.press('Escape');
      await openSectionByName(page, /The spread|Food/, { settle: 700 });
      await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
      const sheet = page.locator('.sheet[role="dialog"]').last();
      const group = sheet.getByRole('button', { name: /^Food \d+ of \d+ bought/ });
      if (await group.count()) await group.click();
      await sheet.locator('button[aria-label^="Mark "][aria-label$=" bought"]').first().click();
      await page.waitForTimeout(250);
      await payNext(sheet, 9); await page.waitForTimeout(250);   // a tick alone is not money paid
      const spent = await cartTotal(page);
      expect(spent).toBeGreaterThan(0);
      const listed = await barListed(page);
      const kit = await toMoney(page);
      await kit.locator('[data-how]').click();
      const old = page.locator('.sheet[role="dialog"]').last();
      const cap = old.locator('.mbar-cap');
      const left = 300 - listed;
      await expect(cap).toHaveText(left >= 0 ? usd(left) + ' left' : 'your budget $300 is the line');
      await expect(old.locator('.mbar-key')).toContainText(usd(spent) + ' spent');
      await expect(old).not.toContainText('spoken for');
      await expect(old).not.toContainText('not yet spent or booked');
    });

    // THE RECORD PAYMENT FORM (owner, 1194, 12/2/2026): "Payment / amount"
    // split across lines and the fields misaligned. Each label sits on its own
    // line directly over its field, every field starts at one left edge, and
    // the buttons share their own row.
    test('the Record payment form: each label over its field, one left edge', async ({ page }) => {
      const kit = await boot(page, vp, PLAN);
      await kit.locator('[data-part-action]').click();
      const form = page.locator('.sheet[role="dialog"]').last().locator('form').filter({ has: page.getByLabel('Payment amount') });
      await expect(form).toBeVisible();
      const geo = await form.evaluate((f) => [...f.querySelectorAll('label')].map((l) => {
        const c = l.querySelector('input, select');
        const lb = l.getBoundingClientRect(); const cb = c.getBoundingClientRect();
        const r = document.createRange(); r.selectNodeContents(l.firstChild); const tb = r.getBoundingClientRect();
        return { text: l.firstChild.textContent, textLeft: tb.left, textBottom: tb.bottom, textLines: Math.round(tb.height / parseFloat(getComputedStyle(l).lineHeight || '20')), ctrlLeft: cb.left, ctrlTop: cb.top, labelLeft: lb.left };
      }));
      expect(geo.length).toBeGreaterThanOrEqual(2);
      const left = geo[0].ctrlLeft;
      for (const g of geo) {
        expect(g.textBottom).toBeLessThanOrEqual(g.ctrlTop + 1);      // the words are above the field
        expect(Math.abs(g.textLeft - g.ctrlLeft)).toBeLessThanOrEqual(1); // and start where it starts
        expect(Math.abs(g.ctrlLeft - left)).toBeLessThanOrEqual(1);       // every field on one edge
      }
      const btns = await form.locator('button').evaluateAll((bs) => bs.map((b) => b.getBoundingClientRect().top));
      expect(Math.abs(btns[0] - btns[1])).toBeLessThanOrEqual(1);
      expect(btns[0]).toBeGreaterThan(Math.max(...geo.map((g) => g.ctrlTop)));
    });

    // THE LIST SAYS WHAT BOUGHT MEANS (owner, 12/2/2026, "look at all 3"):
    // a bought line with no amount reads as an estimate, not a green price; the bar
    // splits what she paid from what is still estimated and counts what has no price
    // (ruling 1, 12/16/2026: "$52 paid · about $59 still estimated", "3 prices to add"), never
    // "in the cart"; and a tag that sits on every line of a group is dropped there.
    test('bought rows read est., the bar says paid / still estimated / prices to add, and every-line tags go', async ({ page }) => {
      await boot(page, vp, { ...PLAN, guestEstimate: 12, guestCountSource: 'host', foodChoices: { food_style: 'Cook/grill yourself' } });
      await page.keyboard.press('Escape');
      await openSectionByName(page, /The spread|Food/, { settle: 700 });
      await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
      const sheet = page.locator('.sheet[role="dialog"]').last();
      for (const g of ['Food', 'Drinks', 'Supplies']) {
        const b = sheet.getByRole('button', { name: new RegExp('^' + g + ' \\d+ of \\d+ bought') });
        if (await b.count() && !(await b.evaluate((e) => e.closest('.fgroup').classList.contains('open')))) await b.click();
      }
      const bar = page.locator('.ftotal-r');
      await expect(bar).toHaveText(/^about \$[\d,]+ still estimated$/);
      const before = await barListed(page);
      const row = (nm) => sheet.locator('.frow.food-row').filter({ has: page.locator('.f-name', { hasText: nm }) }).first();
      // Bought, no amount: "$X est." and "bought", never the green range
      // (the figure first, as every row prints it: budget audit J, 12/5/2026).
      await row('Chips').locator('button[aria-label="Mark Chips bought"]').click();
      await expect(row('Chips').locator('.f-price')).toContainText(/^\$\d+ est\.\s*bought$/);
      // Bought with no price: still estimated money, and one price to add.
      await expect(bar).toHaveText(/^about \$[\d,]+ still estimated\s*1 price to add$/);
      expect(await barListed(page)).toBe(before);
      // Paid: the bar says paid.
      const paid = sheet.getByLabel('What you paid for Chips', { exact: true });
      await paid.fill('9'); await paid.press('Enter');
      await expect(bar).toHaveText(/^\$9 paid · about \$[\d,]+ still estimated$/);
      // Part paid: a second tick with no price is counted, not spent.
      await row('Salad').locator('button[aria-label="Mark Salad bought"]').click();
      await expect(bar).toHaveText(/^\$9 paid · about \$[\d,]+ still estimated\s*1 price to add$/);
      await expect(sheet).not.toContainText('in the cart');
      // Every supply line is essential by construction, so the tag says nothing there.
      const supplies = sheet.locator('.fgroup').filter({ has: page.locator('.fg-label', { hasText: /^Supplies/ }) });
      await expect(supplies.locator('.frow.food-row').first()).toBeVisible();
      await expect(supplies.locator('[data-word="ess"]')).toHaveCount(0);
      // Where it distinguishes lines, it stays: Soft drinks is, Beer / wine isn't.
      await expect(row('Soft drinks').locator('[data-word="ess"]')).toHaveCount(1);
      await expect(row('Beer / wine').locator('[data-word="ess"]')).toHaveCount(0);
    });

    // Owner 12/25/2026 (money option A): no figure, no cost row; the open “Nothing yet” row is what's spent.
    test('nothing priced yet: no cost row, and nothing done beside “Nothing yet”', async ({ page }) => {
      const kit = await boot(page, vp, PLAN);
      await openPath(kit);
      await expect(kit.locator('[data-step="budget"]')).toBeVisible();
      await expect(kit.locator('[data-step="cost"]')).toHaveCount(0);
      await expect(kit.locator('[data-step="owed"]')).toHaveCount(0);
      const spent = kit.locator('[data-step="spent"]');
      await expect(spent).toContainText('Nothing yet');
      await expect(spent).not.toHaveAttribute('data-state', 'done');
      await expect(kit.locator('[data-part-action]')).toHaveText('Log a payment');
    });

    test('Log a payment records and moves what’s spent', async ({ page }) => {
      const kit = await boot(page, vp, PLAN);
      await spentReads(kit, '$0');
      await kit.locator('[data-part-action]').click();
      const sheet = page.locator('.sheet[role="dialog"]').last();
      // Category is a pick now (a phone shows no list for a datalist); a new one is typed under "New category…".
      await sheet.getByLabel('Payment category').selectOption({ label: 'New category…' });
      await sheet.getByLabel('New category').fill('Cake');
      await sheet.getByLabel('Payment amount').fill('40');
      await sheet.getByRole('button', { name: 'Record payment' }).click();
      await backToPage(page, kit);
      await spentReads(kit, '$40');
      await openPath(kit);
      await expect(kit.locator('[data-step="spent"]')).toContainText('$40 so far');
      await expect(kit.locator('[data-step="spent"]')).toHaveAttribute('data-state', 'done');
    });

    test('a vendor set to “Deposit paid” counts the deposit as spent', async ({ page }) => {
      const kit = await boot(page, vp, { ...PLAN, vendors: [DJ] });
      await spentReads(kit, '$0');
      await kit.getByRole('button', { name: 'More' }).click();
      await page.locator('[data-more] [data-row="vendors"]').click();
      const sheet = page.locator('.sheet[role="dialog"]').last();
      await sheet.locator('[data-vaction="booking"]').first().click();
      await sheet.getByRole('button', { name: /^Deposit paid — / }).click();
      await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].vendors[0].depositPaid)).toBe(true);
      // The deposit is in, so the chip that asks for it is gone.
      await expect(sheet.getByRole('button', { name: 'Mark deposit paid' })).toHaveCount(0);
      await backToPage(page, kit);
      await spentReads(kit, '$50');
      await openPath(kit);
      await expect(kit.locator('[data-step="spent"]')).toContainText('$50 so far');
      await expect(kit.locator('[data-step="owed"]')).toContainText('$150');
    });

    test('a shopping line bought at the host’s own price is spent without a headcount', async ({ page }) => {
      // A line the host added with its own price, checked off as bought.
      const kit = await boot(page, vp, { ...PLAN, foodAdd: [{ id: 'add-cake', name: 'Bakery cake', cost: 18 }], foodGot: { 'add-cake': true } });
      await spentReads(kit, '$18');
      await openPath(kit);
      await expect(kit.locator('[data-step="spent"]')).toContainText('$18 so far');
    });
  });
}
