// ─── A NEEDED PASS CLOSES ITS ROW (owner 1/2/2027: "Yes", the Pass mockup; "No pass tile?", "give attention to pass like we did elsewhere") ───
// On an event that needs the One-Event Pass, the Pass is a wide tile in every drawing of the one plan list (planDoors.js): it says its name,
// "$39 · Needs you" and what it covers, closes its row (no empty cell beside it), wears the amber light and stays in view while More is closed.
// Held: an ordinary key with the green check. Free: no mark. More/Fewer is a text link. The main screen's pass line holds the tap floor.
// On the passgate bundle (the only one with billing live); made-up plan only.
import fs from 'node:fs';
import { test, expect, settled, dateIn, unfoldYourPlanMore } from './fixtures.mjs';
import { previewUrl } from '../deployBase.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const API = 'https://passgate-mock.invalid';
const SHOTS = new URL('../review-shots/pass-tile/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const ev = (over) => ({ id: 'cust-pass-tile', name: 'Lake House Weekend', type: 'Birthday Party', createdAt: '2026-12-01', date: dateIn(60),
  guestEstimate: 12, guestMode: 'count', guestCountSource: 'host', budget: [], vendors: [], guests: [], timeline: [], ...over });
const NEEDED = ev({ isDestination: true, passRequired: true, passReasons: ['destination'] });
const FREE = ev({ passRequired: false, passReasons: [] });
const SIZES = [[360, 780], [390, 844], [820, 1180], [1194, 834], [1440, 900], [1920, 1080], [2560, 1440], [3440, 1440]];
const BOARD = '.board[data-shell-view="plan"]';
const PASS = BOARD + ' .yp-row[data-yp-section="pass"]';
/** The phone's and upright iPad's More / Fewer control, by its words. */
const moreControl = (page) => page.locator(BOARD).getByRole('button', { name: /^(More|Fewer)\b/ });

const open = async (browser, event, [w, h], { theme = 'dark', held = false, neu = true } = {}) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 1024, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); },
  held ? { ...event, passPurchased: true } : event);
  await page.route(API + '/**', (r) => r.fulfill({ json: {} }));
  await page.route(API + '/api/capabilities', (r) => r.fulfill({ json: { stripe_configured: true, stripe_can_honour_purchases: true } }));
  await page.route(API + '/api/stripe/pass**', (r) => r.fulfill({ json: held
    ? { event_id: event.id, held: true, sku: 'one-event-pass', amount_cents: 3900, currency: 'usd' } : { event_id: event.id, held: false } }));
  await page.goto(previewUrl(Number(process.env.PW_PASSGATE_PORT || 5266)) + '?noanalytics=1&theme=' + theme + (neu ? '&neu=1' : ''));
  await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await expect(page.locator('[data-neu-calm]')).toHaveCount(0); }
  return { ctx, page };
};
const toPlan = async (page) => {
  const menu = page.locator('[data-shell-menu]:visible');
  if (await menu.count() && (await menu.first().getAttribute('aria-expanded')) !== 'true') await menu.first().click();
  await page.locator('[data-shell-place="plan"]:visible, [data-shell-tab="plan"]:visible').first().click();
  await expect(page.locator(BOARD + ' .yp-row').first()).toBeVisible();
  await settled(page);
};
/** The grid row the wide tile stands on: how far it is from filling its grid, and the words inside that are cut. */
const row = (tile) => tile.evaluate((el) => {
  const grid = el.parentElement; const g = grid.getBoundingClientRect(); const cs = getComputedStyle(grid);
  const left = g.left + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth); const right = g.right - parseFloat(cs.paddingRight) - parseFloat(cs.borderRightWidth);
  const r = el.getBoundingClientRect(); const mid = r.top + r.height / 2;
  const on = [...grid.children].map((c) => c.getBoundingClientRect()).filter((b) => b.width > 2 && b.top < mid && b.bottom > mid).sort((a, b) => a.left - b.left);
  const holes = [on[0].left - left, right - on[on.length - 1].right, ...on.slice(1).map((b, i) => b.left - on[i].right - parseFloat(cs.columnGap))];
  const shown = [...el.querySelectorAll('b, span')].filter((t) => /neu-pass-/.test(t.className) && t.getClientRects().length);
  const cut = shown.filter((t) => { const b = t.getBoundingClientRect(); return t.scrollWidth > t.clientWidth + 1 || b.left < r.left - 0.5 || b.right > r.right + 0.5 || b.top < r.top - 0.5 || b.bottom > r.bottom + 0.5; }).map((t) => t.textContent);
  return { hole: Math.max(...holes.map(Math.abs)), cut, w: r.width, h: r.height, text: shown.map((t) => t.textContent).join(' | '), beside: on.length - 1 };
});
const checkWide = async (tile, where) => {
  await tile.scrollIntoViewIfNeeded();
  const m = await row(tile);
  expect(m.hole, where + ': an empty cell beside the Pass').toBeLessThanOrEqual(1);
  expect(m.cut, where + ': words cut').toEqual([]);
  expect(m.text, where).toMatch(/^One-Event Pass \| \$39 · Needs you \| (It covers where everyone stays, getting here, getting around, and every vendor brief\.|Stays, travel, and every vendor brief\.)$/);
  expect(Math.min(m.w, m.h), where + ': under the tap floor').toBeGreaterThanOrEqual(TOK.size.tapMin);
  await expect(tile.locator('[data-yp-state="now"]'), where + ': the Needs you state').toHaveCount(1);
};

for (const vp of SIZES) for (const theme of ['dark', 'light']) {
  test(`needed pass ${vp[0]}x${vp[1]} ${theme}: a wide tile that closes its row, on the page and in the sidebar`, async ({ browser }) => {
    const { ctx, page } = await open(browser, NEEDED, vp, { theme });
    const tag = `${SHOTS}depth-${vp[0]}x${vp[1]}-${theme}`;
    const line = page.locator('.pass-status-needed:visible');
    await expect(line).toHaveCount(1);
    expect((await line.boundingBox()).height, 'the main screen’s pass line').toBeGreaterThanOrEqual(TOK.size.tapMin);
    await page.screenshot({ path: tag + '-next.png' });
    // The sidebar draws the list on Next step (beside Your plan its keys stand aside, so it is read before going there).
    const rail = page.locator('.srail .srail-pass[data-pass-wide]');
    if (vp[0] >= 1024) {
      await checkWide(rail, 'the sidebar');
      await expect(page.locator('.srail [data-plan-legend-state="now"]'), 'the sidebar key explains the amber light').toHaveCount(1);
      await rail.scrollIntoViewIfNeeded();
      await page.screenshot({ path: tag + '-sidebar.png' });
    }
    await toPlan(page);
    const pass = page.locator(PASS);
    const more = moreControl(page);
    if (await more.count()) {
      await expect(pass, 'More closed: the needed Pass stays in view').toBeVisible();
      await checkWide(pass, 'More closed');
      await page.screenshot({ path: tag + '-plan-closed.png' });
      const link = await more.evaluate((e) => { const b = e.getBoundingClientRect(); const s = getComputedStyle(e); return { w: b.width, h: b.height, shadow: s.boxShadow, tile: e.classList.contains('yp-row') }; });
      expect(Math.min(link.w, link.h), 'More: tap floor').toBeGreaterThanOrEqual(TOK.size.tapMin);
      expect([link.tile, link.shadow], 'More is a text link, not a tile').toEqual([false, 'none']);
      await expect(more).toHaveText('More');
      await more.click();
      await expect(more).toHaveText('Fewer');
    }
    await expect(pass).toHaveCount(1);
    await checkWide(pass, 'the page');
    await page.screenshot({ path: tag + '-plan.png' });
    await ctx.close();
  });
}

for (const vp of [[390, 844], [1440, 900]]) {
  test(`held pass ${vp[0]}: an ordinary key with the green check`, async ({ browser }) => {
    const { ctx, page } = await open(browser, NEEDED, vp, { held: true });
    await toPlan(page);
    const more = moreControl(page);
    if (await more.count()) await expect(page.locator(PASS), 'held: behind More like the rest').toHaveCount(0);
    await unfoldYourPlanMore(page);
    await expect(page.locator(PASS + ' [data-yp-state="done"]')).toHaveCount(1);
    await expect(page.locator('[data-pass-wide]')).toHaveCount(0);
    await page.locator(PASS).evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await page.screenshot({ path: `${SHOTS}depth-${vp[0]}-held.png` });
    await ctx.close();
  });
  test(`free event ${vp[0]}: the pass key wears no mark`, async ({ browser }) => {
    const { ctx, page } = await open(browser, FREE, vp);
    await toPlan(page);
    await unfoldYourPlanMore(page);
    await expect(page.locator(PASS)).toHaveCount(1);
    await expect(page.locator(PASS + ' [data-yp-state]')).toHaveCount(0);
    await expect(page.locator('[data-pass-wide]')).toHaveCount(0);
    await page.locator(PASS).evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await page.screenshot({ path: `${SHOTS}depth-${vp[0]}-free.png` });
    await ctx.close();
  });
}

test('the flat look: a needed pass is in view with More closed', async ({ browser }) => {
  const { ctx, page } = await open(browser, NEEDED, [390, 844], { neu: false });
  await toPlan(page);
  await expect(page.locator(PASS)).toBeVisible();
  await expect(page.locator(PASS)).toContainText('Needs you');
  await expect(moreControl(page)).toHaveAttribute('aria-expanded', 'false');
  await page.locator(PASS).evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await page.screenshot({ path: `${SHOTS}flat-390x844-dark-plan.png` });
  await ctx.close();
});
