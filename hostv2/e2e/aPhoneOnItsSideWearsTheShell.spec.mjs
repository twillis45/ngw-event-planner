// ─── A PHONE HELD SIDEWAYS WEARS THE NEW SHELL (owner, 12/4/2026) ──────────────
// A phone on its side is 640–1023 wide and wider than tall. navLayout() used to
// send it to 'menu', which has no shell, so the one screen What's New described
// as "four tabs along the bottom" opened on the old board instead. The owner
// said yes to the side list (option A, the iPad's sidebar of places and parts,
// with the page beside it), because the screen is wide but short.
// Renders and readings: https://claude.ai/artifact/Lf8wRGwVxB31nR2ToA24k8.
//
// At each sideways size, in the shipped default (no switch):
//   - data-shell is set, and it is the side list;
//   - the side list is 220 wide and its parts start on its first screen,
//     without scrolling it (the short band packs the places two by two);
//   - nothing scrolls sideways;
//   - every target a finger can reach clears 44px;
//   - the event's name is on the screen once.
// And turning the phone mid-task, upright to sideways and back, keeps her in
// the part she had open with what she had typed.
//
// THE NOTCH (coordinator, 12/4/2026, after the round 2 renders): a phone on its
// side has the notch on one edge and reports a safe-area inset there (and, on a
// real iPhone, on both). The side list's rows clear the left inset, and the
// pane's words, controls and top-bar action clear the right. Checked with the
// notch on the left, then on the right, through Chromium's safe-area override.
//
// THE SIDE LIST IS THE IPAD'S SIDEBAR: each row says the same status the iPad
// sidebar says for the same plan, and the One-Event Pass row is reachable
// wherever the iPad has one. (Whether those statuses match their pages is
// theIPadReviewTellsTheTruth's rule; holding the two equal carries it here.)
// Made-up plans; no real names or numbers.
import { test, expect, settled, dateIn, turnTo, layoutSettled, chromiumOnly } from './fixtures.mjs';
import { TOKENS, readScreen, misses, boot as bootDepth, openDoor } from './oneColumnRule.mjs';

// A phone, not a short desktop window: touch, and a coarse pointer, as the
// mobile project is (playwright.config.mjs). Its targets are sized for a finger.
test.use({ hasTouch: true, isMobile: true });

const SIDEWAYS = [[860, 430], [932, 430], [740, 360], [667, 375]];
const EV = {
  id: 'side-phone', name: 'Lantern supper on the porch', type: 'Dinner party', createdAt: '2026-11-20', date: dateIn(30),
  startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  vendors: [], budget: [], timeline: [], guests: [],
};

const boot = async (page, w, h, q = '') => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto(q);
  await settled(page);
};

const side = (page) => page.locator('[data-shell-side]');

// A notch on one edge, before the page loads (Chromium's safe-area override).
const notch = async (page, edge) => {
  const s = await page.context().newCDPSession(page);
  await s.send('Emulation.setSafeAreaInsetsOverride', { insets: { left: edge === 'left' ? 59 : 0, right: edge === 'right' ? 59 : 0, top: 0, bottom: 21 } });
};
// What sits under the notch: a side-list row's label or icon left of the left
// inset, or a word or control of the page (pane, part page, top bar) past
// either inset. Leaves only, so a background that runs to the edge is fine.
const underTheNotch = (page, L, R) => page.evaluate(({ L, R }) => {
  const W = innerWidth, H = innerHeight;
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < H && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.01 && !e.closest('[inert], [aria-hidden="true"], .sr-only'); };
  const name = (e) => (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 32);
  const bad = [];
  for (const e of document.querySelectorAll('[data-shell-side] .srail-l, [data-shell-side] .srail-i, [data-shell-side] .yp-st')) {
    if (vis(e) && e.getBoundingClientRect().left < L - 0.5) bad.push('side list: ' + name(e.closest('button') || e) + ' at ' + Math.round(e.getBoundingClientRect().left));
  }
  const leaves = [...document.querySelectorAll('.stagewrap > .app *, .stagewrap > .shell-panebar *, .gk.gk-v2 *')]
    .filter((e) => !e.closest('[data-shell-side]'))
    .filter((e) => e.matches('button, a[href], input, select, textarea, [role="button"]') || [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()))
    .filter(vis);
  // A word is where its glyphs are (its text), a control where its box is.
  const box = (e) => {
    if (e.matches('button, a[href], input, select, textarea, [role="button"]')) return e.getBoundingClientRect();
    const rs = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => { const g = document.createRange(); g.selectNodeContents(n); return g.getBoundingClientRect(); });
    return { left: Math.min(...rs.map((x) => x.left)), right: Math.max(...rs.map((x) => x.right)) };
  };
  for (const e of leaves) {
    const r = box(e);
    if (r.right > W - R + 0.5 || r.left < L - 0.5) bad.push('page: ' + name(e) + ' at ' + Math.round(r.left) + '–' + Math.round(r.right));
  }
  return [...new Set(bad)].slice(0, 12);
}, { L, R });

// THE WATCH PARTY (the iPad review's plan): parts in every state, and a pass row.
const gw = (i, extra) => ({ id: 'wg' + i, name: 'Guest ' + (i + 1), email: 'wg' + i + '@example.com', rsvp: 'Yes', ...extra });
const WATCH = {
  id: 'side-watch', name: 'Finals watch party', type: 'Watch Party', date: dateIn(2), startTime: '19:00', createdAt: dateIn(-10),
  guestMode: 'list', guestCountSource: 'host', vendors: [], budget: [], timeline: [],
  venue: 'Riverside Hall', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', venueConfirmed: true,
  capacityOwned: { 'second screen': true },
  guests: [gw(0, { meal: 'Pescatarian', diets: ['Pescatarian'] }), ...Array.from({ length: 12 }, (_, i) => gw(i + 1, i < 9 ? { meal: 'Standard' } : {}))],
};
const bootWith = async (page, w, h, ev) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('');
  await settled(page);
};
// Every side-list row and the status it shows, in order.
const sideStatuses = (page) => page.locator('[data-shell-side] [data-shell-row]').evaluateAll((els) => els.map((el) => {
  const k = el.getAttribute('data-side-section') || el.getAttribute('data-yp-part') || el.getAttribute('data-shell-place') || (el.matches('[data-shell-plan]') ? 'plan' : el.matches('[data-shell-search]') ? 'search' : el.textContent.trim());
  const t = el.querySelector('[data-yp-state]');
  return k + ': ' + (t ? t.getAttribute('data-yp-state') : '-');
}));

// What a finger can reach: visible, on top at its centre, and an interactive role.
const smallTargets = (page) => page.evaluate(() => {
  const W = innerWidth, H = innerHeight;
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < H && r.right > 0 && r.left < W && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.01; };
  const onTop = (e) => { const r = e.getBoundingClientRect(); const t = document.elementFromPoint(Math.min(Math.max(r.left + r.width / 2, 0), W - 1), Math.min(Math.max(r.top + r.height / 2, 0), H - 1)); return t && (t === e || e.contains(t)); };
  return [...document.querySelectorAll('button, a[href], [role="button"], [role="tab"], input:not([type="hidden"]), select, textarea, summary')]
    .filter(vis).filter(onTop)
    .map((e) => { const r = e.getBoundingClientRect(); return { name: (e.getAttribute('aria-label') || e.innerText || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 40), w: Math.round(r.width), h: Math.round(r.height) }; })
    .filter((t) => t.w < 44 || t.h < 44);
});

// Where the event's name is drawn: text a reader can see, not a screen-reader
// label, a tooltip or the print sheet.
const nameShown = (page, name) => page.evaluate((name) => {
  const W = innerWidth, H = innerHeight;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const hosts = new Set();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.textContent.includes(name)) continue;
    const el = n.parentElement;
    if (el.closest('.sr-only, [aria-hidden="true"], [hidden]')) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    const r = range.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.bottom <= 0 || r.top >= H || r.right <= 0 || r.left >= W) continue;
    let shown = true;
    for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) < 0.01) { shown = false; break; } }
    if (shown) hosts.add(el);
  }
  return hosts.size;
}, name);

for (const [w, h] of SIDEWAYS) {
  test(`${w}x${h}: a sideways phone gets the side list, its parts on its first screen, nothing sideways, 44px targets, the name once`, async ({ page }) => {
    await boot(page, w, h);
    await expect(page.locator('.stagewrap'), 'a sideways phone wears the new shell').toHaveAttribute('data-shell', 'side');
    await expect(side(page)).toBeVisible();
    await expect(side(page).locator('[data-shell-place]')).toHaveText(['Next step', 'Your plan', 'The Day', 'After']);
    await expect(page.locator('[data-shell-tabs]'), 'the side list replaces the tab bar').toHaveCount(0);

    const sb = await side(page).boundingBox();
    expect(Math.round(sb.width), 'the short band narrows the side list').toBe(220);

    // The parts start on the side list's first screen: its first part row is
    // wholly inside what shows, with the list not scrolled.
    expect(await side(page).evaluate((e) => e.scrollTop)).toBe(0);
    const firstPart = side(page).locator('[data-yp-part], [data-side-section]').first();
    const fp = await firstPart.boundingBox();
    expect(fp.y + fp.height, `the first part ends at ${Math.round(fp.y + fp.height)}, past the ${h}px screen`).toBeLessThanOrEqual(Math.min(sb.y + sb.height, h));

    // Nothing scrolls sideways.
    const sw = await page.evaluate(() => [document.documentElement.scrollWidth, document.body.scrollWidth, innerWidth]);
    expect(sw[0], 'the page is wider than the screen').toBeLessThanOrEqual(sw[2]);
    expect(sw[1], 'the body is wider than the screen').toBeLessThanOrEqual(sw[2]);

    expect(await smallTargets(page), 'every target clears 44px').toEqual([]);
    expect(await nameShown(page, EV.name), 'the event name is drawn once').toBe(1);
  });
}

for (const [w, h] of SIDEWAYS) {
  test.describe(`${w}x${h} with a notch`, () => {
  // Only the notch tests need CDP; the side-list tests around them run on every engine.
  chromiumOnly(test, 'Emulation.setSafeAreaInsetsOverride (a notch) is a CDP command; no other engine can be given a safe-area inset');
  for (const edge of ['left', 'right']) {
    test(`${w}x${h}, notch on the ${edge}: the side list and the page clear it, on Next step and on a part`, async ({ page }) => {
      await notch(page, edge);
      await boot(page, w, h);
      await expect(page.locator('.stagewrap')).toHaveAttribute('data-shell', 'side');
      const L = edge === 'left' ? 59 : 0, R = edge === 'right' ? 59 : 0;
      // PREMISE: the inset reaches the page.
      expect(await page.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'padding-left:env(safe-area-inset-left,0px);padding-right:env(safe-area-inset-right,0px)'; document.body.append(d); const cs = getComputedStyle(d); const v = [parseFloat(cs.paddingLeft), parseFloat(cs.paddingRight)]; d.remove(); return v; })).toEqual([L, R]);
      expect(await underTheNotch(page, L, R), 'on Next step, nothing sits under the notch').toEqual([]);
      await side(page).locator('[data-side-section="guests"]').click();
      await expect(page.getByRole('textbox', { name: 'Number of guests' }).or(page.getByRole('spinbutton', { name: 'Number of guests' }))).toBeVisible();
      await layoutSettled(page);
      expect(await underTheNotch(page, L, R), 'with Guests open, nothing sits under the notch').toEqual([]);
    });
  }
  });

  test(`${w}x${h}: each side-list row says what the iPad sidebar says, and the pass row is reachable`, async ({ page }) => {
    // The iPad first: the 11" held sideways, the sidebar the owner reviewed.
    await bootWith(page, 1194, 834, WATCH);
    await expect(page.locator('.stagewrap')).toHaveAttribute('data-shell', 'side');
    const ipad = await sideStatuses(page);
    const ipadPass = await page.locator('[data-shell-side] .srail-pass').count();
    const ipadProg = await side(page).locator('[data-side-prog]').textContent();
    // PREMISE: the plan has statuses to compare, and the iPad has a pass row.
    expect(ipad.filter((r) => !r.endsWith(': -')).length).toBeGreaterThan(4);
    expect(ipadPass).toBe(1);

    await turnTo(page, { width: w, height: h });
    await expect(page.locator('.stagewrap')).toHaveAttribute('data-shell', 'side');
    await expect(side(page)).toHaveCSS('width', '220px');
    expect(await sideStatuses(page), 'the sideways side list is the iPad sidebar, row for row').toEqual(ipad);
    await expect(side(page).locator('[data-side-prog]'), 'and counts the same').toHaveText(ipadProg);

    // The pass row: in the list, scrolled to, wholly on the screen, a finger's
    // size, and it opens the pass.
    const pass = side(page).locator('.srail-pass');
    await expect(pass).toHaveCount(ipadPass);
    await pass.scrollIntoViewIfNeeded();
    const b = await pass.boundingBox();
    expect(b.y, 'the pass row starts on the screen').toBeGreaterThanOrEqual(0);
    expect(b.y + b.height, 'the pass row ends on the screen').toBeLessThanOrEqual(h);
    expect(Math.min(b.width, b.height), 'the pass row clears 44px').toBeGreaterThanOrEqual(44);
    await pass.click();
    await expect(page.locator('#sheet-title')).toHaveText('The One-Event Pass');
  });
}

test('turning the phone mid-task keeps the shell in step and loses nothing', async ({ page }) => {
  await boot(page, 375, 667);
  await expect(page.locator('.stagewrap')).toHaveAttribute('data-shell', 'new');
  await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click();
  await page.locator('[data-your-plan] [data-yp-section]', { hasText: 'Guests' }).first().click();
  const count = page.getByRole('textbox', { name: 'Number of guests' }).or(page.getByRole('spinbutton', { name: 'Number of guests' }));
  await expect(count).toBeVisible();
  // Typed, not yet saved: the thing a re-layout would drop.
  await count.fill('23');

  await turnTo(page, { width: 667, height: 375 });
  await expect(page.locator('.stagewrap'), 'on its side: the side list').toHaveAttribute('data-shell', 'side');
  await expect(side(page)).toBeVisible();
  await expect(count, 'the part she had open is still open').toBeVisible();
  await expect(count, 'what she typed survives the turn').toHaveValue('23');

  await turnTo(page, { width: 375, height: 667 });
  await expect(page.locator('.stagewrap'), 'upright again: the tabs').toHaveAttribute('data-shell', 'new');
  await expect(count).toBeVisible();
  await expect(count, 'and survives the turn back').toHaveValue('23');
  await expect(page.getByRole('button', { name: 'Plan for 23' }), 'her number is the one the action saves').toBeVisible();
});

test('the escape hatch still works: ?shell=old on a sideways phone is the old board', async ({ page }) => {
  await boot(page, 860, 430, '?shell=old');
  await expect(page.locator('.stagewrap')).not.toHaveAttribute('data-shell', /.+/);
  await expect(side(page)).toHaveCount(0);
});

// THE NOTCH AT THE TOP, HELD UPRIGHT (depth look, 12/26/2026): the one top line clears it, and so do the way back, Done and the page's lit key.
// The rule itself is oneColumnRule.mjs; it is checked here because this file already holds the shell's notch cells.
test.describe('held upright with a notch, the depth look', () => {
  chromiumOnly(test, 'Emulation.setSafeAreaInsetsOverride (a notch) is a CDP command; no other engine can be given a safe-area inset');
  for (const [w, h] of [[390, 844], [820, 1180]]) for (const id of ['meaning', 'venue', 'calendar'])
    test(`${id} at ${w}x${h}: the top line and its keys clear the notch`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      const s = await page.context().newCDPSession(page);
      await s.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59, topMax: 59 } });
      await bootDepth(page);
      await openDoor(page, { attr: 'data-yp-section', id });
      await layoutSettled(page);
      const at = await page.evaluate(readScreen, TOKENS);
      expect(at.tokens.notch, 'premise: the inset reaches the page').toBe(59);
      expect(misses(at, null), 'nothing on the top line is under the notch or off the line').toEqual([]);
    });
});
