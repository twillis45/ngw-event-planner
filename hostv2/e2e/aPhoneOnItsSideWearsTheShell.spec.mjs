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
// Made-up plan; no real names or numbers.
import { test, expect, settled, dateIn } from './fixtures.mjs';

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

test('turning the phone mid-task keeps the shell in step and loses nothing', async ({ page }) => {
  await boot(page, 375, 667);
  await expect(page.locator('.stagewrap')).toHaveAttribute('data-shell', 'new');
  await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click();
  await page.locator('[data-your-plan] [data-yp-section]', { hasText: 'Guests' }).first().click();
  const count = page.getByRole('textbox', { name: 'Number of guests' }).or(page.getByRole('spinbutton', { name: 'Number of guests' }));
  await expect(count).toBeVisible();
  // Typed, not yet saved: the thing a re-layout would drop.
  await count.fill('23');

  await page.setViewportSize({ width: 667, height: 375 });
  await expect(page.locator('.stagewrap'), 'on its side: the side list').toHaveAttribute('data-shell', 'side');
  await expect(side(page)).toBeVisible();
  await expect(count, 'the part she had open is still open').toBeVisible();
  await expect(count, 'what she typed survives the turn').toHaveValue('23');

  await page.setViewportSize({ width: 375, height: 667 });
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
