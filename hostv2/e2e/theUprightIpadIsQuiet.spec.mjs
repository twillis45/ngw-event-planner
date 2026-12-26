// ─── THE QUIET UPRIGHT IPAD (owner 12/26/2026: "Approve the quiet iPad version"; "Keep warning"; UX_13 §1, UX_12 §1) ───
// 601 to 1023 wide, held upright: no bottom bar on any tab, a menu button that slides the sidebar in, and Next step is the question, its answers,
// "How we got these" and the one button. What left the screen is in the side view, and every row there opens what it says. The money warning stays:
// a pick under what the plan's lines cost says so; a pick that covers it says nothing. Made-up plan only (@example.com).
import fs from 'node:fs';
import { test, expect, settled, dateIn } from './fixtures.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const SHOTS = new URL('../review-shots/ipad-quiet/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const ev = (days) => ({ id: 'e2e-ipad-quiet', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(days), startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  guests: Array.from({ length: 12 }, (_, i) => g(i, i < 7 ? 'Yes' : 'Pending')), vendors: [], budget: [], timeline: [] });
const UP = [[820, 1180], [834, 1194], [744, 1133], [620, 960]];

const boot = async (page, [width, height], days = 4) => {
  await page.setViewportSize({ width, height });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev(days));
  await page.goto('?elegant=1&neu=1'); await settled(page);
  await expect(page.locator('[data-neu-calm-go]')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(1500);
  await expect(async () => { if (await page.locator('[data-neu-calm]').count()) await page.locator('[data-neu-calm-go]').click({ timeout: 2000 }); await expect(page.locator('[data-neu-calm]')).toHaveCount(0, { timeout: 2000 }); }).toPass({ timeout: 20_000 });
  await expect(page.getByRole('radiogroup', { name: 'Budget' })).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(500);
};
const side = (page) => page.locator('[data-shell-side]');
const openSide = async (page) => { if (await side(page).getAttribute('inert') != null) await page.locator('[data-shell-menu]').click(); await expect(side(page)).not.toHaveAttribute('inert', /.*/); await page.waitForTimeout(350); };
// a row's destination is a sheet, or a part's own page (.gk, the Calls page)
const OPENED = '.sheet, .gk';
const shut = async (page) => { await expect(async () => { await page.keyboard.press('Escape'); await expect(page.locator(OPENED)).toHaveCount(0, { timeout: 1000 }); }).toPass({ timeout: 10_000 }); };
// words a person sees without scrolling: on screen, painted, and not covered or inert
const words = (page) => page.evaluate(() => {
  const seen = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const n = w.currentNode, el = n.parentElement; if (!el || /SCRIPT|STYLE|NOSCRIPT/.test(el.tagName)) continue;
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    let hid = false; for (let a = el; a && a !== document.body; a = a.parentElement) { const q = a.getBoundingClientRect(), c = getComputedStyle(a); if (a.inert || ((q.width <= 2 || q.height <= 2) && c.overflow !== 'visible')) { hid = true; break; } } if (hid) continue;
    for (const m of n.data.matchAll(/\S+/g)) { if (!/[\p{L}\p{N}]/u.test(m[0])) continue;
      const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const b = r.getBoundingClientRect(); if (b.width < 2 || b.height < 4) continue;
      const x = b.x + b.width / 2, y = b.y + b.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
      const t = document.elementFromPoint(x, y); if (t && (t === el || el.contains(t) || t.contains(el))) seen.push(m[0]); } }
  return seen;
});

for (const vp of UP) {
  const at = vp.join('x');
  test('Next step at ' + at + ' is the question, its answers, How we got these and one button', async ({ page }) => {
    await boot(page, vp);
    await expect(page.locator('[data-shell-tabs]'), 'no bottom bar').toHaveCount(0);
    await expect(page.locator('[data-shell-menu]')).toBeVisible();
    await expect(side(page), 'the side view starts closed').toHaveAttribute('inert', /.*/);
    const key = page.locator('[data-shell-panebar] [data-budget-plan]');
    await expect(key, 'the one button is in the pane’s bar').toBeVisible();
    await expect(key).toContainText('Plan with $');
    const kb = await key.boundingBox(); expect(kb.y + kb.height, 'at the top of the pane').toBeLessThan(vp[1] / 6);
    await expect(page.locator('[data-budget-why] > summary')).toContainText('How we got these');
    for (const gone of ['#neu-vp-rail', '.neu-dn-prog', '[data-budget-covers]:visible', '.optnote:visible', '.tt-rib:visible', '.tt-head:visible', '.then-fold:visible', '.shell-keys:visible'])
      await expect(page.locator(gone), gone + ' is not on the screen').toHaveCount(0);
    const seen = await words(page);
    expect(seen.length, 'words on the screen (the picture has 35): ' + seen.join(' ')).toBeLessThanOrEqual(40);
    // the answers read on one line: the label at the left, the amount at the right
    for (const row of await page.getByRole('radiogroup', { name: 'Budget' }).getByRole('radio').all()) {
      const l = await row.locator('.optlabel').boundingBox(), s = await row.locator('.optsub').count() ? await row.locator('.optsub').boundingBox() : null;
      if (!s) continue;
      expect(Math.abs((s.y + s.height / 2) - (l.y + l.height / 2)), 'label and amount share a line').toBeLessThan(6);
      expect(s.x, 'the amount is at the right').toBeGreaterThan(l.x + l.width);
    }
    const q = await page.locator('.board .ask').boundingBox(), bar = await page.locator('[data-shell-panebar]').boundingBox();
    expect(Math.abs((q.x + q.width / 2) - (bar.x + bar.width / 2)), 'the question is centered').toBeLessThan(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: SHOTS + 'next-' + at + '.png' });
  });

  test('every tab at ' + at + ' has the menu button and no bottom bar', async ({ page }) => {
    await boot(page, vp);
    for (const id of ['plan', 'day', 'after', 'next']) {
      await openSide(page);
      await page.locator(`[data-shell-place="${id}"]`).click();
      // the pane's bar says which place is up (the Day draws its own page, not a .board)
      await expect(page.locator('.shell-pane-t'), id).toContainText({ plan: 'Your plan', day: 'The Day', after: 'After', next: 'Next step' }[id]);
      await expect(side(page), 'choosing a place closes the side view').toHaveAttribute('inert', /.*/);
      await expect(page.locator('[data-shell-menu]'), id).toBeVisible();
      await expect(page.locator('[data-shell-tabs]'), id + ': no bottom bar').toHaveCount(0);
    }
  });
}

test('everything that left the screen opens from the side view, at 820x1180', async ({ page }) => {
  await boot(page, UP[0]);
  await openSide(page);
  await page.screenshot({ path: SHOTS + 'side-820x1180.png' });
  for (const id of ['then', 'session', 'waiting', 'calendar']) await expect(side(page).locator(`[data-side-now="${id}"]`), id).toBeVisible();
  // the close key stands beside the plan's name
  const close = await side(page).locator('[data-shell-close]').boundingBox(), name = await side(page).locator('[data-shell-plan]').boundingBox();
  expect(close.y, 'close is on the head’s first line').toBeLessThan(name.y + name.height);
  expect(close.x).toBeGreaterThan(name.x + name.width - 1);
  await side(page).locator('[data-shell-close]').click();
  await expect(side(page)).toHaveAttribute('inert', /.*/);
  // Then, in order: opens its list; a row opens its step
  await openSide(page);
  await side(page).locator('[data-side-now="then"]').click();
  const under = side(page).locator('[data-side-under]');
  await expect(under.first()).toBeVisible();
  const n = Number(await side(page).locator('[data-side-now="then"] .srail-n').textContent());
  expect(n).toBeGreaterThan(0);
  for (let i = 0; i < n; i++) {
    await openSide(page);
    if (!await under.count()) await side(page).locator('[data-side-now="then"]').click();
    const what = await under.nth(i).textContent();
    await under.nth(i).click();
    await expect(page.locator(OPENED).first(), 'Then row opens: ' + what).toBeVisible({ timeout: 8000 });
    if (/decisions/.test(what)) await expect(page.getByText('Calls to make').filter({ visible: true }).first(), what).toBeVisible();
    await shut(page);
  }
  for (const id of ['session', 'waiting']) {
    await openSide(page);
    await side(page).locator(`[data-side-now="${id}"]`).click();
    await expect(page.locator(OPENED).first(), id + ' opens a page').toBeVisible({ timeout: 8000 });
    await shut(page);
  }
  await openSide(page);
  await side(page).locator('[data-side-now="calendar"]').click();
  await expect(page.locator('[data-calendar]')).toBeVisible({ timeout: 8000 });
  await expect(page.locator('[data-calendar]').getByRole('button', { name: /add a date/i }).first(), 'the add key').toBeVisible();
  await shut(page);
  await openSide(page);
  await side(page).locator('[data-shell-search]').click();
  await expect(page.locator('.sheet').first(), 'search').toBeVisible({ timeout: 8000 });
  await shut(page);
  await openSide(page);
  await side(page).locator('[data-settings-key]').click();
  await expect(page.locator('.sheet').getByText('Light mode'), 'the theme switch is in Settings').toBeVisible({ timeout: 8000 });
  await shut(page);
  await openSide(page);
  await side(page).locator('[data-shell-plan]').click();
  await expect(page.locator('.sheet').getByRole('button', { name: /rename/i }).first(), 'rename is under the plan switcher').toBeVisible({ timeout: 8000 });
  await shut(page);
  await openSide(page);
  await side(page).locator('.srail-prog').click();
  await expect(page.locator('.board[data-shell-view="plan"]'), 'Plan parts opens Your plan').toBeVisible();
  await openSide(page);
  await side(page).locator('.srail-g:has(.srail-prog) button:not(.srail-prog)').filter({ hasText: 'Money' }).first().click();
  await expect(page.locator('.sheet, .gk').first(), 'a part tile opens its page').toBeVisible({ timeout: 8000 });
});

test('the menu button carries the amber dot when something is late, and not otherwise', async ({ page, browser }) => {
  await boot(page, UP[0], 4);
  await expect(page.locator('[data-shell-menu] [data-shell-dot]')).toBeVisible();
  await expect(page.locator('[data-shell-menu]')).toHaveAttribute('aria-label', /\d+ late/);
  const c = await browser.newContext({ baseURL: page.url().split('?')[0] }); const p = await c.newPage();
  await boot(p, UP[0], 400);
  await expect(p.locator('[data-shell-menu]')).toBeVisible();
  await expect(p.locator('[data-shell-dot]')).toHaveCount(0);
  await openSide(p);
  await expect(side(p).locator('[data-side-now="session"] .is-late')).toHaveCount(0);
  await c.close();
});

test('the money warning stays: a cheaper pick says so, a covering pick says nothing', async ({ page }) => {
  await boot(page, UP[0]);
  const answers = page.getByRole('radiogroup', { name: 'Budget' });
  const warn = page.locator('[data-budget-under]');
  await expect(answers.getByRole('radio', { name: /Covers your plan/ })).toHaveAttribute('aria-checked', 'true');
  await expect(warn, 'the default pick covers the plan').toHaveCount(0);
  await answers.getByRole('radio', { name: /Lean/ }).click();
  await expect(warn).toHaveText(/^Less than your plan’s \$[\d,]+$/);
  await expect(warn).toBeVisible();
  expect(await warn.evaluate((el) => getComputedStyle(el).color), 'amber in dark').toBe(await page.evaluate(() => { const i = document.createElement('i'); i.style.color = 'var(--neu-c-warn)'; document.querySelector('[data-budget-under]').appendChild(i); const c = getComputedStyle(i).color; i.remove(); return c; }));
  await page.screenshot({ path: SHOTS + 'under-820x1180.png' });
  await answers.getByRole('radio', { name: /Covers your plan/ }).click();
  await expect(warn).toHaveCount(0);
  // the explanation waits behind How we got these, and it is all there
  await page.locator('[data-budget-why] > summary').click();
  await expect(page.locator('[data-budget-covers]')).toBeVisible();
  await expect(page.locator('[data-budget-line="lean"], [data-budget-line]').first()).toContainText('Less than your plan’s');
});

test('the phone at 390x844 and the sideways or large tablet at 1024x1366 keep what they had', async ({ page }) => {
  await boot(page, [390, 844]);
  await expect(page.locator('[data-shell-tabs]'), 'the phone keeps its bar').toBeVisible();
  await expect(page.locator('[data-shell-menu]')).toHaveCount(0);
  await expect(page.locator('.optnote').first()).toBeVisible();
  await expect(page.locator('[data-budget-covers]')).toBeVisible();
  await expect(page.locator('[data-budget-under]')).toHaveCount(0);
  await page.setViewportSize({ width: 1024, height: 1366 });
  await expect(page.locator('.stagewrap')).toHaveAttribute('data-shell', 'side');
  await expect(page.locator('[data-shell-menu]')).toHaveCount(0);
  await expect(page.locator('.optnote').first()).toBeVisible();
  await expect(page.locator('[data-budget-covers]')).toBeVisible();
  await expect(side(page).locator('[data-side-now], [data-shell-close]')).toHaveCount(0);
  // turned upright on a narrower screen, the same page turns quiet without a reload
  await page.setViewportSize({ width: 820, height: 1180 });
  await expect(page.locator('.stagewrap')).toHaveAttribute('data-shell', 'pane');
  await expect(page.locator('[data-budget-covers]:visible')).toHaveCount(0);
});
