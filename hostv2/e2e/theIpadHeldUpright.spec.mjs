// ─── THE IPAD HELD UPRIGHT, IN THE DEPTH LOOK (?neu=1; canvas NV1-IP, YP1-IP, FD-IP, TD5-IP, QE-IP; owner 12/12/2026: "ipad and mobile are the priorities") ───
// Independent reviewers measured that at 820x1180 Next step fell back to a stretched phone layout (the parts as text columns, the headline outside its
// plate), Money and The Day were one tall phone column, the Calendar opened as a modal sheet over the plan, and the dock overlapped the budget row on
// Your plan. This spec is written against the canvas's own portrait boards and measured in a real browser at 820x1180 and 834x1194 (iPad Air and
// Pro 11-inch), with 1024x1366 (iPad Pro 13-inch upright, which wears the sidebar layout) held to "does not break". Every number is read from
// neuTokens.json. Every screen is saved to review-shots/ipad-p/ to be read by eye as well.
// The phone (<= 600px) and the desktop and landscape widths are other specs' business and are not touched here. Made-up plan only (@example.com).
import fs from 'node:fs';
import { test, expect, settled, dateIn } from './fixtures.mjs';
import { neuAudit } from './neumorphismStandards.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const SHOTS = new URL('../review-shots/ipad-p/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const EV = { id: 'e2e-ipad-p', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(4), startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  guests: Array.from({ length: 12 }, (_, i) => g(i, i < 7 ? 'Yes' : 'Pending')), vendors: [], budget: [], timeline: [] };
const A = { name: '820x1180', width: 820, height: 1180 }, B = { name: '834x1194', width: 834, height: 1194 }, PRO = { name: '1024x1366', width: 1024, height: 1366 };

const boot = async (page, vp, { calm = false } = {}) => {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  await expect(page.locator('[data-neu-calm-go]')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(1500);
  if (calm) return;
  await expect(async () => { if (await page.locator('[data-neu-calm]').count()) await page.locator('[data-neu-calm-go]').click({ timeout: 2000 }); await expect(page.locator('[data-neu-calm]')).toHaveCount(0, { timeout: 2000 }); }).toPass({ timeout: 20_000 });
  await page.waitForTimeout(500);
};
const rect = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom }; });
const css = (loc, prop) => loc.evaluate((el, p) => getComputedStyle(el)[p], prop);
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
const scrollApp = (page, y) => page.locator('.app').evaluate((el, v) => { el.scrollTo(0, v === 'end' ? el.scrollHeight : v); }, y);
const small = (page, scope) => page.locator(scope).first().evaluate((root, tap) => [...root.querySelectorAll('button, a[href]')].filter((el) => el.getClientRects().length && !el.closest('[hidden]') && getComputedStyle(el).visibility !== 'hidden')
  .map((el) => { const r = el.getBoundingClientRect(); return { who: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24), w: Math.round(r.width), h: Math.round(r.height) }; })
  .filter((c) => c.w > 1 && c.h > 1 && (c.h < tap - 2 || c.w < tap - 2)), TOK.size.tap);
// a control whose centre is under the glass dock (the dock is open on screen): a thumb would hit the dock, not the control
const underDock = (page, scope) => page.locator(scope).first().evaluate((root) => {
  const dock = document.querySelector('[data-shell-tabs]'); if (!dock || dock.classList.contains('is-away')) return [];
  const d = dock.getBoundingClientRect();
  return [...root.querySelectorAll('button, a[href], input, select, textarea')].filter((el) => el.getClientRects().length && !el.closest('[data-shell-tabs]'))
    .filter((el) => { const r = el.getBoundingClientRect(); const cx = r.x + r.width / 2, cy = r.y + r.height / 2; if (!(r.width > 1 && cx >= d.left && cx <= d.right && cy >= d.top && cy <= d.bottom)) return false; const top = document.elementFromPoint(cx, cy); return !!top && !!top.closest('[data-shell-tabs]'); })   // what a thumb would hit
    .map((el) => (el.getAttribute('aria-label') || el.textContent || el.className).toString().trim().slice(0, 30));
}, null);
// at the very end of the page, the last thing on it clears the dock where the dock rests (it slides away while the page scrolls, and comes home)
const endClearsDock = async (page, scope) => {
  await scrollApp(page, 'end'); await page.waitForTimeout(400);
  return page.locator(scope).first().evaluate((root, rest) => {
    let bottom = 0;
    for (const el of root.querySelectorAll('*')) { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); if (r.width > 1 && r.height > 1 && cs.visibility !== 'hidden' && cs.position !== 'fixed' && !el.closest('.slidepanel, [aria-hidden="true"]')) bottom = Math.max(bottom, r.bottom); }
    return { bottom: Math.round(bottom), dockTop: innerHeight - rest };
  }, TOK.size.dockHWide + TOK.space.dockBottomWide);
};

for (const vp of [A, B]) {
  // ── CALM ENTRY: QE-IP ───────────────────────────────────────────────────────────────────────────────────────────────
  test('the calm entry at ' + vp.name + ' is the board: ring, name, beads, the one thing first, one lit key under the ask', async ({ page }) => {
    await boot(page, vp, { calm: true });
    expect(Math.round((await rect(page.locator('.neu-calm-ring'))).w)).toBe(TOK.size.calmRingIP);
    expect(await css(page.locator('.neu-calm-name'), 'fontSize')).toBe(TOK.type.calmNameIP + 'px');
    expect(await css(page.locator('.neu-calm-ask'), 'fontSize')).toBe(TOK.type.calmAskIP + 'px');
    const key = await rect(page.locator('[data-neu-calm-go]')), ask = await rect(page.locator('.neu-calm-ask')), ring = await rect(page.locator('.neu-calm-ring'));
    expect(key.h).toBeGreaterThanOrEqual(TOK.size.cta - 1);
    expect(key.w).toBeLessThanOrEqual(TOK.size.calmKeyIP + 1);
    expect(Math.abs((key.x + key.w / 2) - (ring.x + ring.w / 2)), 'the key is centred under the stack').toBeLessThan(2);
    expect(key.y - ask.bottom, 'the key follows the ask').toBeLessThan(TOK.space.calmGapIP + 40);
    expect(await page.locator('[data-neu-calm-go]').count(), 'one lit key').toBe(1);
    expect(await noSideScroll(page)).toBe(true);
    await page.screenshot({ path: SHOTS + 'calm-' + vp.name + '.png' });
  });

  // ── NEXT STEP: NV1-IP ───────────────────────────────────────────────────────────────────────────────────────────────
  test('Next step at ' + vp.name + ' is the board: the parts bar, ONE plate holding its headline and its lit key, the tiles and the Calendar rail', async ({ page }) => {
    await boot(page, vp);
    await page.screenshot({ path: SHOTS + 'next-' + vp.name + '.png' });
    const board = page.locator('.board[data-shell-view="next"]');
    const br = await rect(board);
    // the plan's parts are a bar of segments across the board, not text columns
    const prog = page.locator('.board[data-shell-view="next"] > .neu-dn-prog');
    await expect(prog, 'the parts bar').toBeVisible();
    expect(await prog.locator('.neu-dn-seg').count(), 'a segment for each part').toBeGreaterThanOrEqual(6);
    const pr = await rect(prog);
    expect(Math.abs(pr.w - br.w), 'the bar spans the board').toBeLessThan(2);
    await expect(page.locator('.board[data-shell-view="next"] .tt-rib'), 'the phone ribbon of text columns is gone').toBeHidden();
    await expect(prog.locator('[data-dn-prog-line]')).toContainText(/Plan parts · \d+ of \d+/);
    // ONE plate: the headline and the one lit key sit inside it, 10px clear of its edge (R3)
    const plate = page.locator('.board[data-shell-view="next"] .ecenter');
    const pl = await rect(plate);
    expect(Math.abs(pl.w - br.w), 'the plate spans the board').toBeLessThan(2);
    expect(await css(plate, 'borderTopLeftRadius')).toBe(TOK.radius.hero + 'px');
    expect(await css(plate, 'boxShadow')).not.toBe('none');
    expect(pl.y, 'the plate is under the bar').toBeGreaterThan(pr.bottom);
    const ask = plate.locator('.hzone .ask').first();
    await expect(ask).toBeVisible();
    const ar = await rect(ask);
    expect(ar.x - pl.x, 'headline inset on the left').toBeGreaterThanOrEqual(10);
    expect(pl.right - ar.right, 'headline inset on the right').toBeGreaterThanOrEqual(10);
    expect(ar.y - pl.y, 'headline inset at the top').toBeGreaterThanOrEqual(10);
    expect(await css(ask, 'fontSize'), 'the board\'s headline size').toBe(TOK.type.dnAskD + 'px');
    expect(await css(ask, 'textAlign')).toBe('center');
    const kick = plate.locator('.neu-dn-kicker'); await expect(kick, 'the part the question is about').toBeVisible();
    const key = plate.locator('.cta:not([disabled])').first();
    await expect(key, 'the lit key is in the plate').toBeVisible();
    const kr = await rect(key);
    expect(kr.x).toBeGreaterThanOrEqual(pl.x + 10); expect(kr.right).toBeLessThanOrEqual(pl.right - 10); expect(kr.bottom).toBeLessThanOrEqual(pl.bottom - 10);
    expect(Math.round(kr.h)).toBeGreaterThanOrEqual(TOK.size.cta - 1);
    expect(Math.abs((kr.x + kr.w / 2) - (pl.x + pl.w / 2)), 'the key is centred in its plate').toBeLessThan(3);
    // under the plate: the tiles on the left, the Calendar's rail on the right, side by side
    const tiles = page.locator('.board[data-shell-view="next"] .neu-dn-tile');
    expect(await tiles.count(), 'the two tiles').toBe(2);
    const t0 = await rect(tiles.nth(0)), t1 = await rect(tiles.nth(1));
    expect(Math.round(t0.h)).toBeGreaterThanOrEqual(TOK.size.dnTile);
    expect(Math.abs(t0.x - t1.x), 'the tiles stack in one column').toBeLessThan(2);
    expect(t1.y - t0.bottom, 'tiles a gap apart').toBeGreaterThanOrEqual(TOK.space.gap - 2);
    const rail = page.locator('#neu-vp-rail'); await expect(rail).toBeVisible();
    const rr = await rect(rail);
    expect(rr.x, 'the rail is the right column').toBeGreaterThan(br.x + br.w / 2 - 2);
    expect(t0.right, 'the tiles are the left column').toBeLessThanOrEqual(rr.x - TOK.space.gapWide + 2);
    expect(rr.y, 'the rail is under the plate').toBeGreaterThan(pl.bottom);
    expect(Math.abs(rr.y - t0.y), 'the rail and the tiles start on one line').toBeLessThan(TOK.size.tap);
    expect(await page.locator('#neu-vp-rail [data-neu-rail-b]').count()).toBeGreaterThan(1);
    // the board's own header line: the plan's name and date, and Search
    await expect(page.locator('.board[data-shell-view="next"] [data-tt-head]')).toBeVisible();
    // controls: 44, nothing covered, nothing under the dock, no side scroll, one lit key, the standards
    expect(await small(page, '.board[data-shell-view="next"]'), 'controls under 44px').toEqual([]);
    expect(await noSideScroll(page)).toBe(true);
    expect.soft((await neuAudit(page, '.board[data-shell-view="next"] .ecenter')).filter((v) => !v.startsWith('R2')), 'standards on the plate').toEqual([]);
    const end = await endClearsDock(page, '.board[data-shell-view="next"]');
    expect(end.bottom, 'the end of the page clears the dock').toBeLessThanOrEqual(end.dockTop);
    await page.screenshot({ path: SHOTS + 'next-' + vp.name + '-end.png' });
  });

  // ── YOUR PLAN: YP1-IP ───────────────────────────────────────────────────────────────────────────────────────────────
  test('Your plan at ' + vp.name + ' is the board: four keys across, the open section\'s plate under them, the dock clear of it', async ({ page }) => {
    await boot(page, vp);
    await page.locator('[data-shell-tab="plan"]').click();
    await expect(page.locator('.board[data-shell-view="plan"] .yp-row').first()).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(600);
    await page.screenshot({ path: SHOTS + 'plan-' + vp.name + '.png' });
    const rows = page.locator('.board[data-shell-view="plan"] .yp-g:first-of-type .yp-row');
    const r0 = await rect(rows.nth(0)), r1 = await rect(rows.nth(1)), r4 = await rect(rows.nth(4));
    expect(Math.round(r0.h), 'a key is a board key').toBe(TOK.size.keyMaster);
    expect(Math.round(r1.x - r0.right), 'keys 12px apart').toBe(TOK.space.gap);
    expect(r4.y, 'four across, then the next row').toBeGreaterThan(r0.y + r0.h);
    // the detail of the open section, as a plate under the keys (the board's "Your money" plate)
    const plate = page.locator('[data-dp-plate]'); await expect(plate, 'the open section\'s plate').toBeVisible();
    const pl = await rect(plate), br = await rect(page.locator('.board[data-shell-view="plan"]'));
    expect(Math.abs(pl.w - br.w), 'the plate spans the board').toBeLessThan(2);
    expect(await css(plate, 'borderTopLeftRadius')).toBe(TOK.radius.tray + 'px');
    const lastKey = await rect(page.locator('.board[data-shell-view="plan"] .yp-g:first-of-type .yp-row').last());
    expect(pl.y, 'the plate is under the keys').toBeGreaterThan(lastKey.bottom);
    await expect(page.locator('.board[data-shell-view="plan"] > .hero > .bento'), 'Where you stand is the plate now').toBeHidden();
    expect(await small(page, '.board[data-shell-view="plan"]'), 'controls under 44px').toEqual([]);
    // the first screen: the section keys and the plate's own head are clear of the dock (the rest scrolls above it, and its end clears it)
    expect(await underDock(page, '.board[data-shell-view="plan"] .yp-g:first-of-type'), 'keys under the dock').toEqual([]);
    expect(await underDock(page, '.board[data-shell-view="plan"] .neu-dp-head'), 'the plate head under the dock').toEqual([]);
    expect(await noSideScroll(page)).toBe(true);
    const end = await endClearsDock(page, '.board[data-shell-view="plan"]');
    expect(end.bottom, 'the end of the page clears the dock').toBeLessThanOrEqual(end.dockTop);
    await page.screenshot({ path: SHOTS + 'plan-' + vp.name + '-end.png' });
  });
}

// ── EVERY OTHER SCREEN: no side scroll and no control under the dock, at each upright size ──
const SCREENS = [
  { name: 'Food', open: (p) => p.locator('[data-yp-section="food"], [data-yp-part="food"]').first().click() },
  { name: 'Money', open: (p) => p.locator('[data-yp-section="budget"]').first().click() },
  { name: 'Guests', open: (p) => p.locator('[data-yp-section="guests"]').first().click() },
  { name: 'Hiring', open: (p) => p.locator('[data-yp-section="vendors"]').first().click() },
  { name: 'Risks', open: (p) => p.locator('[data-yp-section="risks"]').first().click() },
  { name: 'Seats', open: (p) => p.locator('[data-yp-section="seating"]').first().click() },
  { name: 'Space', open: (p) => p.locator('[data-yp-section="space"]').first().click() },
  { name: 'Venue', open: (p) => p.locator('[data-yp-section="venue"]').first().click() },
  { name: 'Calendar', open: (p) => p.locator('[data-yp-section="calendar"]').first().click() },
  { name: 'The Day', tab: 'day' },
  { name: 'After', tab: 'after' },
];
for (const vp of [A, B]) {
  for (const sc of SCREENS) {
    test('survey: ' + sc.name + ' at ' + vp.name + ' (no side scroll, nothing under the dock)', async ({ page }) => {
      await boot(page, vp);
      if (sc.tab) await page.locator('[data-shell-tab="' + sc.tab + '"]').click();
      else { await page.locator('[data-shell-tab="plan"]').click(); await page.waitForTimeout(500); await sc.open(page); }
      await page.waitForTimeout(900);
      await page.screenshot({ path: SHOTS + 'survey-' + sc.name.replace(/ /g, '') + '-' + vp.name + '.png' });
      expect(await noSideScroll(page), 'no side scroll').toBe(true);
      // the dock floats over a scrolling page, so what is held to account is the END of the page (it can be scrolled clear of the dock) and the page's own sheet
      const end = await page.locator('.app').evaluate((el) => { el.scrollTo(0, el.scrollHeight); return el.scrollHeight - el.clientHeight - el.scrollTop; });
      await page.waitForTimeout(400);
      expect(await underDock(page, '.app'), 'at the end of the page a control is under the dock').toEqual([]);
      expect(end).toBeGreaterThanOrEqual(0);
    });
  }
}

// 1024x1366 (iPad Pro 13-inch upright) wears the sidebar layout: held to "does not break" (no side scroll), not to the portrait boards
test('1024x1366 does not break: the first screen has no side scroll', async ({ page }) => {
  await boot(page, PRO);
  expect(await noSideScroll(page)).toBe(true);
  await page.screenshot({ path: SHOTS + 'pro-1024x1366.png' });
});
