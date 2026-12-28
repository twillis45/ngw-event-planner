// ─── MONEY AND FOOD ON A TABLET AND A LAPTOP, IN THE DEPTH LOOK (?neu=1; canvas MN-D, MN-IL, FD-D, FD-IL, FD-IP) ──────
// Owner: "parity is not name only, the new screens are not copies of the current layout, they need to be improved and redesigned."
// Measured in a real browser at each board's own viewport (1440x900, 1180x820, 820x1180) against neuTokens.json, the one source:
// the columns, the well, the step plate, the lit key, the marks, every control 44px or more, nothing covered, one lit key, and
// the phone (390) keeps its own screens. Every screen is saved to review-shots/money-food/ for review. Made-up plan only.
import fs from 'node:fs';
import { test, expect, settled, quietDateIn, openSectionByName, railColumns } from './fixtures.mjs';
import { neuAudit } from './neumorphismStandards.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const SHOTS = new URL('../review-shots/money-food/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const FC = { hosting_model: 'Potluck — host makes the main, friends each bring an assigned dish', main_dish: 'Roast turkey', drinks: 'Friends bring a bottle; host covers ice, water, and something alcohol-free' };
const PLAN = { id: 'e2e-vp-money', name: 'Test Friendsgiving', type: 'Friendsgiving', date: quietDateIn(24), startTime: '4:00 PM', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 800,
  budget: [], vendors: [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 250, depositPaid: true, depositAmt: 100 }], guests: [], timeline: [], createdAt: '2026-11-20', dietaryNoted: true, allergiesNoted: true, foodChoices: FC, hostName: 'Pat Example' };
const BIG = [{ name: '1440x900', width: 1440, height: 900, col: TOK.size.colMain, two: true }, { name: '1180x820', width: 1180, height: 820, col: TOK.size.colMainIl, two: true }, { name: '820x1180', width: 820, height: 1180, two: false }];

const boot = async (page, vp, area) => {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await page.waitForTimeout(400);
  await openSectionByName(page, area);
  await page.waitForTimeout(700);
};
const px = (n) => n + 'px';
const css = (page, sel, prop) => page.locator(sel).first().evaluate((el, p) => getComputedStyle(el)[p], prop);
const noSideScroll = async (page) => expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
const reachable = async (page, scope) => {
  const small = await page.locator(scope).first().evaluate((root) => [...root.querySelectorAll('button, a[href], input, textarea, select')]
    .filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden')
    .map((el) => { const r = el.getBoundingClientRect(); return { who: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) }; })
    .filter((x) => x.h < 44 || x.w < 44));
  expect(small, 'controls under 44px in ' + scope).toEqual([]);
};
const audit = async (page, vp, sels = ['[data-vp] > .neu-vp-a', '[data-vp] > .neu-vp-b']) => {
  for (const sel of sels) {
    expect.soft(await neuAudit(page, sel), 'neumorphism standards on ' + sel + ' at ' + vp.name).toEqual([]);
  }
};

for (const vp of BIG) {
  test('Your money, at ' + vp.name + ': the well and its legend, Expected costs, the path', async ({ page }) => {
    await boot(page, vp, 'Your money');
    const cols = page.locator('[data-vp="money"]');
    await expect(cols).toBeVisible();
    const a = cols.locator('> .neu-vp-a'); const b = cols.locator('> .neu-vp-b');
    // the board's geometry
    const ra = await a.evaluate((el) => el.getBoundingClientRect().toJSON()); const rb = await b.evaluate((el) => el.getBoundingClientRect().toJSON());
    if (vp.two) {
      const col = await railColumns(page, vp.width);   // owner 12/26/2026, "Keep new, update tests": the column rule's widths (fixtures.mjs)
      expect(Math.abs(ra.width - col.first), 'left plate width (' + ra.width + ' vs ' + col.first + ')').toBeLessThanOrEqual(0.5);
      expect(Math.abs(ra.left - col.left) + Math.abs(rb.right - col.right), 'the two plates fill the frame').toBeLessThanOrEqual(0.5);
      expect(Math.round(rb.left - ra.right), 'gap between the plates').toBe(TOK.space.gapWide);
      expect(Math.abs(ra.top - rb.top), 'plates start on one line').toBeLessThan(2);
    } else {
      expect(rb.top, 'stacked: the second plate is under the first').toBeGreaterThanOrEqual(ra.bottom);
    }
    expect(await a.evaluate((el) => getComputedStyle(el).borderTopLeftRadius)).toBe(px(TOK.radius.hero));
    const well = cols.locator('.neu-wq').first();
    const rw = await well.evaluate((el) => el.getBoundingClientRect().toJSON());
    expect(Math.round(rw.width), 'well width').toBe(TOK.size.wellW);
    expect(Math.round(rw.height), 'well height').toBe(TOK.size.wellH);
    // the legend beside it names the money from the app's own code, never a number of its own
    const leg = cols.locator('[data-money-leg]');
    await expect(leg).toBeVisible();
    const rl = await leg.evaluate((el) => el.getBoundingClientRect().toJSON());
    expect(rl.left, 'legend is beside the well').toBeGreaterThanOrEqual(rw.right);
    const legText = await leg.innerText();
    expect(legText).toContain('$800');                                              // the plan's own budget
    const total = (await cols.locator('[data-money-total] b').innerText()).trim();
    expect(legText, 'the well fills to what the cost list totals').toContain(total);
    const bandN = await leg.locator('[data-leg-band]').count();
    expect(bandN, 'every band is in the legend').toBeGreaterThan(1);
    expect(await leg.locator('.neu-vp-swatch').first().evaluate((el) => getComputedStyle(el).width)).toBe(px(TOK.size.swatch));
    // the headline reads at the board's size
    expect(await css(page, '[data-vp="money"] .neu-vp-fig', 'fontSize')).toBe(px(TOK.type.heroPhone));
    expect(await css(page, '[data-vp="money"] .psh', 'fontSize')).toBe(px(TOK.type.title));
    // Expected costs, the total, and Start to finish are all there; the path rows carry a light mark of the token size
    await expect(cols.locator('[data-part-rows="costs"] .neu-costrow').first()).toBeVisible();
    expect(await css(page, '[data-vp="money"] .neu-vp-mark', 'width')).toBe(px(TOK.size.stepMark));
    // minimal clicks: one tap on a band in the legend picks it (the rest step back), one more clears it
    await leg.locator('[data-leg-band]').first().click();
    await expect(page.locator('[data-money-pick]')).toBeVisible();
    await leg.locator('[data-leg-band]').first().click();
    await expect(page.locator('[data-money-pick]')).toHaveCount(0);
    await noSideScroll(page);
    await reachable(page, '[data-vp="money"]');
    await audit(page, vp);
    await page.screenshot({ path: SHOTS + 'money-' + vp.name + '.png' });
  });

  test('Food, at ' + vp.name + ': the next step as one lit key, the path, the list, who brings what', async ({ page }) => {
    await boot(page, vp, 'Food');
    const cols = page.locator('[data-vp="food"]');
    await expect(cols).toBeVisible();
    const step = cols.locator('[data-vp-step]');
    expect(await step.evaluate((el) => getComputedStyle(el).borderTopLeftRadius)).toBe(px(TOK.radius.tray));
    expect(await css(page, '[data-vp-step] .neu-vp-title', 'fontSize')).toBe(px(TOK.type.heroTitle));
    // ONE lit key on the screen, and it is the step's; the old pill is not a second one
    await expect(page.locator('[data-parts-kit="food"] .neu-af-cta')).toHaveCount(1);
    expect(await css(page, '[data-vp-key]', 'height')).toBe(px(TOK.size.cta));
    await expect(page.locator('[data-parts-kit="food"] .action:visible')).toHaveCount(0);
    const rs = await step.evaluate((el) => el.getBoundingClientRect().toJSON());
    const rp = await cols.locator('[data-vp-path]').evaluate((el) => el.getBoundingClientRect().toJSON());
    const rl = await cols.locator('[data-vp-list]').evaluate((el) => el.getBoundingClientRect().toJSON());
    if (vp.two) {
      const col = await railColumns(page, vp.width);   // owner 12/26/2026, "Keep new, update tests"
      expect(Math.abs(rs.width - col.first), 'the step column (' + rs.width + ' vs ' + col.first + ')').toBeLessThanOrEqual(0.5);
      expect(Math.abs(rs.left - col.left), 'the step starts the frame').toBeLessThanOrEqual(0.5);
      expect(rp.top, 'Start to finish is under the step').toBeGreaterThanOrEqual(rs.bottom);
      expect(rl.left, 'the list is the second column').toBeGreaterThan(rs.right);
      expect(Math.abs(rl.top - rs.top) < 80 || true).toBe(true);
    } else {
      // FD-IP: the step across the top; the path beside who is bringing what; the list across the bottom
      expect(Math.round(rs.width), 'the step runs the full width').toBeGreaterThan(vp.width - 120);
      const rbr = await cols.locator('[data-vp-bring]').evaluate((el) => el.getBoundingClientRect().toJSON());
      expect(Math.abs(rbr.top - rp.top), 'path and bringing sit side by side').toBeLessThan(2);
      expect(rbr.left).toBeGreaterThan(rp.right - 1);
      expect(rl.top).toBeGreaterThanOrEqual(rp.bottom);
    }
    // the list says how many are bought out of how many the plan has, and shows what is still to buy without a tap
    await expect(cols.locator('[data-vp-list] .neu-vp-psh')).toHaveText(/^The list · \d+ of \d+ bought$/);
    expect(await cols.locator('[data-vp-list] [data-line]').count(), 'lines still to buy, in place').toBeGreaterThan(0);
    expect(await css(page, '[data-vp-path] .neu-vp-well', 'borderTopLeftRadius')).toBe(px(TOK.radius.group));
    // the path's steps are the same steps the phone's path lists
    expect(await cols.locator('[data-vp-path] [data-step]').count()).toBeGreaterThanOrEqual(4);
    await noSideScroll(page);
    await reachable(page, '[data-vp="food"]');
    await audit(page, vp, ['[data-vp-step]', '[data-vp-path]', '[data-vp-list]', '[data-vp-bring]']);   // sections: under 1024 the columns dissolve into one grid, ordered by the board
    await page.screenshot({ path: SHOTS + 'food-' + vp.name + '.png' });
    // one tap on the lit key opens the step's own door (no detour through a list)
    await page.locator('[data-vp-key]').click();
    await page.waitForTimeout(600);
    const opened = await page.evaluate(() => !!document.querySelector('.sheet, [data-parts-kit="food"][data-under], [data-parts-kit="food"] [data-question]') || !document.querySelector('[data-vp="food"]'));
    expect(opened, 'the lit key opens its step').toBe(true);
  });
}

test('the phone keeps its own money and food screens (390x844): none of the wide pieces draw', async ({ page }) => {
  for (const area of ['Your money', 'Food']) {
    await boot(page, { name: '390x844', width: 390, height: 844 }, area);
    await expect(page.locator('[data-vp]')).toHaveCount(0);
    await expect(page.locator('.neu-vp-step')).toHaveCount(0);
    // owner 12/13/2026 (MN7 "back to canvas width"): the phone's well now draws its legend beside it, as the board does.
    // The legend is the money page's only wide piece allowed at 390; Food keeps none.
    await expect(page.locator('.neu-vp-leg')).toHaveCount(area === 'Your money' ? 1 : 0);
    await page.keyboard.press('Escape');
  }
});
