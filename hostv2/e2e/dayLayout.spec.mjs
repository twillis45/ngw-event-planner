// ─── THE LIVE DAY'S LAYOUT (owner 12/26/2026: "yes, build them in that order with pictures first"; "go with recommendations") ──────────
// At every width the host has: the moment's name is read in full, Done is always under the finger (at load and after the confirmation
// arrives), the next two moments and ONE "The whole day" row follow, the row opens every moment with its name whole, and the screen
// carries no "Start to finish" card and no day-wide "behind" count. Upright the screen stacks; on its side the two stand beside.
import fs from 'node:fs';
import { test, expect, settled, goToStage } from './fixtures.mjs';
import { bootDay } from './theDayParityFixture.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const SIZES = [
  { n: 'phone', width: 390, height: 844, side: 'under', fits: true },
  { n: 'small phone', width: 375, height: 667, side: 'under' },
  { n: 'phone on its side', width: 860, height: 430, side: 'short' },
  { n: 'iPad upright', width: 820, height: 1180, side: 'under' },
  { n: '13-inch upright', width: 1024, height: 1366, side: 'under' },
  { n: 'iPad on its side', width: 1194, height: 834, side: 'beside' },
  { n: 'laptop', width: 1440, height: 900, side: 'beside' },
];
const box = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; });
// under the finger: inside the window, and the point at its middle is it
const reachable = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); const at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return r.top >= 0 && r.bottom <= innerHeight && !!at && (at === el || el.contains(at)); });
// how much of one box lies on another, in square pixels, counting only what the board shows of the second (it scrolls)
const lies = (page, over, under) => page.evaluate(([a, b]) => { const top = document.querySelector(a); if (!top) return 0; const t = top.getBoundingClientRect(); const c = document.querySelector('.app').getBoundingClientRect();
  return Math.round([...document.querySelectorAll(b)].reduce((sum, el) => { const r = el.getBoundingClientRect(); const w = Math.min(t.right, r.right, c.right) - Math.max(t.left, r.left, c.left); const h = Math.min(t.bottom, r.bottom, c.bottom) - Math.max(t.top, r.top, c.top); return sum + (w > 0 && h > 0 ? w * h : 0); }, 0)); }, [over, under]);
const cut = (loc) => loc.evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).map((e) => e.textContent.slice(0, 30)));

for (const vp of SIZES) {
  test('the live day, ' + vp.n + ' ' + vp.width + 'x' + vp.height, async ({ page }) => {
    await bootDay(page, vp);
    const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
    await goToStage(page, 'The Day');
    await settled(page);
    const done = page.locator('[data-neu-live-done]');
    const name = page.locator('[data-neu-live-day] .neu-dial-t');
    await expect(name).toContainText('First plates off the grill');
    expect(await cut(page.locator('[data-neu-dial-name] > span')), 'the name is whole').toEqual([]);
    expect(await reachable(name), 'the name is on the first screen').toBe(true);
    expect(await reachable(done), 'Done is under the finger').toBe(true);
    const n = await box(name); const d = await box(done);
    expect(n.b <= d.y || n.r <= d.x || d.r <= n.x, 'Done does not lie on the name').toBe(true);
    // the key lies on nothing: no other control's middle is under it
    expect(await page.evaluate(() => [...document.querySelectorAll('[data-neu-live-day] button, [data-neu-live-day] [role="button"]')].filter((el) => { const r = el.getBoundingClientRect();
      const at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!at && !!at.closest('[data-neu-live-done]') && !el.matches('[data-neu-live-done]'); }).length), 'Done covers no control').toBe(0);
    await expect(page.locator('[data-neu-live-next]')).toHaveCount(2);
    await expect(page.locator('[data-neu-day-whole]')).toHaveCount(1);
    await expect(page.locator('[data-neu-day-path], [data-day-path], [data-neu-live-behind]')).toHaveCount(0);
    const side = await box(page.locator('[data-neu-live-side]')); const now = await box(page.locator('[data-neu-live-now]'));
    if (vp.side === 'beside') expect(side.x, 'beside the moment').toBeGreaterThanOrEqual(now.r);
    else if (vp.side === 'under') expect(side.y, 'under the moment').toBeGreaterThanOrEqual(now.b);
    // a short screen: the moment's column is laid out by its parts (no box of its own), so the face is what they stand beside
    else expect(side.x, 'a short screen: the next two beside the face').toBeGreaterThanOrEqual((await box(page.locator('[data-neu-live-day] .neu-dial'))).r);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing runs off the side').toBe(true);
    // the hour numbers round the face stop short of the name
    const nm = await box(page.locator('[data-neu-dial-name]'));
    const nearest = await page.locator('[data-neu-live-day] .neu-dial-tick b').evaluateAll((els, n) => Math.min(...els.filter((e) => e.textContent).map((e) => { const r = e.getBoundingClientRect(); return Math.max(n.y - r.bottom, r.top - n.b, n.x - r.right, r.left - n.r); })), nm);
    expect.soft(nearest, 'air between the hour numbers and the name').toBeGreaterThanOrEqual(TOK.space.gapTight);
    // a next moment is read across, never stacked a word to a line
    expect.soft(await page.locator('[data-neu-live-next]').evaluateAll((els) => els.filter((e) => e.querySelector('.neu-live-what').getBoundingClientRect().width < e.getBoundingClientRect().width / 2).length), 'the name has at least half its row').toBe(0);
    if (vp.fits) {
      // on a 390x844 phone both next moments and the whole-day row are on the first screen, above the places bar
      const bar = await box(page.locator('.shell-tabs'));
      for (const l of [page.locator('[data-neu-live-next]').nth(0), page.locator('[data-neu-live-next]').nth(1), page.locator('[data-neu-day-whole]')]) expect.soft((await box(l)).b, 'above the places bar').toBeLessThanOrEqual(bar.y);
    }
    // the confirmation never lies on the key
    await done.click();
    await expect(page.locator('.toast-undo')).toBeVisible();
    await page.waitForTimeout(TOK.input.repeatTapMs);
    expect(await reachable(done), 'Done is still under the finger with the confirmation up').toBe(true);
    for (const what of ['[data-neu-live-done]', '.neu-live-now .neu-dial', '[data-neu-dial-name]', '[data-neu-live-next]', '[data-neu-day-whole]']) expect.soft(await lies(page, '.toast', what), 'the confirmation lies on ' + what).toBe(0);
    // ONE ROW OPENS THE WHOLE DAY
    await page.locator('[data-neu-day-whole]').click();
    const sheet = page.locator('[data-neu-whole-sheet]');
    await expect(sheet).toBeVisible();
    await sheet.locator('[data-neu-vpd-earlier]').click();   // moments before the one on fold (12/26/2026)
    await expect(sheet.locator('[data-neu-vpd-row]')).toHaveCount(17);
    expect(await sheet.locator('.neu-vpd-row-t').evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth).length), 'names wrap').toBe(0);
    expect(await reachable(sheet.locator('[data-neu-whole-close]')), 'Close is under the finger').toBe(true);
    // a short screen still shows a list, not one row: three moments at least are whole on the screen
    expect.soft(await sheet.locator('.neu-vp-day-scroll').evaluate((c) => { const b = c.getBoundingClientRect(); return [...c.querySelectorAll('[data-neu-vpd-row]')].filter((e) => { const r = e.getBoundingClientRect(); return r.top >= b.top - 1 && r.bottom <= Math.min(b.bottom, innerHeight) + 1; }).length; }), 'whole rows in view').toBeGreaterThanOrEqual(3);
    // the page's own name stays under the list
    expect.soft(await page.evaluate(() => { const d = document.querySelector('[data-neu-whole-sheet]'); const b = d.getBoundingClientRect();
      // the titles take no pointer, so ask what is painted by letting them take one
      return [...document.querySelectorAll('body *')].filter((t) => !d.contains(t) && !t.contains(d) && t.childElementCount === 0 && t.textContent.trim() === 'The Day').some((t) => {
        const a = t.getBoundingClientRect(); const x = Math.max(a.left, b.left), y = Math.max(a.top, b.top), r = Math.min(a.right, b.right), m = Math.min(a.bottom, b.bottom); if (r <= x || m <= y) return false;
        t.style.pointerEvents = 'auto'; const at = document.elementFromPoint((x + r) / 2, (y + m) / 2); t.style.pointerEvents = ''; return t === at; }); }), 'The Day is drawn over the list').toBe(false);
    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);
    await page.locator('[data-neu-day-whole]').click();
    await page.locator('[data-neu-vpd-row="r11"]').click();
    await expect(sheet).toHaveCount(0);
    await expect(name).toContainText('Spades table');
  });
}

test('the live day, phone: the last card scrolls clear of the places bar', async ({ page }) => {
  await bootDay(page, { width: 390, height: 844 });
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await goToStage(page, 'The Day');
  await settled(page);
  const last = page.getByText(/already run/).first();
  await last.evaluate((el) => { for (let p = el.parentElement; p; p = p.parentElement) p.scrollTop = p.scrollHeight; });
  expect(await reachable(page.getByText(/past their window/).first()), 'the warning is above the bar').toBe(true);
  expect(await reachable(last), 'and so is the line under it').toBe(true);
});

// Item 14 (owner 12/26/2026, "Stack the 13-inch Day like the 11-inch"): upright, a 13-inch keeps the sidebar and stacks, and the dial is not squeezed.
for (const [width, height] of [[820, 1180], [1024, 1366], [1032, 1376]]) test('the live day stacks upright with its date whole, ' + width + 'x' + height, async ({ page }) => {
  await bootDay(page, { width, height });
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await goToStage(page, 'The Day');
  await settled(page);
  if (width >= 1024) await expect(page.locator('[data-shell-side]')).toBeVisible();
  const side = await box(page.locator('[data-neu-live-side]')); const now = await box(page.locator('[data-neu-live-now]'));
  expect(side.y, 'the next two sit under the moment').toBeGreaterThanOrEqual(now.b);
  expect((await box(page.locator('[data-neu-dial]').first())).w, 'the dial is wider than a third of its column').toBeGreaterThan(now.w / 3);
  expect(await cut(page.locator('.neu-vp-top .eyebrow')), 'the date is whole').toEqual([]);
});

// (667x375 draws no face since 12/30/2026: theLiveDayDialIsTheMiddleSize holds it.) The hour numbers go round the face and the turn keys stand beside it: no number is drawn over a key at any turn, and the face is never squeezed by the keys (12/29/2026).
for (const [width, height] of [[390, 844], [375, 667], [360, 780], [320, 568], [240, 520], [195, 422]]) test('the hour numbers clear the turn keys, ' + width + 'x' + height, async ({ page }) => {
  await bootDay(page, { width, height });
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await goToStage(page, 'The Day');
  await settled(page);
  await page.locator('.neu-dial').evaluate((n) => n.scrollIntoView({ block: 'center' }));
  const over = [];
  for (let k = 0; k < 17; k++) {
    over.push(...await page.evaluate((k) => { const keys = [...document.querySelectorAll('.neu-dial-turn > button')].map((e) => e.getBoundingClientRect());
      return [...document.querySelectorAll('.neu-dial-tick b')].filter((e) => e.textContent).filter((e) => { const q = document.createRange(); q.selectNodeContents(e); const r = q.getBoundingClientRect();
        return keys.some((u) => r.left < u.right && r.right > u.left && r.top < u.bottom && r.bottom > u.top); }).map((e) => 'turn ' + k + ' ' + e.textContent); }, k));
    await page.locator('.neu-dial-well').click();
    await page.waitForTimeout(450);
  }
  expect(over, 'hour numbers over a turn key').toEqual([]);
  expect(await page.locator('.neu-dial-well').evaluate((w) => { const b = w.getBoundingClientRect(); return [...w.querySelectorAll('.neu-dial-phase, .neu-dial-sub, .neu-dial-who')].filter((e) => { const r = e.getBoundingClientRect(); return r.top < b.top || r.bottom > b.bottom || r.left < b.left || r.right > b.right; }).map((e) => e.className); }), 'the face holds its words').toEqual([]);
});
