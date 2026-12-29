// ─── THE SHELL AND YOUR PLAN AT IPAD AND DESKTOP WIDTHS, IN THE DEPTH LOOK (?neu=1; owner 12/12/2026) ─────────────────────────────
// "Parity is not name only, the new screens are not copies of the current layout, they need to be improved and redesigned."
// Canvas boards: NV1-D 1440x900 (three columns), NV1-IL 1180x820 (sidebar, step, tray), NV1-IP 820x1180 (the dock stays, the rail),
// YP1-D / YP1-IL / YP1-IP (Your plan: master and detail, keypad and the open part), QE-D / QE-IL / QE-IP / QE-W (the calm entry at
// 1440 / 1180 / 820 / 1920). Every number below is read from neuTokens.json, never typed here, and measured in a real browser at
// the board's own viewport. Every screen is saved to review-shots/vp-shell/ so it can be compared with its board by eye as well.
// Made-up plan only (@example.com).
import fs from 'node:fs';
import { test, expect, settled, dateIn, covered, railColumns } from './fixtures.mjs';
import { neuAudit } from './neumorphismStandards.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const SHOTS = new URL('../review-shots/vp-shell/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const EV = { id: 'e2e-vp-shell', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(4), startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  guests: Array.from({ length: 12 }, (_, i) => g(i, i < 7 ? 'Yes' : 'Pending')), vendors: [], budget: [], timeline: [] };
// k picks the board's suffix in neuTokens.json (D desktop, IL iPad landscape, IP iPad portrait, W wide)
const D = { name: '1440x900', width: 1440, height: 900, k: 'D' }, IL = { name: '1180x820', width: 1180, height: 820, k: 'IL' };
const IP = { name: '820x1180', width: 820, height: 1180, k: 'IP' }, W = { name: '1920x1080', width: 1920, height: 1080, k: 'W' };

const boot = async (page, vp, { calm = false } = {}) => {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  await expect(page.locator('[data-neu-calm-go]')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(1500);                                                      // the number counts down for a second
  if (calm) return;
  // the key may be pressed a beat before the gate is listening on a loaded machine: press until it goes
  await expect(async () => { if (await page.locator('[data-neu-calm]').count()) await page.locator('[data-neu-calm-go]').click({ timeout: 2000 }); await expect(page.locator('[data-neu-calm]')).toHaveCount(0, { timeout: 2000 }); }).toPass({ timeout: 20_000 });
  await page.waitForTimeout(500);
};
const rect = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom }; });
const css = (loc, prop) => loc.evaluate((el, p) => getComputedStyle(el)[p], prop);
const small = (page, scope) => page.locator(scope).first().evaluate((root) => [...root.querySelectorAll('button, a[href]')].filter((el) => el.getClientRects().length && !el.closest('[hidden]'))
  .map((el) => { const r = el.getBoundingClientRect(); return { who: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24), w: Math.round(r.width), h: Math.round(r.height) }; })
  .filter((c) => c.w > 1 && c.h > 1 && (c.h < 44 || c.w < 44)));
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

// ── THE CALM ENTRY: QE-D, QE-IL, QE-IP, QE-W ──────────────────────────────────────────────────────────────────────────────
for (const vp of [IP, IL, D, W]) {
  test('the calm entry at ' + vp.name + ' wears the canvas’s sizes and says where the plan stands', async ({ page }) => {
    await boot(page, vp, { calm: true });
    const k = vp.k;
    const ring = await rect(page.locator('.neu-calm-ring')), well = await rect(page.locator('.neu-calm-well'));
    expect(Math.round(ring.w), 'ring').toBe(TOK.size['calmRing' + k]);
    expect(Math.round(well.w), 'well').toBe(TOK.size['calmWell' + k]);
    expect(await css(page.locator('.neu-calm-name'), 'fontSize')).toBe(TOK.type['calmName' + k] + 'px');
    expect(await css(page.locator('.neu-calm-date'), 'fontSize')).toBe(TOK.type['calmDate' + k] + 'px');
    expect(await css(page.locator('.neu-calm-ask'), 'fontSize')).toBe(TOK.type['calmAsk' + k] + 'px');
    expect(await css(page.locator('.neu-calm-n'), 'fontSize')).toBe(TOK.type['calmNum' + k] + 'px');
    // the beads: one per plan part, handled filled, the next one lit, sized to the board
    const dots = page.locator('[data-neu-calm-parts] .neu-calm-dot');
    expect(await dots.count()).toBeGreaterThan(2);
    expect(await page.locator('[data-neu-calm-parts] .is-now').count(), 'one part is lit').toBe(1);
    expect(Math.round((await rect(dots.first())).w)).toBe(TOK.size['calmDot' + k]);
    await expect(page.locator('.neu-calm-line')).toContainText(/\d+ of \d+ basics set/);
    // ONE lit key, centred under the stack, and it hits (a welcome gate over a blank page would not)
    const key = page.locator('[data-neu-calm-go]');
    const kr = await rect(key);
    expect(kr.h).toBeGreaterThanOrEqual(TOK.size.cta - 1);
    expect(kr.w).toBeLessThanOrEqual(TOK.size['calmKey' + k] + 1);
    expect(Math.abs((kr.x + kr.w / 2) - (ring.x + ring.w / 2)), 'key and ring share a centre').toBeLessThan(2);
    expect(await covered(page, '[data-neu-calm]'), 'nothing covers a control').toEqual([]);
    // the keyboard hint is said only where there is a keyboard, and the lit key sits right under the ask, not at the foot of the screen
    const hint = page.locator('.neu-calm-enter');
    if (vp.width >= 1024) await expect(hint).toBeVisible(); else await expect(hint).toBeHidden();
    const ask = await rect(page.locator('.neu-calm-ask'));
    expect(kr.y - ask.bottom, 'the key follows the ask').toBeLessThan(TOK.space['calmGap' + k] + 40);
    if (vp.width >= 1024) await expect(page.locator('[data-neu-calm-side]')).toBeVisible();   // "When you're ready"
    expect(await noSideScroll(page)).toBe(true);
    await page.screenshot({ path: SHOTS + 'calm-' + vp.name + '.png' });
  });
}

// ── NEXT STEP: NV1-D, NV1-IL (sidebar, step, calendar), NV1-IP (the dock stays, the rail) ────────────────────────────────
for (const vp of [D, IL]) {
  test('Next step at ' + vp.name + ' is the sidebar card, the question and the Calendar’s rail', async ({ page }) => {
    await boot(page, vp);
    const k = vp.k;
    const stage = page.locator('.stagewrap[data-shell="side"]');
    // the page is the stage: no window frame, full width, the board's own padding
    expect(await css(stage, 'borderTopWidth')).toBe('0px');
    expect(await css(stage, 'borderTopLeftRadius')).toBe('0px');
    const padX = vp.k === 'D' ? TOK.space.stageX : TOK.space.stageXIL, padY = vp.k === 'D' ? TOK.space.stageY : TOK.space.stageXIL, gap = vp.k === 'D' ? TOK.space.stageGap : TOK.space.stageGapIL;
    const side = page.locator('.srail[data-shell-side]');
    const sr = await rect(side);
    expect(Math.round(sr.w), 'sidebar width').toBe(TOK.size['side' + k]);
    expect(Math.round(sr.x), 'sidebar left').toBe(padX);
    expect(Math.round(sr.y), 'sidebar top').toBe(padY);
    expect(await css(side, 'borderTopLeftRadius')).toBe(TOK.radius.tray + 'px');
    expect(Math.round(vp.height - sr.bottom), 'sidebar foot').toBe(padY);
    // the four places are 46px rows; the open one is carved in
    const places = page.locator('[data-shell-place]');
    expect(await places.count()).toBe(4);
    for (let i = 0; i < 4; i++) expect(Math.round((await rect(places.nth(i))).h)).toBe(TOK.size.tap);
    expect(await css(page.locator('[data-shell-place="next"]'), 'boxShadow')).toContain('inset');
    // the plan's parts are a three-across board of keys, a mark and its word each, so a board key's height (size.keyMaster, as on Your plan)
    const keys = page.locator('.srail-g:has(.srail-prog) > .srail-row');
    expect(await keys.count()).toBeGreaterThanOrEqual(6);
    const first = await rect(keys.nth(0)), second = await rect(keys.nth(1)), third = await rect(keys.nth(2)), fourth = await rect(keys.nth(3));
    expect(Math.round(first.h)).toBe(TOK.size.keyMaster);
    expect(Math.abs(first.y - second.y) + Math.abs(second.y - third.y), 'three across').toBeLessThan(2);
    expect(fourth.y, 'the fourth wraps').toBeGreaterThan(first.y + first.h);
    expect(await css(keys.nth(0), 'borderTopLeftRadius')).toBe(TOK.radius.keyBig + 'px');
    expect(Math.round(second.x - first.right), 'keys 8px apart').toBe(TOK.space.gapTight);
    // the calendar rail is the third column, beside the question and as tall as the screen, and it opens the Calendar
    const rail = page.locator('#neu-vp-rail');
    await expect(rail).toBeVisible();
    const rr = await rect(rail);
    expect(Math.round(rr.w), 'rail column').toBe(TOK.size['rail' + k]);
    // the column rule's right inset is stageY at both widths (owner 12/26/2026, "Keep new, update tests")
    expect(Math.abs(vp.width - rr.right - TOK.space.stageY), 'rail ends stageY from the window').toBeLessThanOrEqual(0.5);
    const q = await rect(page.locator('.board[data-shell-view="next"] .escreen'));
    expect(rr.x, 'the rail is right of the question').toBeGreaterThan(q.right);
    expect(Math.round(rr.x - q.right), 'with the stage gap between').toBeGreaterThanOrEqual(gap - 2);
    expect(await page.locator('#neu-vp-rail [data-neu-rail-b]').count(), 'beads from the plan’s own dates').toBeGreaterThan(1);
    // a title and a question, but no second copy of the plan's name and date (the sidebar says it)
    await expect(page.locator('.board[data-shell-view="next"] .escreen > .tt-head')).toBeHidden();
    expect(await noSideScroll(page)).toBe(true);
    expect(await small(page, '.srail[data-shell-side]'), 'controls under 44px in the sidebar').toEqual([]);
    expect(await small(page, '#neu-vp-rail'), 'controls under 44px in the rail').toEqual([]);
    expect(await covered(page, '.srail[data-shell-side]', { reach: true }), 'nothing covers the sidebar, scrolled to each key, and the pinned doors show at rest').toEqual([]);
    expect(await covered(page, '#neu-vp-rail'), 'nothing covers the rail').toEqual([]);
    // R2 (rhythm) is for blocks stacked down a screen; these keys sit in a grid, and R1 already reads the gap between neighbours
    // owner 12/24/2026 ("loosen it to 6px"): the grid's authored inset is space.gapRow; the key holds it with its two-line label and its word
    expect.soft((await neuAudit(page, '.srail[data-shell-side] .srail-g:has(.srail-prog)', { reach: true, minInside: TOK.space.gapRow })).filter((v) => !v.startsWith('R2')), 'neumorphism standards on the sidebar’s keys').toEqual([]);
    await page.screenshot({ path: SHOTS + 'next-' + vp.name + '.png' });
    // one tap from anywhere: a key opens its part, the rail's plus opens the Calendar
    await page.locator('[data-vp-rail-open]').click();
    await expect(page.locator('[data-calendar]')).toBeVisible({ timeout: 8000 });
    await page.screenshot({ path: SHOTS + 'next-' + vp.name + '-calendar.png' });
  });
}

// owner 12/26/2026 ("Approve the quiet iPad version"): upright there is no dock; a place is chosen from the side view the menu button slides in
const goPlace = async (page, id) => { await page.locator('[data-shell-menu]').click(); await page.locator(`[data-shell-place="${id}"]`).click(); await expect(page.locator('[data-shell-side]')).toHaveAttribute('inert', /.*/); await page.waitForTimeout(350); };
test('Next step at 820x1180: a menu button and no dock; the Calendar is in the side view, not on the screen', async ({ page }) => {
  await boot(page, IP);
  await expect(page.locator('[data-shell-tabs]')).toHaveCount(0);
  await expect(page.locator('[data-shell-menu]')).toBeVisible();
  await expect(page.locator('#neu-vp-rail')).toHaveCount(0);
  expect(await small(page, '[data-shell-panebar]'), 'the bar’s controls under 44px').toEqual([]);
  expect(await noSideScroll(page)).toBe(true);
  await page.screenshot({ path: SHOTS + 'next-820x1180.png' });
  await page.locator('[data-shell-menu]').click();
  await page.locator('[data-side-now="calendar"]').click();
  await expect(page.locator('[data-calendar]')).toBeVisible({ timeout: 8000 });
});

// ── YOUR PLAN: YP1-D, YP1-IL (master and detail), YP1-IP (keypad and the open part) ───────────────────────────────────────
for (const vp of [D, IL, IP]) {
  test('Your plan at ' + vp.name + (vp.k === 'IP' ? ' is the keypad with the open part under it' : ' is the keys and the open section’s detail, side by side'), async ({ page }) => {
    await boot(page, vp);
    const side = vp.k !== 'IP';
    if (side) await page.locator('[data-shell-place="plan"]').click(); else await goPlace(page, 'plan');
    await expect(page.locator('.board[data-shell-view="plan"] .yp-row').first()).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(500);
    const rows = page.locator('.board[data-shell-view="plan"] .yp-g:first-of-type .yp-row');
    const n = await rows.count();
    expect(n).toBeGreaterThanOrEqual(8);
    const r0 = await rect(rows.nth(0)), r1 = await rect(rows.nth(1));
    expect(Math.round(r0.h), 'a key is a board key, not a square').toBe(TOK.size.keyMaster);
    expect(await css(rows.nth(0), 'borderTopLeftRadius')).toBe(TOK.radius.keyBig + 'px');
    // Owner 12/26/2026, "Build the compact grid": beside the sidebar the keys are gapTight apart, planColsD across from 1280 and planColsIL below it.
    expect(Math.round(r1.x - r0.right), 'the gap between keys').toBe(side ? TOK.space.gapTight : TOK.space.gap);
    const across = !side ? 4 : Number(vp.k === 'IL' ? TOK.size.planColsIL : TOK.size.planColsD);
    const rowsY = []; for (let i = 0; i < Math.min(n, across + 1); i++) rowsY.push(Math.round((await rect(rows.nth(i))).y));
    expect(rowsY.filter((y) => y === rowsY[0]).length, 'keys across').toBe(across);
    if (side) {
      const master = await rect(page.locator('.board[data-shell-view="plan"] .yp-head'));
      const col = await railColumns(page, vp.width);   // owner 12/26/2026, "Keep new, update tests": the column rule's first plate (fixtures.mjs)
      expect(Math.abs(master.w - col.first), 'master width (' + master.w + ' vs ' + col.first + ')').toBeLessThanOrEqual(0.5);
      expect(Math.abs(master.x - col.left), 'the master starts the frame').toBeLessThanOrEqual(0.5);
      // the detail is the open section's plate (yourPlanIsMasterAndDetail.spec.mjs measures it); it replaced the static Where you stand card
      const detail = page.locator('[data-dp-plate]');
      await expect(detail).toBeVisible();
      const dr = await rect(detail);
      expect(dr.x, 'the detail is beside the master, not under it').toBeGreaterThan(master.x + master.w);
      expect(Math.abs(dr.y - master.y), 'and starts at its top').toBeLessThan(TOK.space.stageY);
      expect(await css(detail, 'borderTopLeftRadius')).toBe(TOK.radius.tray + 'px');
      // the keys are the master list, so the sidebar does not say them twice
      await expect(page.locator('.srail-g:has(.srail-prog)')).toBeHidden();
      expect(await small(page, '.srail[data-shell-side]'), 'controls under 44px in the sidebar').toEqual([]);
    }
    expect(await noSideScroll(page)).toBe(true);
    expect(await covered(page, '.board[data-shell-view="plan"] .yp-g:first-of-type'), 'nothing covers the keys').toEqual([]);
    await page.screenshot({ path: SHOTS + 'plan-' + vp.name + '.png' });
  });
}

test('every sidebar key opens its part, in one tap', async ({ page }) => {
  await boot(page, D);
  const keys = page.locator('.srail-g:has(.srail-prog) > .srail-row');
  const n = await keys.count();
  expect(n).toBeGreaterThanOrEqual(8);
  const hit = await keys.nth(1).getAttribute('data-side-section');
  await keys.nth(1).click();
  await page.waitForTimeout(700);
  const opened = await page.evaluate(() => !!document.querySelector('.sheet, [data-sheet], .gk'));
  expect(opened, 'the key ' + hit + ' opened something').toBe(true);
});
