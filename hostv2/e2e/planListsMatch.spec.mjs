// ─── ONE PLAN LIST (?neu=1; owner, 12/15/2026: "the menu that doesn't match") ─────────────────────────────────────────────────
// The Your plan PAGE and the sidebar's "Your plan" tiles are the same doors. Before the fix the rail drew its own subset:
// the CSS hid every group after the first, the label was cut at " & " ("Space & helpers" -> "Space"), and Risks, Messages, Split
// and More were not there. Both now read ONE ordered list (src/planDoors.js). This spec reads the ordered doors from each
// place, for the same seeded plan, and asserts: the same doors, in the same order, with the same one-word key and full label,
// the same group headings, and that every button's accessible name carries its full label. No omissions are allowed.
// Views: the rail's tiles are read on Next step, with a section's sheet open, on The Day and on After; on Your plan itself the
// page IS the list (the rail's copy is hidden there on purpose) and that case is asserted too.
import { test, expect } from '@playwright/test';
import { settled, dateIn, openShellMenu } from './fixtures.mjs';
import { STATUS } from '../src/statusLegend.js';
import { PASS_DOOR, SIDEBAR_DOORS } from '../src/planDoorIds.js';

const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const COOKOUT = { id: 'e2e-plan-list', name: 'Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(20), startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  guests: Array.from({ length: 12 }, (_, i) => g(i, i < 7 ? 'Yes' : 'Pending')), vendors: [], timeline: [],
  budget: [{ id: 'food', category: 'Food', budgeted: 600, actual: 150 }] };
const TRIP = { id: 'e2e-plan-list-trip', name: 'Anniversary in Cancún', type: 'Couples Trip', date: dateIn(90), endDate: dateIn(95),
  createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), venueCity: 'Cancún', venueState: '', venueCountry: 'MX',
  guestMode: 'count', guestEstimate: 2, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [] };

const boot = async (browser, ev, vp, theme) => {
  const ctx = await browser.newContext({ viewport: vp, hasTouch: vp.width < 1024 });
  const page = await ctx.newPage();
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
  await page.goto('./?neu=1&noanalytics=1' + (theme ? '&theme=' + theme : '')); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  return { ctx, page };
};

// Owner 12/26/2026, "Build the compact grid": beside the sidebar the page draws no key for a door the sidebar already has (SIDEBAR_DOORS).
// Owner 1/2/2027, the Pass mockup: the Pass is a door of the one list in every drawing, the rail's too, so it is compared like the rest; More / Fewer
// is a text link under the keys, not a key.
const PAGE_BTN = '.board[data-shell-view="plan"] [data-yp-group] .yp-row';
const RAIL_SCOPE = '.srail .srail-g:has(.srail-prog)';
const RAIL_BTN = RAIL_SCOPE + ' > .srail-row';

// the ordered list of one place: groups (title, whether it is drawn) and doors (id, key, label, accessible name)
const read = async (page, where) => {
  const btn = where === 'page' ? PAGE_BTN : RAIL_BTN;
  const raw = await page.evaluate(([w, btnSel, scope]) => {
    const vis = (e) => { if (!e || !e.getClientRects().length) return false; const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
    const id = (e) => e.hasAttribute('data-yp-more') ? 'more' : e.getAttribute('data-yp-part') ? 'part:' + e.getAttribute('data-yp-part') : (e.getAttribute('data-yp-section') || e.getAttribute('data-side-section'));
    const label = (e) => { const ls = [...e.querySelectorAll(w === 'page' ? '.yp-name' : '.srail-l')]; const l = ls[ls.length - 1]; if (!l) return ''; const c = l.cloneNode(true); c.querySelectorAll('small, .srail-note').forEach((x) => x.remove()); return c.textContent.trim().replace(/\s+/g, ' '); };
    const doors = [...document.querySelectorAll(btnSel)].filter(vis).map((e) => ({ id: id(e), key: (e.querySelector('.neu-yp-key') || {}).textContent || '', label: label(e), group: null, clipped: (() => { const k = e.querySelector('.neu-yp-key'); if (!k || w !== 'rail') return false; const a = k.getBoundingClientRect(), b = e.getBoundingClientRect(); return k.scrollWidth > k.clientWidth + 1 || a.bottom > b.bottom || a.left < b.left || a.right > b.right + 0.5; })() }));
    // headings drawn in the list: the page's h3s, the rail's [data-plan-group] headings (the first group's heading is the "Your plan" line / sr-only "Sections")
    const heads = w === 'page'
      ? [...document.querySelectorAll('.board[data-shell-view="plan"] [data-yp-group] .yp-gt')].filter(vis).map((h) => h.textContent.trim())
      : [...document.querySelectorAll(scope + ' [data-plan-group]')].filter(vis).map((h) => h.textContent.trim());
    return { doors, heads };
  }, [where, btn, RAIL_SCOPE]);
  const names = [];
  const n = await page.locator(btn).count();
  for (let i = 0; i < n; i++) {
    const b = page.locator(btn).nth(i);
    if (!(await b.isVisible())) continue;
    const snap = await b.ariaSnapshot();
    names.push((/button "([^"]*)"/.exec(snap) || [])[1] || '');
  }
  raw.doors.forEach((d, i) => { d.name = names[i] || ''; });
  return raw;
};

const same = (tiles, pg, ctx) => {
  const rail = { heads: tiles.heads, doors: tiles.doors.filter((d) => !SIDEBAR_DOORS.includes(d.id)) };
  expect(rail.doors.map((d) => d.id), ctx + ': same doors, same order').toEqual(pg.doors.map((d) => d.id));
  expect(rail.doors.map((d) => d.key), ctx + ': same one-word keys').toEqual(pg.doors.map((d) => d.key));
  expect(rail.doors.map((d) => d.label), ctx + ': same full labels').toEqual(pg.doors.map((d) => d.label));
  expect(rail.heads, ctx + ': same group headings').toEqual(pg.heads);
  rail.doors.forEach((d) => expect(d.name, ctx + ': ' + d.id + ' is named by its full label').toContain(d.label));
  expect(rail.doors.filter((d) => d.clipped).map((d) => d.label), ctx + ': no door name is cut off in its tile').toEqual([]);
};

const VPS = [{ width: 1440, height: 900 }, { width: 1180, height: 820 }];
const THEMES = ['dark', 'light', null];

for (const vp of VPS) for (const theme of THEMES) {
  test(`the rail tiles and the Your plan page list the same doors, ${vp.width}x${vp.height}, ${theme || 'default'} look`, async ({ browser }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    const { ctx, page } = await boot(browser, COOKOUT, vp, theme);
    // Next step: the rail's tiles
    await expect(page.locator(RAIL_BTN).first()).toBeVisible({ timeout: 15_000 });
    const railNext = await read(page, 'rail');
    // Your plan: the page
    await page.locator('[data-shell-place="plan"]').click();
    await expect(page.locator(PAGE_BTN).first()).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(500);
    const pg = await read(page, 'page');
    console.log('PLANLIST ' + JSON.stringify({ vp: vp.width, theme, rail: railNext.doors.map((d) => d.key), page: pg.doors.map((d) => d.key), railHeads: railNext.heads, pageHeads: pg.heads }));
    same(railNext, pg, 'Next step');
    // on Your plan the rail's copy is hidden on purpose (the page is the list)
    expect(await page.locator(RAIL_BTN).evaluateAll((els) => els.filter((e) => e.getClientRects().length).length), 'rail tiles hidden on the page itself').toBe(0);
    // a section open (its sheet): the rail keeps the same list
    await page.locator(PAGE_BTN).filter({ has: page.locator('.neu-yp-key', { hasText: /^Venue$/ }) }).first().click();
    await page.waitForTimeout(300);
    await page.locator(PAGE_BTN).filter({ has: page.locator('.neu-yp-key', { hasText: /^Venue$/ }) }).first().click().catch(() => {});
    await page.waitForTimeout(700);
    if (await page.locator(RAIL_BTN).first().isVisible().catch(() => false)) same(await read(page, 'rail'), pg, 'a section open');
    await ctx.close();
  });
}

test('the same list in every rail view: The Day and After', async ({ browser }, ti) => {
  test.skip(ti.project.name !== 'desktop');
  const { ctx, page } = await boot(browser, COOKOUT, VPS[0], 'dark');
  await expect(page.locator(RAIL_BTN).first()).toBeVisible({ timeout: 15_000 });
  await page.locator('[data-shell-place="plan"]').click();
  await page.waitForTimeout(600);
  const pg = await read(page, 'page');
  const seen = {};
  for (const view of ['day', 'after', 'next']) {
    await page.locator('[data-shell-place="' + view + '"]').click();
    await page.waitForTimeout(700);
    const shown = await page.locator(RAIL_BTN).first().isVisible().catch(() => false);
    seen[view] = shown;
    if (shown) same(await read(page, 'rail'), pg, view);
  }
  console.log('PLANLIST views ' + JSON.stringify(seen));
  await ctx.close();
});

test('a trip: the same list, including its own doors', async ({ browser }, ti) => {
  test.skip(ti.project.name !== 'desktop');
  const { ctx, page } = await boot(browser, TRIP, VPS[0], 'dark');
  await expect(page.locator(RAIL_BTN).first()).toBeVisible({ timeout: 15_000 });
  const rail = await read(page, 'rail');
  await page.locator('[data-shell-place="plan"]').click();
  await expect(page.locator(PAGE_BTN).first()).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(500);
  same(rail, await read(page, 'page'), 'trip');
  await ctx.close();
});

const underEveryKey = (page) => page.locator('.board[data-shell-view="plan"] [data-yp-more]').evaluate((m) => {
  const keys = [...m.closest('.board').querySelectorAll('[data-yp-group] .yp-row')].filter((k) => k.getClientRects().length);
  return keys.length > 0 && keys.every((k) => k.getBoundingClientRect().bottom <= m.getBoundingClientRect().top + 0.5);
});

// WIDE (1180 and up, where the sidebar is up and every door fits): every door from the start, and NO More tile. NARROW (the phone, the upright
// iPad): the extras sit behind ONE text link UNDER the list (owner 1/2/2027; it was the last tile); open, the same link reads Fewer, still under
// every key; Escape or Fewer puts them away and the focus stays on it. The list is the same list either way: narrow-open is the wide list.
const EXTRAS = ['meaning', 'family', 'cohosts', 'ask', 'help', 'settings'];
for (const vp of VPS) test(`${vp.width}x${vp.height}: every extra door is there and there is no More tile`, async ({ browser }, ti) => {
  test.skip(ti.project.name !== 'desktop');
  const { ctx, page } = await boot(browser, COOKOUT, vp, 'dark');
  await expect(page.locator(RAIL_BTN).first()).toBeVisible({ timeout: 15_000 });
  const rail = await read(page, 'rail');
  await page.locator('[data-shell-place="plan"]').click();
  await expect(page.locator(PAGE_BTN).first()).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(500);
  const pg = await read(page, 'page');
  for (const list of [rail, pg]) {
    expect(list.doors.some((d) => d.id === 'more'), 'no More tile').toBe(false);
    // the sidebar's own doors stand at its foot, so neither list draws them again (owner 12/26/2026; 12/28/2026 for the rail's list)
    expect(list.doors.map((d) => d.id), 'every extra door is present, after the others').toEqual(expect.arrayContaining(EXTRAS.filter((x) => !SIDEBAR_DOORS.includes(x))));
    expect(list.doors.filter((d) => SIDEBAR_DOORS.includes(d.id)), 'not drawn again beside the sidebar').toEqual([]);
    expect(list.doors.findIndex((d) => d.id === 'meaning'), 'the extras come last').toBeGreaterThan(list.doors.findIndex((d) => d.id === 'split'));
  }
  expect(await page.locator('[data-yp-more]').count()).toBe(0);
  await expect(page.locator('.srail-row[aria-label="Feeling stuck?"]'), 'at the foot').toHaveCount(1);
  await expect(page.locator('.srail-row[data-settings-key]'), 'at the foot').toHaveCount(1);
  await ctx.close();
});
for (const vp of [{ width: 390, height: 844 }, { width: 820, height: 1180 }]) {
  test(`${vp.width}x${vp.height}: More puts the extras above a Fewer link that stays under them, and Escape puts them away`, async ({ browser }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    const small = await boot(browser, COOKOUT, vp, 'dark');
    const pg = small.page;
    await openShellMenu(pg);   // owner 12/26/2026, "Approve the quiet iPad version": upright, the places are behind the menu button
    await pg.locator(vp.width < 600 ? '[data-shell-tab="plan"]' : '[data-shell-place="plan"], [data-shell-tab="plan"]').first().click();
    await expect(pg.locator(PAGE_BTN).first()).toBeVisible({ timeout: 10_000 });
    await pg.waitForTimeout(500);
    const closed = (await read(pg, 'page')).doors;
    expect(closed.map((d) => d.id), 'More is not a key').not.toContain('more');
    expect(await underEveryKey(pg), 'More is under every key').toBe(true);
    expect(closed.map((d) => d.id).filter((i) => EXTRAS.includes(i)), 'the extras are behind it').toEqual([]);
    const more = pg.locator('[data-yp-more]');
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await expect(more).toHaveText('More');
    await more.click();
    await expect(more).toHaveAttribute('aria-expanded', 'true');
    const open = (await read(pg, 'page')).doors;
    expect(await underEveryKey(pg), 'the same link is still under every key').toBe(true);
    await expect(more).toHaveText('Fewer');
    expect(open.slice(0, closed.length).map((d) => d.id), 'order is stable').toEqual(closed.map((d) => d.id));
    // the phone's header carries the Settings gear, so Settings is not a tile there too (owner 12/28/2026, "remove the repeats"); 820 keeps the tile
    const phone = vp.width < 600;
    expect(open.map((d) => d.id).filter((i) => EXTRAS.includes(i)), 'every extra, in order').toEqual(phone ? EXTRAS.filter((x) => x !== 'settings') : EXTRAS);
    if (phone) await expect(pg.locator('[data-settings-key]:visible'), 'one Settings, the header’s gear').toHaveCount(1);
    const wide = await boot(browser, COOKOUT, VPS[0], 'dark');
    await wide.page.locator('[data-shell-place="plan"]').click();
    await expect(wide.page.locator(PAGE_BTN).first()).toBeVisible({ timeout: 10_000 });
    await wide.page.waitForTimeout(400);
    const w = (await read(wide.page, 'page')).doors.map((d) => d.key);
    expect(open.filter((d) => !SIDEBAR_DOORS.includes(d.id)).map((d) => d.key), 'open, it is the wide list').toEqual(w);
    await pg.keyboard.press('Escape');
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await expect(more).toBeFocused();
    await more.click(); await more.click();
    await expect(more).toBeFocused();
    await small.ctx.close(); await wide.ctx.close();
  });
}

// ─── THE SELECTED TILE: icon and label in the accent ink, and the one selected ring (owner 12/15/2026, cue changed 12/19 and 12/24/2026) ───────────────
// On Your plan the OPEN tile had a well and no bar; the sidebar's selected tile had the bar. Both wore one cue: a >= 3px bar in --neu-c-bar, and icon + label in
// --neu-c-selected-ink (the accent ink, ticked lighter: owner 12/15/2026 19:24). THE PREMISE "the cue is the bar token" WAS SUPERSEDED, the property was not: owner 12/19/2026
// "Glow B on big controls" replaced the bar on BIG controls (rail tiles and rows, Your plan rows) with the all-around ring, and 12/24/2026 "Go with A for the glow" made it
// inward-only (commit 0fe03fc05). The cue is now ONE recipe, the ::before's box-shadow = var(--neu-sel-glow) (selectedRingOf, a11yKit.mjs; the same token
// test/everyBarReadsTheBarToken and e2e/everySelectedIsOneRecipe read), and a tile that is not selected has none. The ink assertions are unchanged.
import { ratio, rgbOf, SELECTED_INK_FLOOR, selectedRingOf } from './a11yKit.mjs';
const tokenColor = (page, token) => page.evaluate((t) => { const p = document.createElement('i'); p.style.color = 'var(' + t + ')'; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c; }, token);
const tileFacts = async (page, sel) => {
  const f = await page.locator(sel).evaluate((e) => {
    const k = e.querySelector('.neu-yp-key'), i = e.querySelector('svg'), cs = getComputedStyle(e);
    return { key: getComputedStyle(k).color, icon: getComputedStyle(i).stroke, shadow: cs.boxShadow, fill: cs.backgroundColor };
  });
  return { ...f, ring: await page.locator(sel).evaluate(selectedRingOf) };   // selectedRingOf is a module function: it is passed to the page, not closed over
};
for (const vp of VPS) for (const theme of ['dark', 'light']) {
  test(`the open tile on Your plan wears the bar and the accent ink, ${vp.width}x${vp.height}, ${theme}`, async ({ browser }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    const { ctx, page } = await boot(browser, COOKOUT, vp, theme);
    await page.locator('[data-shell-place="plan"]').click();
    await expect(page.locator(PAGE_BTN).first()).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(600);
    const open = '.board[data-shell-view="plan"] .yp-row[data-yp-sel]';
    await expect(page.locator(open), 'exactly one tile is selected the moment Your plan opens').toHaveCount(1);
    await expect(page.locator(open)).toHaveAttribute('aria-current', 'true');
    const other = '.board[data-shell-view="plan"] .yp-row:not([data-yp-sel]):not([data-yp-more])';
    const ink = await tokenColor(page, '--neu-c-selected-ink');
    const sel = await tileFacts(page, open);
    expect(sel.ring.glow, 'the selected-ring token resolves to a shadow').not.toBe('none');
    expect(sel.ring.onPseudo, 'the cue is the one selected-ring recipe (--neu-sel-glow on the ::before)').toBe(true);
    expect(sel.ring.transparent, 'the ring is a shadow on a transparent fill, not a bar').toBe(true);
    expect(sel.key, 'label in the accent ink').toBe(ink);
    expect(sel.icon, 'icon in the accent ink').toBe(ink);
    expect(ratio(rgbOf(sel.key), rgbOf(sel.fill)), 'label on its own fill, the selected-ink floor').toBeGreaterThanOrEqual(SELECTED_INK_FLOOR[theme]);
    await page.locator(other).nth(3).hover();            // a hovered, unselected tile: no ring, ink stays ink
    const un = await tileFacts(page, other + ' >> nth=3');
    expect(un.ring.noCue, 'a hovered tile has no selected cue at all (no ring, no bar)').toBe(true);
    expect(un.key, 'an unselected label is not the accent ink').not.toBe(ink);
    expect(un.icon, 'an unselected icon is not the accent ink').not.toBe(ink);
    // pressing another tile moves the selected look to it, and there is still exactly one
    const first = await page.locator(open).getAttribute('data-yp-section') || 'part';
    await page.locator(other).nth(3).click();
    await expect(page.locator(open)).toHaveCount(1);
    expect((await page.locator(open).getAttribute('data-yp-section')) || 'part', 'the selected look moved').not.toBe(first);
    await ctx.close();
  });
  test(`the selected sidebar tile wears the accent ink on icon and label, ${vp.width}x${vp.height}, ${theme}`, async ({ browser }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    const { ctx, page } = await boot(browser, COOKOUT, vp, theme);
    await expect(page.locator(RAIL_BTN).first()).toBeVisible({ timeout: 15_000 });
    await page.locator(RAIL_BTN + '[data-side-section="budget"]').click();
    await expect(page.locator(RAIL_BTN + '.on')).toHaveCount(1, { timeout: 10_000 });
    await page.waitForTimeout(500);
    const ink = await tokenColor(page, '--neu-c-selected-ink');
    const sel = await tileFacts(page, RAIL_BTN + '.on');
    expect(sel.key).toBe(ink); expect(sel.icon).toBe(ink);
    expect(sel.ring.onPseudo, 'the selected sidebar tile wears the one selected-ring recipe').toBe(true);
    expect(ratio(rgbOf(sel.key), rgbOf(sel.fill))).toBeGreaterThanOrEqual(SELECTED_INK_FLOOR[theme]);
    const un = await tileFacts(page, RAIL_BTN + ':not(.on) >> nth=0');
    expect(un.key).not.toBe(ink); expect(un.icon).not.toBe(ink);
    await ctx.close();
  });
}
for (const theme of ['dark', 'light']) test(`the phone plan tab opens with exactly one selected tile, ${theme}`, async ({ browser }, ti) => {
  test.skip(ti.project.name !== 'desktop');
  const { ctx, page } = await boot(browser, COOKOUT, { width: 390, height: 844 }, theme);
  await page.locator('[data-shell-tab="plan"]').click();
  await expect(page.locator(PAGE_BTN).first()).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(500);
  const sel = '.board[data-shell-view="plan"] .yp-row[data-yp-sel]';
  await expect(page.locator(sel)).toHaveCount(1);
  await expect(page.locator(sel)).toHaveAttribute('aria-current', 'true');
  const ink = await tokenColor(page, '--neu-c-selected-ink');
  const f = await tileFacts(page, sel);
  expect(f.key).toBe(ink); expect(f.icon).toBe(ink); expect(f.ring.onPseudo, 'the selected tile wears the one selected-ring recipe').toBe(true);
  expect(ratio(rgbOf(f.key), rgbOf(f.fill))).toBeGreaterThanOrEqual(SELECTED_INK_FLOOR[theme]);
  expect(await page.locator('.board[data-shell-view="plan"] .yp-row[data-yp-open]').count(), 'selecting opened no part').toBe(0);
  await ctx.close();
});

// ─── THE LEGEND: what the lights mean, one line, from the one definition (owner 12/15/2026) ────────────────────────────────────
for (const vp of VPS) for (const theme of ['dark', 'light']) {
  test(`the rail's legend names every light in use, in the light's own color, and fits, ${vp.width}x${vp.height}, ${theme}`, async ({ browser }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    const { ctx, page } = await boot(browser, COOKOUT, vp, theme);
    await expect(page.locator(RAIL_BTN).first()).toBeVisible({ timeout: 15_000 });
    const inUse = await page.evaluate((sel) => [...new Set([...document.querySelectorAll(sel + ' .yp-st')].map((s) => s.getAttribute('data-yp-state')))], RAIL_BTN);
    console.log('PLANLIST states in use ' + JSON.stringify(inUse));
    expect(inUse.length, 'the seeded plan shows at least two kinds of light').toBeGreaterThanOrEqual(2);
    const hasNext = (await page.locator(RAIL_BTN + ' [data-yp-nx]').count()) > 0;
    const legend = await page.evaluate(() => [...document.querySelectorAll('[data-plan-legend] [data-plan-legend-state]')].map((l) => ({ state: l.getAttribute('data-plan-legend-state'), text: l.textContent.trim(), dot: getComputedStyle(l.querySelector('.srail-lgdot')).backgroundColor })));
    expect(legend.map((l) => l.state), 'one entry per light in use, in the legend\'s order').toEqual(['next', 'now', 'open', 'done'].filter((s) => s === 'next' ? hasNext : inUse.includes(s)));
    const WORDS = { next: 'Next, what the plan does next', now: 'Needs you', open: 'Open, still to do', done: 'Done' };
    for (const l of legend) {
      if (l.state === 'next') { expect(l.text).toBe(WORDS.next); continue; }
      expect(l.text, l.state + ': the legend says it in the subtitle\'s words').toBe(WORDS[l.state]);
      const tileDot = await page.evaluate(([sel, st]) => { const t = [...document.querySelectorAll(sel)].find((e) => e.querySelector('.yp-st.is-' + st)); return getComputedStyle(t, '::after').backgroundColor; }, [RAIL_BTN, l.state]);
      expect(l.dot, l.state + ': the legend dot is the tile dot\'s color').toBe(tileDot);
    }
    // every tile with a light says it in its accessible name
    const n = await page.locator(RAIL_BTN).count();
    for (let i = 0; i < n; i++) {
      const b = page.locator(RAIL_BTN).nth(i);
      const st = (await b.locator('.yp-st').count()) ? await b.locator('.yp-st').first().textContent() : null;
      if (st) expect(await b.ariaSnapshot(), 'the tile names its light: ' + st).toContain(st);
    }
    // the page's subtitle says the same words in the same order
    await page.locator('[data-shell-place="plan"]').click();
    await page.waitForTimeout(500);
    expect(await page.locator('[data-yp-legend]').textContent()).toBe([STATUS.next.word, STATUS.needs.word, STATUS.open.word, STATUS.done.word].join(' · '));
    await page.locator('[data-shell-place="next"]').click();
    await page.waitForTimeout(500);
    // fits: Search and the foot stay in view, and nothing in the rail is clipped without a way to scroll to it
    const fit = await page.evaluate(() => { const r = document.querySelector('.srail'), find = document.querySelector('.srail-find'), last = [...document.querySelectorAll('.srail > .srail-g')].pop(), q = (e) => e.getBoundingClientRect();
      return { vh: innerHeight, rail: { bottom: q(r).bottom, sh: r.scrollHeight, ch: r.clientHeight, oy: getComputedStyle(r).overflowY }, find: q(find).bottom, foot: q(last).bottom }; });
    console.log('PLANLIST fit ' + JSON.stringify(fit));
    expect(fit.find, 'Search is in view').toBeLessThanOrEqual(fit.vh);
    expect(fit.foot, 'the foot is in view').toBeLessThanOrEqual(fit.vh + 1);
    expect(fit.rail.sh <= fit.rail.ch + 1 || /auto|scroll/.test(fit.rail.oy), 'the rail fits or scrolls').toBe(true);
    await ctx.close();
  });
}

// ─── THE NEXT-UP TILE IS THE ONE THE HERO ASKS ABOUT (owner 12/15/2026: "the Next step listed is Seat your guests and the Your plan button points to Venue") ───
// ONE source: the Next step's ask decides; Your plan marks the tile that ask lands on. Seed A is the owner's event (date set, no venue, one
// confirmed guest with no seat): the hero says what it says, and the one selected tile is that ask's tile. Seed B has no guests to seat, so
// the hero asks for the venue, and the selected tile moves to Venue. The table below is the ask-to-tile mapping under test.
// The kind of place is asked first (owner 12/20/2026, 716494803): nothing said about the venue asks "Where is it?", and that is the Venue tile.
const VENUE_KIND_ASK = 'Where is it?';
const ASK_TILE = { [VENUE_KIND_ASK]: 'venue', 'Seat your guests.': 'seating', 'Add the location.': 'venue', 'Add your address.': 'venue', 'Add who’s coming.': 'guests', 'How much do you want to spend?': 'budget', 'Settle your decisions.': 'decisions', 'Confirm the start time.': 'part:datetime', 'Nudge your RSVPs.': 'guests' };
const heroOf = async (page) => (await page.locator('.board[data-shell-view="next"] h1, .board[data-shell-view="next"] [data-hero-ask], .board[data-shell-view="next"] .hero-ask').first().innerText().catch(() => '')).trim();
const SEATED = { ...COOKOUT, id: 'e2e-plan-next-a', venue: '', venueAddress: '', guestMode: 'list', guestEstimate: 1, guests: [{ id: 'g0', name: 'Guest Number0', rsvp: 'Yes', email: 'g0@example.com' }] };
const UNSEATED_NONE = { ...COOKOUT, id: 'e2e-plan-next-b', venue: '', venueAddress: '', guests: [], guestMode: 'count', guestEstimate: 0 };
const VENUE_SET = { ...COOKOUT, id: 'e2e-plan-next-c' };
for (const [name, seed] of [['no venue, one confirmed guest', SEATED], ['venue set, twelve guests, none seated', VENUE_SET], ['no venue, no guests', UNSEATED_NONE]]) {
  test(`Your plan selects the tile the Next step's ask lands on: ${name}`, async ({ browser }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    const { ctx, page } = await boot(browser, seed, VPS[0], 'light');
    await expect(page.locator(RAIL_BTN).first()).toBeVisible({ timeout: 15_000 });
    const heroText = await page.locator('body').innerText();
    await page.locator('[data-shell-place="plan"]').click();
    await expect(page.locator(PAGE_BTN).first()).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(500);
    const sel = page.locator('.board[data-shell-view="plan"] .yp-row[data-yp-sel]');
    const none = await sel.count() === 0;
    const id = none ? null : ((await sel.getAttribute('data-yp-section')) || 'part:' + (await sel.getAttribute('data-yp-part')));
    const ask = Object.keys(ASK_TILE).find((a) => heroText.includes(a));
    console.log('PLANLIST next-up ' + JSON.stringify({ seed: name, id, ask, hero: heroText.replace(/\s+/g, ' ').slice(0, 200) }));
    // an ask the table does not name is the board's own question: the tile that says Needs you
    const needs = await page.locator('.board[data-shell-view="plan"] .yp-row:has(.yp-st.is-now)').evaluateAll((els) => els.map((e) => e.getAttribute('data-yp-section') || 'part:' + e.getAttribute('data-yp-part')));
    expect(id, 'the selected tile is the hero ask\'s tile').toBe(ask ? ASK_TILE[ask] : needs[0]);
    expect(ask || needs.length, 'the hero says an ask this test knows, or a tile says Needs you').toBeTruthy();
    await expect(sel).toHaveCount(1);
    await ctx.close();
  });
}

// ─── EVERY EVENT TYPE: the doors, labels and groups are the type's own, and both places read them from the one list ────────────────
// The per-type vocabulary is src/lib/sectionDirectory.js (VOICE, rowVoice, the pair and span rules); the one list reads it through sectionGroups().
// This does NOT flatten types: it asserts the rail and the page agree for each of the app's 49 playbook types, and that the trips keep theirs.
const TYPES = ['Bachelorette Party', 'Anniversary', 'Bachelor Party', 'Baby Shower', 'Board Meeting', 'Get-Together', 'Bridal Shower', 'Birthday', 'Client Dinner', 'Brunch', 'Conference', 'Card Party', 'Crawfish Boil', 'Couples Trip', 'Day Party', 'Crab Feast', 'Engagement Party', 'Dinner Party', 'Ethiopian Coffee Ceremony', 'Elopement', 'Fundraiser / Gala', 'Fish Fry', 'Game Night', 'Friendsgiving', 'Group Trip', 'Gender Reveal', 'Halloween Party', 'Graduation', 'Juneteenth Cookout', 'Holiday Party', 'Kwanzaa Gathering', 'Housewarming', 'PTA / Booster Fundraiser', 'Low Country Boil', 'Pupusa Gathering', 'New Year\u2019s Eve Party', 'Retirement Party', 'Quincea\u00f1era', 'Reunion', 'Repast', 'Sweet 16', 'Sunday Dinner', 'Team Retreat', 'Surprise Proposal', 'Vow Renewal', 'Thanksgiving Hosting', 'The Cookout', 'Watch Party', 'Wedding'];
const seedOf = (type, i) => ({ ...COOKOUT, id: 'e2e-type-' + i, name: type + ' test', type, ...(/trip|retreat|conference/i.test(type) ? { endDate: dateIn(24), venueCity: 'Cancun', venueCountry: 'MX' } : {}) });
test('every event type: the sidebar tiles and the Your plan page list the same doors, at 1440, 1180 and the phone', async ({ browser }, ti) => {
  test.skip(ti.project.name !== 'desktop');
  test.setTimeout(900_000);
  const failures = [];
  const table = {};
  for (const [i, type] of TYPES.entries()) {
    const { ctx, page } = await boot(browser, seedOf(type, i), VPS[0], 'dark');
    try {
      let wideIds = null;
      for (const vp of VPS) {
        await page.setViewportSize(vp); await page.waitForTimeout(500);
        await page.locator('[data-shell-place="next"]').click(); await page.waitForTimeout(500);
        await expect(page.locator(RAIL_BTN).first()).toBeVisible({ timeout: 15_000 });
        const rail = await read(page, 'rail');
        await page.locator('[data-shell-place="plan"]').click();
        await expect(page.locator(PAGE_BTN).first()).toBeVisible({ timeout: 10_000 });
        await page.waitForTimeout(400);
        const pg = await read(page, 'page');
        same(rail, pg, type + ' ' + vp.width);
        wideIds = pg.doors.map((d) => d.id);
        if (vp === VPS[0]) table[type] = pg.doors.filter((d) => !EXTRAS.includes(d.id)).map((d) => d.label);
      }
      await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(600);
      await page.locator('[data-shell-tab="plan"]').click();
      await expect(page.locator(PAGE_BTN).first()).toBeVisible({ timeout: 10_000 });
      const ph = (await read(page, 'page')).doors;
      expect(await underEveryKey(page), type + ' phone: More is under every key').toBe(true);
      expect(ph.map((d) => d.id), type + ' phone: the closed list is the wide list without the extras').toEqual(wideIds.filter((x) => !EXTRAS.includes(x) && x !== PASS_DOOR));
      if (/trip/i.test(type) && /couple/i.test(type)) {
        const l = table[type];
        expect(l, 'a couples trip has its own doors').toEqual(expect.arrayContaining(['Where you\u2019re going', 'Who\u2019s going', 'Meals & groceries', 'Bookings', 'Your days']));
        expect(l.some((x) => /Who sits where|Space & seats|People you/.test(x)), 'and none of the party doors').toBe(false);
      }
    } catch (e) { failures.push(type + ': ' + String(e.message).split('\n').slice(0, 6).join(' | ')); }
    await ctx.close();
  }
  console.log('PLANLIST per-type ' + JSON.stringify(table));
  expect(failures, 'types whose rail and page disagree').toEqual([]);
});

// ─── SELECTED AND NEXT ARE TWO CUES, AS THEY WERE (owner 12/15/2026: "they don't clash") ───────────────────────────────────────────
// The tile you are looking at wears the selected ring (was the blue bar: owner 12/19 and 12/24/2026, commit 0fe03fc05) and the accent ink; the tile the Next step's ask lands on keeps its own look (data-yp-next:
// lifted, bold, the line under it) and has no ring. Seed: no venue, so the Next step asks for the venue. Tap Food: Food gets the ring, Venue keeps
// data-yp-next. (The optional Next tag is behind PLAN_NEXT_MARK, default off; nothing here expects it.)
for (const vp of VPS) for (const theme of ['dark', 'light']) test(`Food selected, Venue next: the bar is on Food and Venue keeps its next look, ${vp.width}x${vp.height}, ${theme}`, async ({ browser }, ti) => {
  test.skip(ti.project.name !== 'desktop');
  const { ctx, page } = await boot(browser, SEATED, vp, theme);
  await expect(page.locator(RAIL_BTN).first()).toBeVisible({ timeout: 15_000 });
  const asks = await page.locator('body').innerText();
  expect(asks, 'the Next step asks for the venue').toContain(VENUE_KIND_ASK);
  const ink = await tokenColor(page, '--neu-c-selected-ink');
  await page.locator(RAIL_BTN + '[data-side-section="food"]').click();
  await expect(page.locator(RAIL_BTN + '.on')).toHaveCount(1, { timeout: 10_000 });
  await page.waitForTimeout(500);
  const f = await tileFacts(page, RAIL_BTN + '[data-side-section="food"]');
  expect(f.ring.onPseudo, 'Food wears the selected ring').toBe(true); expect(f.key).toBe(ink); expect(f.icon).toBe(ink);
  await page.locator('[data-shell-place="plan"]').click();
  await expect(page.locator(PAGE_BTN).first()).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(500);
  const food = '.board[data-shell-view="plan"] .yp-row[data-yp-section="food"]', ven = '.board[data-shell-view="plan"] .yp-row[data-yp-section="venue"]';
  await page.locator(food).click();
  await expect(page.locator(food)).toHaveAttribute('data-yp-sel', '');
  const pf = await tileFacts(page, food), pv = await tileFacts(page, ven);
  expect(pf.ring.onPseudo, 'Food wears the selected ring').toBe(true); expect(pf.key).toBe(ink); expect(pf.icon).toBe(ink);
  await expect(page.locator(ven)).toHaveAttribute('data-yp-next', '');
  await expect(page.locator('.board[data-shell-view="plan"] [data-yp-next]'), 'exactly one tile is next, and it is the hero ask\'s').toHaveCount(1);
  expect(pv.ring.noCue, 'Venue, next, has no selected cue at all (no ring, no bar)').toBe(true);
  expect(pv.key, 'Venue\'s label stays ink').not.toBe(ink);
  await ctx.close();
});
for (const theme of ['dark', 'light']) test(`the phone: nothing tapped, one tile is both selected and next, ${theme}`, async ({ browser }, ti) => {
  test.skip(ti.project.name !== 'desktop');
  const { ctx, page } = await boot(browser, SEATED, { width: 390, height: 844 }, theme);
  await page.locator('[data-shell-tab="plan"]').click();
  await expect(page.locator(PAGE_BTN).first()).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(500);
  await expect(page.locator('.board[data-shell-view="plan"] .yp-row[data-yp-sel][data-yp-next][data-yp-section="venue"]')).toHaveCount(1);
  await ctx.close();
});

// ─── THE DONE CHECK IN START TO FINISH IS STRONG ENOUGH TO SEE (owner 12/15/2026: "check may not be strong enough") ─────────────────
// Measured on every step list the plate shows (Venue, Guests, Food, Money, Calls, Date), light and dark, at 1440x900 and on the phone's part page:
// the tick's drawn stroke (viewBox 16, so rendered = stroke-width x size / 16), its contrast against the disc it sits on and against the plate,
// and the disc (the done DOME on the glyph's own svg since 12/15/2026 19:28, neu-dot.css, in the mark's well; e2e/theDoneMarkIsCarved.spec.mjs measures the dome itself). WCAG 1.4.11: a graphic needs >= 3:1. The check keeps its meaning (done); the current step stays a light, a later step stays empty.
const markFacts = (page, scope) => page.evaluate((sc) => [...document.querySelectorAll(sc + ' .neu-vp-mark.is-done')].filter((m) => m.getClientRects().length).map((m) => {
  const svg = m.querySelector('svg'), path = svg.querySelector('path'), r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
  const sw = parseFloat(getComputedStyle(path).strokeWidth);
  const bg = (e) => { let x = e; while (x) { const c = getComputedStyle(x).backgroundColor; if (c && !/rgba?\(\s*0,\s*0,\s*0,\s*0\)|transparent/.test(c)) return c; x = x.parentElement; } return 'rgb(255,255,255)'; };
  return { stroke: getComputedStyle(path).stroke, strokeW: +(sw * r.width / vb.width).toFixed(2), glyph: Math.round(r.width), disc: Math.round(r.width), discFill: getComputedStyle(svg).backgroundColor, plate: bg(m.parentElement) };
}), scope);
for (const theme of ['dark', 'light']) test(`every done check in Start to finish is drawn at 2px or more and clears 3:1, ${theme}`, async ({ browser }, ti) => {
  test.skip(ti.project.name !== 'desktop');
  const { ctx, page } = await boot(browser, COOKOUT, VPS[0], theme);
  await page.locator('[data-shell-place="plan"]').click();
  await expect(page.locator(PAGE_BTN).first()).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(500);
  const all = [];
  for (const k of ['venue', 'guests', 'food', 'budget', 'decisions', 'tasks']) {
    await page.locator('.board[data-shell-view="plan"] .yp-row[data-yp-section="' + k + '"]').click();
    await page.waitForTimeout(400);
    for (const m of await markFacts(page, '[data-dp-plate]')) all.push({ k, ...m });
  }
  console.log('PLANLIST checks ' + theme + ' ' + JSON.stringify(all));
  expect(all.length, 'the seeded plan has done steps to measure').toBeGreaterThan(0);
  for (const m of all) {
    expect(m.strokeW, m.k + ': the check is drawn at 2px or more').toBeGreaterThanOrEqual(2);
    expect(ratio(rgbOf(m.stroke), rgbOf(m.discFill)), m.k + ': the check against its disc').toBeGreaterThanOrEqual(3);
    expect(ratio(rgbOf(m.discFill), rgbOf(m.plate)), m.k + ': the disc against its plate').toBeGreaterThanOrEqual(3);
  }
  await ctx.close();
});

// ─── PRESSED IN MEANS SELECTED (owner 12/15/2026: "these tiles don't press in and out based on selection") ─────────────────────────
// The selected tile is carved (the carve token and the rim); every other tile, the done ones too, is raised. Select A, then B: the press moves.
// Done is the green dot, not the press. One line reverts it (--neu-tile-done-shadow, neu-vp-shell.css).
const shadowOf = (page, css) => page.evaluate((c) => { const p = document.createElement('i'); p.style.boxShadow = c; (document.querySelector('.board[data-shell-view="plan"]') || document.body).appendChild(p); const v = getComputedStyle(p).boxShadow; p.remove(); return v; }, css);
for (const vp of VPS) for (const theme of ['dark', 'light']) test(`selecting a tile presses it in and raises the rest, done ones too, ${vp.width}x${vp.height}, ${theme}`, async ({ browser }, ti) => {
  test.skip(ti.project.name !== 'desktop');
  const { ctx, page } = await boot(browser, COOKOUT, vp, theme);
  await page.locator('[data-shell-place="plan"]').click();
  await expect(page.locator(PAGE_BTN).first()).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(600);
  const carve = await shadowOf(page, 'var(--neu-carve), var(--neu-c-rim-carve)');
  const T = '.board[data-shell-view="plan"] .yp-row:not([data-yp-more])';
  const shadows = () => page.locator(T).evaluateAll((els) => els.map((e) => ({ k: e.getAttribute('data-yp-section') || e.getAttribute('data-yp-part'), sel: e.hasAttribute('data-yp-sel'), done: !!e.querySelector('.yp-st.is-done'), now: !!e.querySelector('.yp-st.is-now'), next: e.hasAttribute('data-yp-next'), sh: getComputedStyle(e).boxShadow })));
  for (const pick of ['food', 'guests']) {
    if (await page.locator('[role="dialog"][data-risen]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
    await page.locator(T + '[data-yp-section="' + pick + '"]').click({ timeout: 8000 });
    await expect(page.locator(T + '[data-yp-section="' + pick + '"]'), pick + ' is selected').toHaveAttribute('data-yp-sel', '', { timeout: 8000 });
    await page.mouse.move(0, 0); await page.waitForTimeout(500);
    const all = await shadows();
    expect(all.filter((x) => x.sel).map((x) => x.k), 'one selected').toEqual([pick]);
    const raise = await shadowOf(page, 'var(--neu-key-raised)');
    expect(raise, 'a raised tile is not the carved one').not.toBe(carve);
    for (const x of all) {
      if (x.sel) expect(x.sh, pick + ' selected: carved').toBe(carve);
      else if (!x.now && !x.next) expect(x.sh, x.k + (x.done ? ' (done)' : '') + ': raised, the same as an open one').toBe(raise);
    }
    expect(all.some((x) => x.done && !x.sel), 'a done tile is among the raised ones').toBe(true);
  }
  await ctx.close();
});

// ─── EVERY DOOR OPENS IN THE RIGHT PLATE ON THE WIDE LAYOUTS (owner 12/15/2026: "for Messages, Split, Make it yours etc. ... show like here") ───
// At 1440x900 and 1180x820 one tap on any door of the one list selects it (pressed + bar) and shows its plate: the title, a kicker (state in
// words) when it has a state, a "Next:" line or an honest one-liner, the steps when it has a path (never an empty list), and the Open key, which
// opens the page. Brunch and a Couples Trip, so the trip's own doors are in it. A door with no path shows its one line and the Open key.
const BRUNCH = { ...COOKOUT, id: 'e2e-plate-brunch', type: 'Brunch', name: 'Sunday Brunch' };
const COUPLE = { ...TRIP, id: 'e2e-plate-trip' };
for (const [name, seed] of [['Brunch', BRUNCH], ['Couples Trip', COUPLE]]) for (const vp of VPS) {
  test(`every door opens in the right plate, ${name}, ${vp.width}x${vp.height}`, async ({ browser }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    test.setTimeout(240_000);
    const { ctx, page } = await boot(browser, seed, vp, 'dark');
    const toPlan = async () => { await page.locator('[data-shell-place="plan"]').click(); await expect(page.locator(PAGE_BTN).first()).toBeVisible({ timeout: 10_000 }); await page.waitForTimeout(400); };
    await toPlan();
    const doors = (await read(page, 'page')).doors;
    const bad = [];
    for (const d of doors) {
      const sel = d.id.startsWith('part:') ? '[data-yp-part="' + d.id.slice(5) + '"]' : '[data-yp-section="' + d.id + '"]';
      const tile = page.locator('.board[data-shell-view="plan"] .yp-row' + sel);
      try {
        await tile.click();
        const plate = page.locator('[data-dp-plate]');
        await expect(plate, d.id + ': the plate is up').toBeVisible({ timeout: 4000 });
        await expect(plate).toHaveAttribute('data-dp-open', d.id.startsWith('part:') ? d.id : d.id);
        await expect(tile, d.id + ': the tile is selected').toHaveAttribute('data-yp-sel', '');
        const t = await page.locator('[data-dp-title]').innerText();
        if (!t.toLowerCase().includes(d.label.toLowerCase().slice(0, 6)) && t.trim() !== d.label) bad.push(d.id + ': title "' + t + '" for "' + d.label + '"');
        const body = (await plate.innerText()).replace(/\s+/g, ' ');
        if (!(/Next:|Every step is done|Start to finish|Nothing to track here yet/.test(body) || (await page.locator('[data-dp-lede]').count()))) bad.push(d.id + ': no Next line and no one-liner');
        if (/Start to finish · 0 of 0/.test(body)) bad.push(d.id + ': an empty step list');
        await expect(page.locator('[data-dp-key]'), d.id + ': an Open key').toBeVisible();
      } catch (e) { bad.push(d.id + ': ' + String(e.message).split('\n')[0].slice(0, 140)); }
    }
    // the Open key opens the page, for each door of the list (one by one, back to Your plan between)
    for (const d of doors) {
      const sel = d.id.startsWith('part:') ? '[data-yp-part="' + d.id.slice(5) + '"]' : '[data-yp-section="' + d.id + '"]';
      try {
        await toPlan();
        await page.locator('.board[data-shell-view="plan"] .yp-row' + sel).click();
        await expect(page.locator('[data-dp-plate]')).toBeVisible({ timeout: 4000 });
        const before = await page.evaluate(() => document.querySelector('.board') && document.querySelector('.board').getAttribute('data-shell-view'));
        await page.locator('[data-dp-key]').click();
        await page.waitForTimeout(500);
        const after = await page.evaluate(() => ({ plate: !!document.querySelector('[data-dp-plate]'), sheet: !!document.querySelector('.sheet, [data-sheet], .gk, [role="dialog"]'), view: (document.querySelector('.board') || { getAttribute() {} }).getAttribute('data-shell-view'), pageUnder: !!document.querySelector('[data-part-page], [data-vp-path]') }));
        if (after.plate && !after.sheet && after.view === before) bad.push(d.id + ': the Open key did nothing');
      } catch (e) { bad.push(d.id + ' (open): ' + String(e.message).split('\n')[0].slice(0, 140)); }
    }
    console.log('PLANLIST plates ' + name + ' ' + vp.width + ' ' + JSON.stringify({ doors: doors.map((d) => d.id), bad }));
    expect(bad, 'doors whose plate or Open key fails').toEqual([]);
    await ctx.close();
  });
}
