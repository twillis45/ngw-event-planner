// ─── YOUR PLAN AT 1440x900 AND 1180x820 IS MASTER AND DETAIL (?neu=1; canvas YP1-D "master and detail, Money open", YP1-IL; owner 12/12/2026) ───
// "Some of desktop basic layout is a reskin. Look at menu and plan." / "for desktop you should be referencing the desktop renders in canvas."
// The keys are the master list; the right plate is the DETAIL OF THE OPEN SECTION (not navigation). The open section starts as the lit key
// (the one that needs the host now). Money's detail is the well plate. Every other section shows its own state, its next open step and ONE
// lit key that opens its full page. A second tap on the open key still opens the full page. The phone (390) is left as it was.
// Every size is read from neuTokens.json and measured in a real browser; each screen is saved to review-shots/desk-plan/ and read by eye too.
// Made-up plan only (@example.com).
import fs from 'node:fs';
import { test, expect, settled, dateIn } from './fixtures.mjs';
import { neuAudit } from './neumorphismStandards.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const SHOTS = new URL('../review-shots/desk-plan/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const EV = { id: 'e2e-desk-plan', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(4), startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  guests: Array.from({ length: 12 }, (_, i) => g(i, i < 7 ? 'Yes' : 'Pending')), vendors: [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 250, depositPaid: true, depositAmt: 100 }], timeline: [],
  budget: [{ id: 'food', category: 'Food', budgeted: 600, actual: 150 }, { id: 'music', category: 'Music', budgeted: 300, actual: 0 }, { id: 'decor', category: 'Decor', budgeted: 200, actual: 50 }, { id: 'rent', category: 'Rentals', budgeted: 250, actual: 0 }] };
const D = { name: '1440x900', width: 1440, height: 900, padX: TOK.space.stageX, padY: TOK.space.stageY, gap: TOK.space.stageGap, master: TOK.size.masterD };
const IL = { name: '1180x820', width: 1180, height: 820, padX: TOK.space.stageXIL, padY: TOK.space.stageXIL, gap: TOK.space.stageGapIL, master: TOK.size.masterIL };
const PHONE = { name: '390x844', width: 390, height: 844 };

const boot = async (page, vp) => {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  await expect(page.locator('[data-neu-calm-go]')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(1500);
  await expect(async () => { if (await page.locator('[data-neu-calm]').count()) await page.locator('[data-neu-calm-go]').click({ timeout: 2000 }); await expect(page.locator('[data-neu-calm]')).toHaveCount(0, { timeout: 2000 }); }).toPass({ timeout: 20_000 });
  await page.waitForTimeout(500);
};
const toPlan = async (page, vp) => {
  if (vp.width >= 1024) await page.locator('[data-shell-place="plan"]').click(); else await page.locator('[data-shell-tab="plan"]').click();
  await expect(page.locator('.board[data-shell-view="plan"] .yp-row').first()).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(500);
};
const rect = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom }; });
const css = (loc, prop) => loc.evaluate((el, p) => getComputedStyle(el)[p], prop);
const covered = (page, scope) => page.locator(scope).first().evaluate((root) => [...root.querySelectorAll('button, a[href]')].filter((el) => {
  const r = el.getBoundingClientRect(); return el.getClientRects().length && r.width > 0 && r.top >= 0 && r.bottom <= window.innerHeight;
}).filter((el) => { const r = el.getBoundingClientRect(); const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !(hit && (el === hit || el.contains(hit))); })
  .map((el) => (el.getAttribute('aria-label') || el.textContent || el.className).toString().trim().slice(0, 30)));
const small = (page, scope) => page.locator(scope).first().evaluate((root, tap) => [...root.querySelectorAll('button, a[href]')].filter((el) => el.getClientRects().length && !el.closest('[hidden]'))
  .map((el) => { const r = el.getBoundingClientRect(); return { who: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24), w: Math.round(r.width), h: Math.round(r.height) }; })
  .filter((c) => c.w > 1 && c.h > 1 && c.h < tap - 1), TOK.size.tap);
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
const keyOf = (loc) => loc.evaluate((el) => el.getAttribute('data-yp-section') || (el.getAttribute('data-yp-part') ? 'part:' + el.getAttribute('data-yp-part') : null));
const opened = (page) => page.evaluate(() => !!document.querySelector('.sheet, [data-sheet], .gk'));
// One tap on a key that is not open SELECTS it. Whichever key starts open depends on the plan, so to select `k` from any start, step off it first.
const select = async (page, k) => {
  const key = (x) => page.locator('.board[data-shell-view="plan"] .yp-row[data-yp-section="' + x + '"]');
  if (await key(k).getAttribute('data-yp-open') !== null) { const other = k === 'venue' ? 'guests' : 'venue'; await key(other).click(); await expect(plate(page)).toHaveAttribute('data-dp-open', other); }
  await key(k).click(); await expect(plate(page)).toHaveAttribute('data-dp-open', k);
};
const fits = (loc) => loc.evaluate((el) => el.scrollHeight <= el.clientHeight + 1);
const plate = (page) => page.locator('[data-dp-plate]');

for (const vp of [D, IL]) {
  test('Your plan at ' + vp.name + ': the lit key is open, and the right plate is its detail', async ({ page }) => {
    await boot(page, vp); await toPlan(page, vp);
    const board = page.locator('.board[data-shell-view="plan"]');
    await expect(plate(page)).toBeVisible();
    // it is the DETAIL: beside the keys, on the stage's top and foot, a raised plate, replacing the static Where you stand card
    const master = await rect(board.locator('.yp-head')), pr = await rect(plate(page));
    expect(Math.round(master.w), 'master width').toBe(vp.master);
    expect(Math.round(pr.x - (master.x + master.w)), 'the stage gap between the keys and the plate').toBe(vp.gap);
    expect(Math.round(pr.y), 'plate top = stage padding').toBe(vp.padY);
    expect(Math.round(vp.height - pr.bottom), 'plate foot = stage padding').toBe(vp.padY);
    expect(Math.round(vp.width - pr.right), 'plate ends at the stage padding').toBe(vp.padX);
    expect(await css(plate(page), 'borderTopLeftRadius')).toBe(TOK.radius.tray + 'px');
    expect(await css(plate(page), 'boxShadow')).not.toBe('none');
    await expect(board.locator('> .hero > .bento'), 'Where you stand is no longer the right pane').toBeHidden();
    // the open section is the lit key: ONE key is open, it is the one that needs the host, and the plate is about it
    const openKey = board.locator('.yp-row[data-yp-open]');
    expect(await openKey.count(), 'exactly one open key').toBe(1);
    const lit = board.locator('.yp-row:has(.yp-st.is-now), .yp-row[data-yp-next]').first();
    expect(await keyOf(openKey), 'the lit key starts open').toBe(await keyOf(lit));
    expect(await plate(page).getAttribute('data-dp-open'), 'the plate is the open key’s').toBe(await keyOf(openKey));
    await expect(openKey).toHaveAttribute('aria-pressed', 'true');
    // one lit key on the screen, and it is the plate's: it opens the full page
    expect(await page.locator('.neu-af-cta:visible').count(), 'one lit key per screen').toBe(1);
    const cta = plate(page).locator('[data-dp-key]');
    await expect(cta).toBeVisible();
    expect((await rect(cta)).h).toBeGreaterThanOrEqual(TOK.size.cta - 1);
    // measured, not looked at
    expect(await small(page, '[data-dp-plate]'), 'controls under 46px in the plate').toEqual([]);
    expect(await fits(plate(page)), 'the plate holds its content without scrolling, so its lit key is always in view').toBe(true);
    expect(await covered(page, '[data-dp-plate]'), 'nothing covers the plate').toEqual([]);
    expect(await covered(page, '.board[data-shell-view="plan"] .yp-g:first-of-type'), 'nothing covers the keys').toEqual([]);
    expect((await neuAudit(page, '[data-dp-plate]')).filter((v) => !v.startsWith('R2')), 'neumorphism standards on the plate').toEqual([]);
    expect(await noSideScroll(page)).toBe(true);
    await page.screenshot({ path: SHOTS + 'plan-' + vp.name + '-lit.png' });
  });

  test('Your plan at ' + vp.name + ': Money is the well plate, from the plan’s own figures', async ({ page }) => {
    await boot(page, vp); await toPlan(page, vp);
    await select(page, 'budget');
    expect(await page.evaluate(() => !!document.querySelector('.sheet, [data-sheet], .gk')), 'one tap selects, it does not navigate').toBe(false);
    await expect(page.locator('.board[data-shell-view="plan"] .yp-row[data-yp-open]')).toHaveAttribute('data-yp-section', 'budget');
    const well = plate(page).locator('[data-money-wq]');
    await expect(well).toBeVisible();
    const wr = await rect(well);
    expect(Math.round(wr.w), 'well width').toBe(TOK.size.wellW);
    expect(Math.round(wr.h), 'well height').toBe(TOK.size.wellH);
    await expect(plate(page).locator('[data-money-leg]')).toBeVisible();
    expect(await plate(page).locator('.neu-vp-band').count(), 'a legend row per band').toBeGreaterThan(1);
    await expect(plate(page).locator('[data-row="pay"]')).toBeVisible();
    await expect(plate(page).locator('[data-row="owed"]')).toBeVisible();
    // the figure is the page's own (moneyFigures), not typed here: it is a dollar amount
    await expect(plate(page).locator('[data-dp-fig]')).toHaveText(/^-?\$[\d,]+/);
    expect(await small(page, '[data-dp-plate]'), 'controls under 46px in the plate').toEqual([]);
    expect(await fits(plate(page)), 'Money’s plate holds the well, the legend and both rows without scrolling').toBe(true);
    expect(await covered(page, '[data-dp-plate]'), 'nothing covers the plate').toEqual([]);
    expect((await neuAudit(page, '[data-dp-plate]')).filter((v) => !v.startsWith('R2')), 'neumorphism standards on the Money plate').toEqual([]);
    expect(await page.locator('.neu-af-cta:visible').count(), 'one lit key per screen').toBe(1);
    // the plate's lit key and a second tap on the open key both open the full page
    await page.screenshot({ path: SHOTS + 'plan-' + vp.name + '-money.png' });
    await plate(page).locator('[data-dp-key]').click();
    await page.waitForTimeout(800);
    expect(await opened(page), 'the lit key opens Your money').toBe(true);
  });

  test('Your plan at ' + vp.name + ': another key shows its own detail, one lit key opens it, a second tap opens it too', async ({ page }) => {
    await boot(page, vp); await toPlan(page, vp);
    const board = page.locator('.board[data-shell-view="plan"]');
    const venue = board.locator('.yp-row[data-yp-section="venue"]');
    await select(page, 'venue');
    await expect(board, 'still on Your plan').toBeVisible();
    expect(await opened(page)).toBe(false);
    await expect(plate(page).locator('[data-dp-title]')).toContainText(/Venue/);
    // its own state and its own steps (the page's Start to finish), never typed numbers: every step is a real label
    expect(await plate(page).locator('[data-vp-path] [data-step]').count(), 'the section’s steps').toBeGreaterThan(1);
    expect(await board.locator('.yp-row[data-yp-open]').count()).toBe(1);
    expect(await page.locator('.neu-af-cta:visible').count(), 'one lit key per screen').toBe(1);
    expect((await neuAudit(page, '[data-dp-plate]')).filter((v) => !v.startsWith('R2')), 'standards').toEqual([]);
    await page.screenshot({ path: SHOTS + 'plan-' + vp.name + '-venue.png' });
    // a tool with no steps of its own says so in one plain line (Messages), and still has its one lit key
    await select(page, 'messages');
    await expect(plate(page).locator('[data-dp-plain]')).toBeVisible();
    await expect(plate(page).locator('[data-dp-key]')).toBeVisible();
    // the Calendar key shows the plan's own dated steps, the rail's own beads
    await select(page, 'calendar');
    await expect(plate(page).locator('[data-neu-rail-b]').first()).toBeVisible();
    const bead = await rect(plate(page).locator('[data-neu-rail-b]').first()), pl = await rect(plate(page));
    expect(bead.w, 'the rail uses the plate’s width, not a sliver').toBeGreaterThan(pl.w / 2);
    expect(await fits(plate(page)), 'the Calendar’s rail fits the plate').toBe(true);
    await page.screenshot({ path: SHOTS + 'plan-' + vp.name + '-calendar.png' });
    // a second tap on the open key opens its full page, as the lit key does
    await select(page, 'venue');
    await venue.click(); await page.waitForTimeout(800);
    expect(await opened(page), 'a second tap on the open key opens the full page').toBe(true);
  });
}

test('Your plan on the phone keeps its own screen: no detail plate, the Where you stand card under the keys', async ({ page }) => {
  await boot(page, PHONE);
  await page.locator('[data-shell-tab="plan"]').click();
  await expect(page.locator('.board[data-shell-view="plan"] .yp-row').first()).toBeVisible({ timeout: 10_000 });
  expect(await plate(page).count()).toBe(0);
  expect(await page.locator('.yp-row[data-yp-open]').count()).toBe(0);
  await page.locator('.board[data-shell-view="plan"] .yp-row[data-yp-section="venue"]').click();
  await page.waitForTimeout(800);
  expect(await opened(page), 'on the phone a key still opens its page at once').toBe(true);
});
