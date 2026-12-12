// ─── THE IPAD'S PART PAGES FOLLOW THEIR BOARDS, NOT A STRETCHED PHONE COLUMN (?neu=1; canvas FD-IP, NV1-IP, QE-IP, TD5-IP, YP1-IP and the
// desktop BX / MN / CL boards folded to the upright iPad; round-4 review at 36f63adc5, 12/12/2026) ───
// The round-4 reviewers measured, at 820x1180 and 834x1194: the part pages were the phone's column stretched (the headline outside any
// plate, narrow cards beside a dead right column), After was a 520px card on the left of an empty screen, the Calendar opened as a modal
// sheet over the plan, and at 1024x1366 the tall-tablet parts ribbon drew inside Next step's plate under the parts bar, its labels
// overprinting and its keys 36px wide. Every check here is read in a real browser; every number comes from neuTokens.json.
// Made-up plan only (@example.com). The phone and the desktop widths are other specs' business.
import fs from 'node:fs';
import { test, expect, settled, dateIn } from './fixtures.mjs';
import { neuAudit } from './neumorphismStandards.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const EV = { id: 'e2e-ipad-parts', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(4), startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  guests: Array.from({ length: 12 }, (_, i) => g(i, i < 7 ? 'Yes' : 'Pending')), vendors: [], budget: [], timeline: [] };
const A = { name: '820x1180', width: 820, height: 1180 }, B = { name: '834x1194', width: 834, height: 1194 }, PRO = { name: '1024x1366', width: 1024, height: 1366 };

const PAST = { ...EV, id: 'e2e-ipad-parts-past', date: dateIn(-2) };
const boot = async (page, vp, ev = EV) => {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  if (ev === EV) await expect(page.locator('[data-neu-calm-go]')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(1200);
  await expect(async () => { if (await page.locator('[data-neu-calm]').count()) await page.locator('[data-neu-calm-go]').click({ timeout: 2000 }); await expect(page.locator('[data-neu-calm]')).toHaveCount(0, { timeout: 2000 }); }).toPass({ timeout: 20_000 });
  await page.waitForTimeout(400);
};
const rect = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom }; });
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
// every visible control in the scope that is under the 44px floor (either way)
const small = (page, scope) => page.locator(scope).first().evaluate((root, tap) => [...root.querySelectorAll('button, a[href], [role="button"]')].filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden')
  .map((el) => { const r = el.getBoundingClientRect(); return { who: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24), w: Math.round(r.width), h: Math.round(r.height) }; })
  .filter((c) => c.w > 1 && c.h > 1 && (c.h < tap - 2 || c.w < tap - 2)), TOK.size.tap);
// every visible descendant that pokes out of the plate (its edge, not its shadow)
// (in = how far in from the edge a control must sit: R3's 10px for keys and answers)
const outOf = (page, sel, inset = -1, what = '*') => page.locator(sel).first().evaluate((plate, [m, q]) => { const p = plate.getBoundingClientRect();
  return [...plate.querySelectorAll(q)].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(el).visibility !== 'hidden' && (r.left < p.left + m || r.right > p.right - m); })
    .map((el) => el.className.toString().slice(0, 30) + ' ' + Math.round(el.getBoundingClientRect().left) + '..' + Math.round(el.getBoundingClientRect().right)).slice(0, 6); }, [inset, what]);

// ── 1) THE TALL IPAD (1024x1366, the sidebar layout): the parts are the bar once, never again inside the plate ──
test('Next step at 1024x1366: the parts show once (the bar), the tall-tablet ribbon is not drawn in the plate, every key 44 wide, nothing out of the plate', async ({ page }) => {
  await boot(page, PRO);
  const board = '.board[data-shell-view="next"]';
  await expect(page.locator(board + ' > .neu-dn-prog'), 'the parts bar').toBeVisible();
  await expect(page.locator(board + ' .tt-rib'), 'the ribbon of parts inside the plate').toBeHidden();
  expect(await small(page, board), 'keys under 44px on Next step').toEqual([]);
  expect(await outOf(page, board + ' > .hero > .escreen'), 'drawn past the plate\'s edge').toEqual([]);
  expect(await outOf(page, board + ' > .hero > .escreen', 10, 'button'), 'a key or an answer closer than 10px to the plate\'s edge').toEqual([]);
  expect(await noSideScroll(page)).toBe(true);
});

// ── 2) AFTER, UPRIGHT (820x1180, 834x1194): plates across the screen, never a 520px card beside a dead column ──
const plateOf = (loc) => loc.evaluate((el) => { let p = el.parentElement; while (p && p !== document.body) { const cs = getComputedStyle(p); if (cs.boxShadow !== 'none' && parseFloat(cs.borderTopLeftRadius) >= 16 && p.getBoundingClientRect().width > innerWidth * 0.5) { const r = p.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, right: r.right, bottom: r.bottom }; } p = p.parentElement; } return null; });
const inPlate = async (loc, what) => {
  const pl = await plateOf(loc); expect(pl, what + ' sits in a plate').not.toBeNull();
  const r = await rect(loc);
  expect(r.x - pl.x, what + ' inset on the left').toBeGreaterThanOrEqual(10); expect(pl.right - r.right, what + ' inset on the right').toBeGreaterThanOrEqual(10); expect(r.y - pl.y, what + ' inset at the top').toBeGreaterThanOrEqual(10);
  return pl;
};
for (const vp of [A, B]) {
  test('After before the day at ' + vp.name + ': the title and its lines in one plate across the screen, nothing left beside a dead column', async ({ page }) => {
    await boot(page, vp);
    await page.locator('[data-shell-tab="after"]').click(); await page.waitForTimeout(800);
    const pl = await inPlate(page.locator('.neu-af-title'), 'the title');
    expect(pl.w, 'the plate spans the screen').toBeGreaterThanOrEqual(vp.width * 0.85);
    const money = await rect(page.locator('.neu-af [data-after-money], .neu-af .neu-af-money').first());
    expect(pl.right - money.right, 'the money row runs to the plate\'s inner edge (no dead column)').toBeLessThanOrEqual(TOK.space.pad + 2);
    expect(await noSideScroll(page)).toBe(true);
    expect(await small(page, '.neu-af'), 'controls under 44px').toEqual([]);
  });
  test('After past the day at ' + vp.name + ': the board\'s two plates (the steps, then the one you are on), stacked, each across the screen', async ({ page }) => {
    await boot(page, vp, PAST);
    await page.locator('[data-shell-tab="after"]').click(); await page.waitForTimeout(800);
    await expect(page.locator('.neu-af[data-after-wide]'), 'the two-plate After').toBeVisible();
    const panes = page.locator('.neu-af .neu-bxp');
    expect(await panes.count()).toBe(2);
    const p0 = await rect(panes.nth(0)), p1 = await rect(panes.nth(1));
    expect(Math.abs(p0.x - p1.x), 'stacked in one column').toBeLessThan(2);
    expect(p1.y, 'the step you are on under the steps').toBeGreaterThan(p0.bottom);
    for (const p of [p0, p1]) expect(p.w, 'a plate spans the screen').toBeGreaterThanOrEqual(vp.width * 0.85);
    await inPlate(page.locator('.neu-af-title'), 'the title');
    expect(await noSideScroll(page)).toBe(true);
    expect(await small(page, '.neu-af'), 'controls under 44px').toEqual([]);
  });
}

// ── 3) THE QUESTIONS (Guests, Money, Food), UPRIGHT: the headline is the head of ONE plate across the screen, every answer inside it ──
const openPart = async (page, sel) => {
  await page.locator('[data-shell-tab="plan"]').click(); await page.waitForTimeout(500);
  const more = page.locator('[data-yp-more]');
  if (!(await page.locator(sel).first().isVisible()) && await more.count()) await more.click();
  await page.locator(sel).first().click(); await page.waitForTimeout(1000);
};
const QUESTIONS = [
  { name: 'Guests', open: '[data-yp-section="guests"]', ask: '.gk [data-question] .gk-q' },
  { name: 'Money', open: '[data-yp-section="budget"]', ask: '.gk [data-question] .gk-q' },
  { name: 'Food', open: '[data-yp-section="food"]', ask: '.gk [data-fg-question] .neu-vp-title' },   // measured only: Food already follows FD-IP
];
for (const vp of [A, B]) {
  for (const q of QUESTIONS) {
    test(q.name + '\'s question at ' + vp.name + ': the headline inside ONE plate across the screen, every answer and key 10px inside it', async ({ page }) => {
      await boot(page, vp);
      await openPart(page, q.open);
      const ask = page.locator(q.ask).first(); await expect(ask).toBeVisible();
      const pl = await inPlate(ask, 'the headline');
      expect(pl.w, 'the plate spans the screen').toBeGreaterThanOrEqual(vp.width * 0.85);
      const loose = await ask.evaluate((el, plate) => [...document.querySelectorAll('.gk button')].filter((b) => { const r = b.getBoundingClientRect(); return r.width > 1 && r.top >= plate.y && r.bottom <= plate.bottom && (r.left < plate.x + 10 || r.right > plate.right - 10); })
        .map((b) => b.textContent.trim().slice(0, 24)), pl);
      expect(loose, 'answers closer than 10px to the plate\'s edge').toEqual([]);
      expect(await noSideScroll(page)).toBe(true);
    });
  }
}

// ── 4) THE CALENDAR, UPRIGHT: a page with its plate, not a modal sheet with the plan showing under a scrim ──
for (const vp of [A, B]) {
  test('the Calendar at ' + vp.name + ': it is the screen (nothing of the plan under a scrim), its title, Done and days in ONE plate across it, clear of the dock', async ({ page }) => {
    await boot(page, vp);
    await openPart(page, '[data-yp-section="calendar"]');
    const sheet = page.locator('.sheet:has(> .sheet-body [data-calendar])');
    await expect(sheet).toBeVisible();
    // nothing of the plan shows anywhere on the screen: every probe point lands in the Calendar's page (or the dock)
    const stray = await page.evaluate(() => { const out = []; for (let x = 10; x < innerWidth; x += Math.floor(innerWidth / 6)) for (let y = 10; y < innerHeight; y += Math.floor(innerHeight / 8)) {
      const el = document.elementFromPoint(x, y); if (!el || !(el.closest('.sheet') || el.closest('[data-shell-tabs]'))) out.push(x + ',' + y + ' ' + (el ? el.className.toString().slice(0, 24) : '-')); } return out.slice(0, 6); });
    expect(stray, 'the plan shows past the Calendar').toEqual([]);
    const body = page.locator('.sheet:has(> .sheet-body [data-calendar]) > .sheet-body');
    const pl = await rect(body);
    expect(await body.evaluate((el) => getComputedStyle(el).boxShadow), 'the Calendar is a raised plate').not.toBe('none');
    expect(pl.w, 'the plate spans the screen').toBeGreaterThanOrEqual(vp.width * 0.85);
    const title = await rect(page.locator('#sheet-title').first());
    expect(title.x - pl.x, 'the title inside the plate').toBeGreaterThanOrEqual(10); expect(title.y - pl.y).toBeGreaterThanOrEqual(10);
    const dock = page.locator('[data-shell-tabs]');
    if (await dock.isVisible()) { const d = await rect(dock); expect(pl.bottom, 'the plate ends clear of the dock').toBeLessThanOrEqual(d.y); }
    expect(await small(page, '.sheet:has(> .sheet-body [data-calendar])'), 'controls under 44px').toEqual([]);
    expect(await noSideScroll(page)).toBe(true);
    await page.locator('.sheet-done').first().click();
    await expect(sheet, 'Done takes her back').toHaveCount(0);
  });
}
