// ─── THE SWEEP HOLDS THE SHELL (owner, 12/4/2026: "Fixes have to be systematic") ──
// The three iPad nits (theIpadPaneSaysWhatItShows) were each one instance of a
// class. This spec holds the class on EVERY page the shell reaches, not the one
// that was reported: the four places, every sidebar section and every loose plan
// part, opened the way a host opens them (the sidebar at 1194 and, through its ☰,
// at 820; the tabs at 390).
//  (a) THE BAR NAMES THE PANE. A pane bar's title, where it can be seen, is the
//      title of what the pane shows: the place's name (paneTitle, one source).
//  (b) ONE MENU PER LAYOUT. At 1194 the sidebar is the menu, so no page draws a
//      ☰ of its own; at 820 the pane bar's ☰ is the only one; the phone's tabs
//      are its places, so no page draws a ☰. (headerMenu, one source.)
//  (c) CARD HEADINGS SIT ON ONE INSET. Every bordered card whose first child is
//      its heading puts that heading's content --sp-4 (16px) inside its border,
//      in light and dark.
// Instances these sweeps found on 12/4/2026 (red before the fix):
//  - (b) The Day at 1194 drew "Sample · Menu" ☰ beside the sidebar.
//  - (c) Dark: "Who's confirmed" sat 12px inside its card (--sp-3), not 16.
//  - (a) Next step at 1194 said "Vendors" (found by the live check, red on main).
// The built-in sample plan, no real names.
import { test, expect, settled } from './fixtures.mjs';

const boot = async (page, [w, h], theme) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((th) => {
    localStorage.setItem('ngw-hostv2-last-event', 'ev-x-retirement-party');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-analytics-notice-seen', '1');
    localStorage.setItem('ngw-theme', th);
  }, theme);
  await page.goto('?elegant=1');
  await settled(page);
};

const PLACE = { next: 'Next step', plan: 'Your plan', day: 'The Day', after: 'After' };

// What a host can see on the screen right now: on screen, not hidden, and not
// covered by a sheet or scrim (the element at its center is it, or inside it).
const read = (page) => page.evaluate(() => {
  const seen = (e) => {
    const r = e.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) return false;
    const cs = getComputedStyle(e);
    if (cs.visibility === 'hidden' || +cs.opacity === 0) return false;
    if (r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return false;
    const x = Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1);
    const y = Math.min(Math.max(r.top + r.height / 2, 0), innerHeight - 1);
    const t = document.elementFromPoint(x, y);
    return !!t && (e === t || e.contains(t) || t.contains(e));
  };
  const bars = [...document.querySelectorAll('.shell-pane-t')].filter(seen).map((e) => e.innerText.trim());
  const menus = [...document.querySelectorAll('.tt-menu, [data-shell-menu], [aria-label="Menu"], button:has(.eb-menu)')]
    .filter(seen).map((b) => b.className + '|' + (b.getAttribute('aria-label') || ''));
  // Cards: bordered on four sides, first shown child is its heading. The inset
  // is to the heading's CONTENT box, so a heading row that carries the card's
  // padding itself (.card-head) measures the same as a padded card.
  const cards = [];
  for (const c of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(c);
    const bt = parseFloat(cs.borderTopWidth);
    if (!(bt > 0 && ['Left', 'Right', 'Bottom'].every((s) => parseFloat(cs[`border${s}Width`]) > 0))) continue;
    if (c.matches('button, input, select, textarea, a')) continue;
    const r = c.getBoundingClientRect();
    if (r.height < 48 || r.width < 120 || r.bottom <= 0 || r.top >= innerHeight * 4) continue;
    const h = [...c.children].find((k) => k.getBoundingClientRect().height > 0);
    if (!h || h.matches('button') || !h.matches('h1,h2,h3,h4,h5,.ef-sect,[class*="sect"],[class*="head"],[class*="-t"]')) continue;
    const hs = getComputedStyle(h);
    const top = h.getBoundingClientRect().top + parseFloat(hs.borderTopWidth) + parseFloat(hs.paddingTop);
    cards.push({ card: String(c.className).slice(0, 40), heading: h.innerText.trim().slice(0, 30), inset: Math.round(top - r.top - bt) });
  }
  return { bars, menus, cards };
});

// Every page, opened from a fresh boot the way the layout opens it.
const sweep = async (page, vp, theme, check) => {
  await boot(page, vp, theme);
  const phone = vp[0] < 640, pane = !phone && vp[0] < 1024;
  if (pane) await page.locator('[data-shell-menu]').click();
  const pages = phone ? Object.keys(PLACE).map((id) => ['place', id])
    : await page.locator('[data-shell-side] [data-shell-place], [data-shell-side] [data-side-section], [data-shell-side] [data-yp-part]')
      .evaluateAll((bs) => bs.map((b) => b.hasAttribute('data-shell-place') ? ['place', b.getAttribute('data-shell-place')]
        : b.hasAttribute('data-side-section') ? ['section', b.getAttribute('data-side-section')] : ['part', b.getAttribute('data-yp-part')]));
  expect(pages.length, 'the sweep reaches the places and the sections').toBeGreaterThan(phone ? 3 : 15);
  for (const [kind, id] of pages) {
    await page.goto('?elegant=1');
    await settled(page);
    if (phone) await page.locator(`[data-shell-tab="${id}"]`).click();
    else {
      if (pane) await page.locator('[data-shell-menu]').click();
      const sel = kind === 'place' ? `[data-shell-place="${id}"]` : kind === 'section' ? `[data-side-section="${id}"]` : `[data-yp-part="${id}"]`;
      await page.locator(`[data-shell-side] ${sel}`).first().click();
    }
    await page.waitForTimeout(700);
    await check({ kind, id, ...(await read(page)) });
  }
  return pages;
};

for (const vp of [[1194, 834], [820, 1180]]) {
  test(`(a) at ${vp.join('x')}, on every page, the bar names what the pane shows`, async ({ page }) => {
    test.setTimeout(300000);
    const found = [];
    await sweep(page, vp, 'light', ({ kind, id, bars }) => {
      // A place's bar names the place; over a section or part, the sheet heads
      // itself and the bar beneath is covered, so none is seen.
      const want = kind === 'place' ? [PLACE[id]] : [];
      for (const b of bars) if (!want.includes(b)) found.push(`${id}: the bar says "${b}"`);
      if (kind === 'place' && id === 'next') expect(bars, 'Next step shows its bar').toEqual(['Next step']);
    });
    expect(found).toEqual([]);
  });
}

for (const [vp, want] of [[[1194, 834], 0], [[820, 1180], 1], [[390, 844], 0]]) {
  test(`(b) at ${vp.join('x')}, every page shows ${want} menu button${want === 1 ? '' : 's'} of its own`, async ({ page }) => {
    test.setTimeout(300000);
    const found = [];
    await sweep(page, vp, 'light', ({ kind, id, menus }) => {
      // At 820 a modal sheet may cover the pane bar's ☰; never a second one.
      const ok = want === 1 && kind !== 'place' ? menus.length <= 1 : menus.length === want;
      if (!ok) found.push(`${id}: ${menus.length} (${menus.join(', ')})`);
    });
    expect(found).toEqual([]);
  });
}

for (const [vp, theme] of [[[1194, 834], 'light'], [[1194, 834], 'dark'], [[390, 844], 'light']]) {
  test(`(c) ${theme} at ${vp.join('x')}, every card heading sits 16px inside its card`, async ({ page }) => {
    test.setTimeout(300000);
    const found = [];
    let measured = 0;
    await sweep(page, vp, theme, ({ id, cards }) => {
      measured += cards.length;
      for (const c of cards) if (c.inset !== 16) found.push(`${id}: ${c.card} "${c.heading}" at ${c.inset}px`);
    });
    expect(measured, 'the sweep measured cards').toBeGreaterThan(0);
    expect(found).toEqual([]);
  });
}
