// ─── THE QUIET UPRIGHT IPAD (owner 12/26/2026: "Approve the quiet iPad version"; "Keep warning"; UX_13 §1, UX_12 §1) ───
// 601 to 1023 wide, held upright: no bottom bar on any tab, a menu button that slides the sidebar in, and Next step is the question, its answers,
// "How we got these" and the one button. What left the screen is in the side view, and every row there opens what it says. The money warning stays:
// a pick under what the plan's lines cost says so; a pick that covers it says nothing. Made-up plan only (@example.com).
import fs from 'node:fs';
import { test, expect, settled, dateIn, quietDateIn } from './fixtures.mjs';
import { loadRootLib } from './rootLibKit.mjs';
const { PICK_THE_DAY } = await loadRootLib('eventDates.js', { bundle: true });

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const SHOTS = new URL('../review-shots/ipad-quiet/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const ev = (days) => ({ id: 'e2e-ipad-quiet', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(days), startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  guests: Array.from({ length: 12 }, (_, i) => g(i, i < 7 ? 'Yes' : 'Pending')), vendors: [], budget: [], timeline: [] });
const UP = [[820, 1180], [834, 1194], [744, 1133], [620, 960]];
// The "Covers your plan" row needs tiers with no date premium: on 1/1 All-out reaches the plan's own figure and the row is rightly not drawn.
const PRICED = { date: quietDateIn(4) };

const boot = async (page, [width, height], days = 4, extra = {}, ready = page.getByRole('radiogroup', { name: 'Budget' })) => {
  await page.setViewportSize({ width, height });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, { ...ev(days), ...extra });
  await page.goto('?elegant=1&neu=1'); await settled(page);
  if (extra.date !== '') await expect(page.locator('[data-neu-calm-go]')).toBeVisible({ timeout: 15_000 });   // no day, no calm top
  await page.waitForTimeout(1500);
  await expect(async () => { if (await page.locator('[data-neu-calm]').count()) await page.locator('[data-neu-calm-go]').click({ timeout: 2000 }); await expect(page.locator('[data-neu-calm]')).toHaveCount(0, { timeout: 2000 }); }).toPass({ timeout: 20_000 });
  await expect(ready).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(500);
};
const side = (page) => page.locator('[data-shell-side]');
const openSide = async (page) => { if (await side(page).getAttribute('inert') != null) await page.locator('[data-shell-menu]').click(); await expect(side(page)).not.toHaveAttribute('inert', /.*/); await page.waitForTimeout(350); };
// a row's destination is a sheet, or a part's own page (.gk, the Calls page)
const OPENED = '.sheet, .gk, .palette-scrim';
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
    const lit = await page.locator('[data-shell-panebar] [data-shell-cta] .cta').boundingBox(), menu = await page.locator('[data-shell-menu]').boundingBox();
    expect(Math.abs((lit.y + lit.height / 2) - (menu.y + menu.height / 2)), 'the lit key stands on the menu button’s line').toBeLessThan(2);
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
  test.setTimeout(120_000);   // a walk of every row, open and shut each time: it needs longer than one screen's test, as the walks below do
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
    await expect(page.locator('[data-shell-menu]'), id + ': closing the page hands focus to the menu button').toBeFocused();
  }
  await openSide(page);
  await side(page).locator('[data-side-now="calendar"]').click();
  await expect(page.locator('[data-calendar]')).toBeVisible({ timeout: 8000 });
  await expect(page.locator('[data-calendar]').getByRole('button', { name: /add a date/i }).first(), 'the add key').toBeVisible();
  await shut(page);
  await openSide(page);
  await side(page).locator('[data-shell-search]').click();
  await expect(page.locator('.palette-scrim'), 'search').toBeVisible({ timeout: 8000 });
  await shut(page);
  await openSide(page);
  await side(page).locator('[data-settings-key]').click();
  await page.locator('.sheet').getByRole('button', { name: /^Look & sound/ }).click();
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
  await side(page).locator('[data-shell-place="next"]').click();   // on Your plan the page itself draws the tiles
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
  await boot(page, UP[0], 4, PRICED);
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

test('a plan with no day at 820x1180: its key stands on the menu button’s line and its title is centered under the question', async ({ page }) => {
  await boot(page, [820, 1180], 4, { date: '' }, page.locator('[data-shell-cta] .cta', { hasText: PICK_THE_DAY }));
  const mid = async (l) => { const b = await l.evaluate((el) => { const r = document.createRange(); r.selectNodeContents(el); const q = r.getBoundingClientRect(), e = el.getBoundingClientRect(); return { x: q.x + q.width / 2, y: e.y + e.height / 2 }; }); return b; };
  const key = await mid(page.locator('[data-shell-cta] .cta')), menu = await mid(page.locator('[data-shell-menu]'));
  const ask = await mid(page.locator('.board .ask')), title = await mid(page.locator('.board .hero-card h3').first());
  expect(Math.abs(key.y - menu.y), 'the key is on the menu button’s line').toBeLessThan(2);
  expect(Math.abs(title.x - ask.x), 'the title is under the middle of the question').toBeLessThan(2);
});

test('the phone at 390x844 and the sideways or large tablet at 1024x1366 keep what they had', async ({ page }) => {
  await boot(page, [390, 844], 4, PRICED);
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

// EVERY ROW OPENS ITS DESTINATION: a row in the side view must open the same page as the wide screen's own control for that thing (the Then list, the
// Calls row, the two tiles' words). Both are read off the screen, so no page title is typed here. `seed` adds unconfirmed vendors so Waiting has two kinds.
// the next layout up (13" iPad upright): the same single-pane sheets under the same titles, so two destinations compare by name
const WIDE = [1024, 1366];
const where = async (page, what = 'a page') => {
  await expect(page.locator(OPENED).filter({ visible: true }).last(), what + ' opens').toBeVisible({ timeout: 8000 });
  await page.waitForTimeout(600);
  // three panes (1024 and up): the page is the list, and its first item is docked beside it under the item's own name; the page is what the row opened
  const docked = await page.locator('[data-parts-beside]').count();
  const top = page.locator(docked ? '.gk' : OPENED).filter({ visible: true }).last();
  return top.evaluate((el) => (el.matches('.palette-scrim') ? 'Search' : ((el.querySelector('#sheet-title') || el.querySelector('h1, h2, h3'))?.textContent || '').trim()));
};
const SEEDS = [
  ['replies out', {}],
  ['replies and vendors out', { vendors: ['DJ', 'Catering', 'Photography'].map((c, i) => ({ id: 'v' + i, name: 'Example ' + c, category: c, status: 'contacted', email: 'v' + i + '@example.com' })) }],
];
for (const [label, extra] of SEEDS) {
  test('each Then, Today and Waiting row opens what the wide screen opens: ' + label, async ({ page, browser }) => {
    test.setTimeout(180_000);
    await boot(page, UP[0], 4, extra);
    const c = await browser.newContext({ baseURL: page.url().split('?')[0] }); const w = await c.newPage();
    await boot(w, WIDE, 4, extra);
    const pairs = [];
    const both = async (what, up, wide) => {
      await openSide(page); await up(); const a = await where(page, what); await shut(page);
      await wide(); const b = await where(w, what + ' on the wide screen'); await shut(w);
      pairs.push(what + ' -> ' + a);
      expect(a, what + ' has a named page').not.toBe('');
      expect(a, what + ' opens what the wide screen opens').toBe(b);
    };
    const group = async (id) => { await openSide(page); if (await side(page).locator(`[data-side-now="${id}"]`).getAttribute('aria-expanded') === 'false') await side(page).locator(`[data-side-now="${id}"]`).click(); };
    await group('then');
    const thens = await side(page).locator('[data-side-under]').evaluateAll((els) => els.map((e) => ({ id: e.getAttribute('data-side-under'), t: e.querySelector('.srail-l').textContent })));
    for (const r of thens) {
      await both('Then row ' + r.t, async () => { await group('then'); await side(page).locator(`[data-side-under="${r.id}"]`).click(); },
        () => (r.id === 'calls' ? w.locator('[data-panel-calls]') : w.locator('.ef-list .ef-row:not(.panel-calls)').filter({ hasText: r.t }).first()).click());
    }
    await both('Today’s session', () => side(page).locator('[data-side-now="session"]').click(), () => w.locator('[data-dn-tile="session"] small').getByRole('button').first().click());
    const kinds = w.locator('[data-dn-tile="waiting"] small').getByRole('button');
    const n = await kinds.count();
    expect(n, 'the seed has someone to wait on').toBeGreaterThan(label === 'replies out' ? 0 : 1);
    for (let i = 0; i < n; i++) {
      await both('Waiting ' + i, async () => {
        if (n === 1) { await side(page).locator('[data-side-now="waiting"]').click(); return; }
        await group('waiting');
        await side(page).locator('[data-side-now="waiting"] ~ [data-side-under]').nth(i).click();
      }, () => kinds.nth(i).click());
    }
    console.log('ROWS ' + label + '\n  ' + pairs.join('\n  '));
    await c.close();
  });
}

test('each part tile and each row under it opens what the same row opens on the wide screen', async ({ page, browser }) => {
  test.setTimeout(240_000);
  await boot(page, UP[0]);
  const c = await browser.newContext({ baseURL: page.url().split('?')[0] }); const w = await c.newPage();
  await boot(w, WIDE);
  await openSide(page);
  const rows = await side(page).locator('[data-shell-row]').evaluateAll((els) => els.map((e) => {
    for (const a of ['data-side-section', 'data-yp-part', 'data-settings-key', 'data-shell-search', 'data-shell-plan']) if (e.hasAttribute(a)) return `[${a}${e.getAttribute(a) ? `="${e.getAttribute(a)}"` : ''}]`;
    return e.hasAttribute('data-side-now') || e.hasAttribute('data-shell-place') || e.hasAttribute('data-side-prog') || e.hasAttribute('data-shell-close') ? null : `[aria-label="${e.getAttribute('aria-label')}"]`;
  }).filter(Boolean));
  expect(rows.length).toBeGreaterThan(5);
  const pairs = [];
  for (const sel of rows) {
    await openSide(page); await side(page).locator(sel).click(); const a = await where(page, sel); await shut(page);
    await side(w).locator(sel).click(); const b = await where(w, sel + ' on the wide screen'); await shut(w);
    pairs.push(sel + ' -> ' + a);
    expect(a, sel + ' has a named page').not.toBe('');
    expect(a, sel + ' opens what the wide screen opens').toBe(b);
  }
  console.log('TILES\n  ' + pairs.join('\n  '));
  await c.close();
});

// UX_13 §1: no bottom bar on an upright iPad; the menu button and the side view replace it. So a full page (Guests, Messages, a part's page) never
// covers the button, the side view opens OVER the page, and a place picked there leaves the page. (Sheets are not full pages: they have Done.)

// THE MENU BUTTON SHARES THE WAY BACK'S LINE (owner 12/27/2026): under a full page the menu stands first, "Your plan" after it, the page's key far
// right; no page drops down for it. Both looks: the default one and the depth look.
const LOOKS = [['the depth look', '?elegant=1&neu=1'], ['the default look', '?elegant=1']];
const FULL = '[data-guests-kit], [data-parts-kit]';
const hit = (page, sel) => page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return 'missing'; const r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return t && e.contains(t) ? 'reachable' : 'covered by ' + (t ? t.className : 'nothing'); }, sel);
// What the top line of the open full page owes, as a list of failures.
const topLine = (page) => page.evaluate((FULL) => {
  const menu = document.querySelector('button[data-shell-menu]').getBoundingClientRect();
  const kit = [...document.querySelectorAll(FULL)].pop();
  const back = kit.querySelector('.navbar .backbtn').getBoundingClientRect();
  const out = [];
  const top = kit.getBoundingClientRect().top - document.querySelector('.stagewrap').getBoundingClientRect().top;
  if (Math.abs(top) > 1) out.push('the page drops ' + Math.round(top));
  if (menu.height < 44 || menu.width < 44 || back.height < 44) out.push('under 44: ' + [menu.width, menu.height, back.height].map(Math.round));
  const off = (back.top + back.height / 2) - (menu.top + menu.height / 2);
  if (Math.abs(off) > 2) out.push('not one line: ' + Math.round(off));
  if (back.left - menu.right < 8) out.push('gap ' + Math.round(back.left - menu.right));
  for (const e of kit.querySelectorAll('button, a, input, h1, h2, h3')) {
    const r = e.getBoundingClientRect();
    if (!r.width || e.closest('[inert]') || getComputedStyle(e).visibility === 'hidden') continue;
    if (r.left < menu.right && r.right > menu.left && r.top < menu.bottom && r.bottom > menu.top) out.push('under the menu: ' + (e.textContent || e.tagName).slice(0, 30));
    if (e.closest('.gk-app > .action') && (r.left < back.right + 8 || r.right > innerWidth - 8)) out.push('the page key: ' + Math.round(r.left) + ' to ' + Math.round(r.right));
    if (e.closest('.gk-app > .action')) for (const h of kit.querySelectorAll('h1, .lt')) { const t = h.getBoundingClientRect(); if (t.width && !h.closest('[inert]') && r.left < t.right && r.right > t.left && r.top < t.bottom - 2 && r.bottom > t.top + 2) out.push('the page key over the name: ' + h.textContent.slice(0, 30)); }
  }
  return out;
}, FULL);

for (const [look, q] of LOOKS) for (const [w, h] of [[601, 900], [834, 1194]]) {
  test(`the menu button and the side view are reachable from every full page, ${look}, at ${w}x${h}`, async ({ page }) => {
    test.setTimeout(240_000);
    await boot(page, [w, h]);
    await page.goto(q); await settled(page); await page.waitForTimeout(1500);
    await openSide(page);
    const rows = await side(page).locator('[data-side-section], [data-yp-part]').evaluateAll((els) => els.map((e) => (e.hasAttribute('data-side-section') ? `[data-side-section="${e.getAttribute('data-side-section')}"]` : `[data-yp-part="${e.getAttribute('data-yp-part')}"]`)));
    await page.keyboard.press('Escape'); await page.waitForTimeout(500);   // the default look's side view has no close key
    const seen = [], owes = [];
    for (const sel of rows) {
      await openSide(page); await side(page).locator(sel).click(); await page.waitForTimeout(900);
      if (await page.locator(FULL).count()) {
        seen.push(sel);
        expect(await hit(page, 'button[data-shell-menu]'), sel + ': the menu button').toBe('reachable');
        owes.push(...(await topLine(page)).map((o) => sel + ': ' + o));
        await openSide(page);
        await side(page).locator('[data-shell-place="next"]').scrollIntoViewIfNeeded();   // the side view keeps its scroll from the row picked before
        expect(await hit(page, '[data-shell-side] [data-shell-place="next"]'), sel + ': the side view is over the page').toBe('reachable');
        await side(page).locator('[data-shell-place="next"]').click();
        await expect(page.locator(FULL), sel + ': picking a place leaves the page').toHaveCount(0);
      } else await shut(page);
    }
    console.log('FULL PAGES ' + seen.join(' '));
    expect(owes).toEqual([]);
    expect(seen.length, 'full pages walked').toBeGreaterThan(8);
  });
}

for (const [look, q] of LOOKS)
  test(`Guests with "Plan for 120" keeps the menu, the way back and the key on one line, ${look}, at 601x900`, async ({ page }) => {
    test.setTimeout(90_000);
    await boot(page, [601, 900], 4, { guestEstimate: undefined, guestCountSource: undefined, guests: Array.from({ length: 120 }, (_, i) => g(i, i % 2 ? 'Yes' : 'Pending')) });
    await page.goto(q); await settled(page); await page.waitForTimeout(1500);
    await openSide(page); await side(page).locator('[data-side-section="guests"]').click(); await page.waitForTimeout(1200);
    await expect(page.getByRole('button', { name: /^Plan for 120/ })).toBeVisible();
    expect(await topLine(page)).toEqual([]);
    expect(await page.getByRole('button', { name: /^Plan for 120/ }).evaluate((e) => Math.round(innerWidth - e.getBoundingClientRect().right)), 'the key is at the far right').toBeLessThanOrEqual(48);
  });

// A LONG PAGE KEY STOPS SHORT OF THE WAY BACK (review 12/27/2026: "Get Lakeside Pavilion of Greater Springfield's insurance" covered "Your plan").
const LONG = 'Lakeside Pavilion of Greater Springfield';
for (const [look, q] of LOOKS)
  test(`a page key with a long vendor name leaves the way back whole, ${look}, at 601x900`, async ({ page }) => {
    test.setTimeout(90_000);
    await boot(page, [601, 900], 40, { venue: LONG, venueKind: 'venue', venueConfirmed: true, vendors: [{ id: 'v1', name: LONG, category: 'Venue', status: 'Confirmed', cost: 900, deposit: 200, depositPaid: true, balancePaid: true }] });
    await page.goto(q); await settled(page); await page.waitForTimeout(1500);
    let found = 0; const owes = [];
    for (const sec of ['vendors', 'venue']) {
      await openSide(page); await side(page).locator(`[data-side-section="${sec}"]`).click(); await page.waitForTimeout(1200);
      found += await page.locator('.gk-app > .action button', { hasText: LONG }).count();
      owes.push(...(await topLine(page)).map((o) => sec + ': ' + o));
      await openSide(page); await side(page).locator('[data-shell-place="next"]').scrollIntoViewIfNeeded(); await side(page).locator('[data-shell-place="next"]').click(); await page.waitForTimeout(700);
    }
    if (!q.includes('neu=1')) expect(found, 'a page key names the vendor').toBeGreaterThan(0);   // the depth look draws no page key on these two pages
    expect(owes).toEqual([]);
  });

const FOOD_SET = { grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', game_day: 'No — cookout only', fire_type: 'Charcoal grill', shade_seating: 'Pop-up canopies + chairs', music: 'Curated playlist + good speaker' };
// A POP-UP OVER A FULL PAGE OWNS THE SCREEN (review 12/27/2026: the menu stayed live over Add names, and picking a place lost the typed name).
for (const [look, q] of LOOKS)
  test(`a pop-up over a full page takes the menu button out of reach, ${look}, at 601x900`, async ({ page }) => {
    test.setTimeout(90_000);
    await boot(page, [601, 900], 4, { foodChoices: FOOD_SET, dietaryNoted: true, allergiesNoted: true });   // the food questions answered, so its page draws the guests key
    await page.goto(q); await settled(page); await page.waitForTimeout(1500);
    await openSide(page); await side(page).locator('[data-side-section="guests"]').click(); await page.waitForTimeout(1200);
    const shutPop = async () => { for (let i = 0; i < 3 && await page.locator('.gk-sheet').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); } await expect(page.locator('.gk-sheet')).toHaveCount(0); };
    for (const name of ['Add names', 'More']) {
      await page.locator(`[data-guests-kit] .pageacts button[aria-label="${name}"]`).click();
      await expect(page.locator('.gk-sheet')).toBeVisible(); await page.waitForTimeout(500);
      expect(await hit(page, 'button[data-shell-menu]'), name).not.toBe('reachable');
      await shutPop();
      expect(await hit(page, 'button[data-shell-menu]'), 'back after ' + name).toBe('reachable');
    }
    if (!q.includes('neu=1')) return;
    await openSide(page); await side(page).locator('[data-side-section="food"]').click(); await page.waitForTimeout(1200);
    await page.locator('[data-parts-kit] [data-guests-key="dietary"]').first().click(); await page.waitForTimeout(800);
    await expect(page.getByRole('dialog', { name: 'Guests and what they eat' })).toBeVisible();
    expect(await hit(page, 'button[data-shell-menu]'), 'Guests and what they eat').not.toBe('reachable');
  });
