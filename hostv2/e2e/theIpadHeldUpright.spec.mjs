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
// owner 12/26/2026 ("Approve the quiet iPad version"): upright there is no dock; a place is chosen from the side view the menu button slides in
const goPlace = async (page, id) => { await page.locator('[data-shell-menu]').click(); await page.locator(`[data-shell-place="${id}"]`).click(); await expect(page.locator('[data-shell-side]')).toHaveAttribute('inert', /.*/); await page.waitForTimeout(350); };
const small = (page, scope) => page.locator(scope).first().evaluate((root, tap) => [...root.querySelectorAll('button, a[href]')].filter((el) => el.getClientRects().length && !el.closest('[hidden]') && getComputedStyle(el).visibility !== 'hidden')
  .map((el) => { const r = el.getBoundingClientRect(); return { who: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24), w: Math.round(r.width), h: Math.round(r.height) }; })
  .filter((c) => c.w > 1 && c.h > 1 && (c.h < tap - 2 || c.w < tap - 2)), TOK.size.tap);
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

  // ── NEXT STEP ───────────────────────────────────────────────────────────────────────────────────────────────────────
  // owner 12/26/2026 ("Approve the quiet iPad version") replaces board NV1-IP's parts bar, plate, tiles, Calendar rail and dock. What the screen
  // holds and where the rest went is measured in theUprightIpadIsQuiet.spec.mjs.
  test('Next step at ' + vp.name + ' is quiet: the question and the answers, no plate, bar of parts, tiles, rail or dock', async ({ page }) => {
    await boot(page, vp);
    await page.screenshot({ path: SHOTS + 'next-' + vp.name + '.png' });
    for (const gone of ['.neu-dn-prog', '.neu-dn-tile', '#neu-vp-rail', '[data-shell-tabs]']) await expect(page.locator(gone), gone).toHaveCount(0);
    await expect(page.locator('[data-shell-menu]')).toBeVisible();
    const ask = page.locator('.board[data-shell-view="next"] .hzone .ask').first();
    expect(await css(ask, 'fontSize'), 'the board\'s headline size').toBe(TOK.type.dnAskD + 'px');
    expect(await css(ask, 'textAlign')).toBe('center');
    expect(await small(page, '.stagewrap'), 'controls under 44px').toEqual([]);
    expect(await noSideScroll(page)).toBe(true);
  });

  // ── YOUR PLAN: YP1-IP ───────────────────────────────────────────────────────────────────────────────────────────────
  test('Your plan at ' + vp.name + ' is the board: four keys across, the open section\'s plate under them, no dock', async ({ page }) => {
    await boot(page, vp);
    await goPlace(page, 'plan');
    await expect(page.locator('.board[data-shell-view="plan"] .yp-row').first()).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(600);
    await page.screenshot({ path: SHOTS + 'plan-' + vp.name + '.png' });
    const rows = page.locator('.board[data-shell-view="plan"] .yp-g:first-of-type .yp-row');
    // by where they are drawn: a tile with no status is drawn last (owner 12/10), so the code's order is not the screen's
    const drawn = (await rows.evaluateAll((els) => els.map((e) => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, h: b.height, right: b.right, bottom: b.bottom }; }))).sort((a, b) => a.y - b.y || a.x - b.x);
    const [r0, r1] = drawn, r4 = drawn[4];
    expect(drawn.filter((r) => Math.abs(r.y - r0.y) < 2), 'exactly four keys on the first row').toHaveLength(4);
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
    await expect(page.locator('[data-shell-tabs]'), 'no dock to hide a key (owner 12/26/2026)').toHaveCount(0);
    expect(await noSideScroll(page)).toBe(true);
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
    test('survey: ' + sc.name + ' at ' + vp.name + ' (no side scroll, no dock)', async ({ page }) => {
      await boot(page, vp);
      if (sc.tab) await goPlace(page, sc.tab);
      else { await goPlace(page, 'plan'); await page.waitForTimeout(500); await sc.open(page); }
      await page.waitForTimeout(900);
      await page.screenshot({ path: SHOTS + 'survey-' + sc.name.replace(/ /g, '') + '-' + vp.name + '.png' });
      expect(await noSideScroll(page), 'no side scroll').toBe(true);
      // owner 12/26/2026: no dock floats over these pages any more, so there is nothing for a control to end up under
      await expect(page.locator('[data-shell-tabs]')).toHaveCount(0);
    });
  }
}

// 1024x1366 (iPad Pro 13-inch upright) wears the sidebar layout: held to "does not break" (no side scroll), not to the portrait boards
test('1024x1366 does not break: the first screen has no side scroll', async ({ page }) => {
  await boot(page, PRO);
  expect(await noSideScroll(page)).toBe(true);
  await page.screenshot({ path: SHOTS + 'pro-1024x1366.png' });
});
