// ─── THE PART PAGE'S BAR HAS THE PAGE BEHIND IT (live check .16, 12/1/2026) ──
// At 1440 with a card docked beside the page, scrolling a part page left
// "‹ Your plan" and the page's button floating over the content: no background,
// so "7 open" on What could go wrong and "8 to settle" on Calls to make showed
// through under them. They were fine at open. The bar (the back link and the
// one action) is positioned over the scrolling view, and nothing was behind it.
// It now sits on the page's own surface, once, for every part page.
//
// Measured after scrolling: (1) the band behind the bar is opaque, and (2) in a
// screenshot of the bar's strip, with the two buttons masked out, every pixel
// is the page's background: nothing scrolled under it paints through.
// Made-up plan; every non-GET request is aborted.
import { test, expect, settled, dateIn } from './fixtures.mjs';
import { PNG } from 'pngjs';

const EV = {
  id: 'E2E_BAR', name: 'Send-off at the hall', type: 'Retirement Party', createdAt: '2026-11-20', date: dateIn(40),
  guestMode: 'count', guestEstimate: 60, guestCount: 60, guestCountSource: 'host',
  venue: 'The Grange Hall', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', venueConfirmed: true,
  vendors: [], budget: [], timeline: [], guests: [],
};

const boot = async (page) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('./?elegant=1&parts=new');
  await settled(page);
};

const openPart = async (page, door, part) => {
  const row = page.locator('[data-shell-row]:visible, .srail-row:visible').filter({ hasText: new RegExp('^\\s*' + door, 'i') });
  await row.first().click();
  const kit = page.locator(`[data-parts-kit="${part}"]`);
  await expect(kit).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(900);
  return kit;
};

// Scroll the page's view all the way down, so the head of the page sits under the bar.
const scrollView = (page, part) => page.evaluate((p) => {
  const v = document.querySelector(`[data-parts-kit="${p}"] .view`);
  v.scrollTop = v.scrollHeight;
  return { top: v.scrollTop, max: v.scrollHeight - v.clientHeight };
}, part);

const measureBar = async (page, part) => {
  const m = await page.evaluate((p) => {
    const kit = document.querySelector(`[data-parts-kit="${p}"]`);
    const app = kit.querySelector('.gk-app'); const view = app.querySelector('.view');
    const nav = view.querySelector(':scope > .navbar'); const act = kit.querySelector('.action');
    const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
    const a = box(app); const v = box(view);
    // The bar's strip: the pane's width, from its top to the view's content edge.
    // The bar's strip runs to where the page's content may start: the view's
    // top border plus its top padding (#421 made the 60px a border).
    const vcs = getComputedStyle(view);
    const pad = parseFloat(vcs.borderTopWidth) + parseFloat(vcs.paddingTop);
    const band = getComputedStyle(app, '::before');
    const bg = getComputedStyle(kit).backgroundColor;
    return { strip: { x: Math.ceil(a.x), y: Math.ceil(a.y), w: Math.floor(a.w) - 16, h: Math.floor(pad) - 2 },
      masks: [nav, act].filter(Boolean).map(box), bg, band: { content: band.content, bg: band.backgroundColor, h: parseFloat(band.height) },
      scrolled: view.scrollTop, viewTop: v.y };
  }, part);
  return m;
};

const rgba = (s) => (s.match(/[\d.]+/g) || []).map(Number);

for (const [door, part] of [['What could go wrong', 'risks'], ['Calls to make', 'calls']]) {
  test(`${part}: at 1440 with a card docked, the scrolled page never shows through the bar`, async ({ page }) => {
    await boot(page);
    await openPart(page, door, part);
    const s = await scrollView(page, part);
    expect(s.max, 'the page scrolls, so something sits under the bar').toBeGreaterThan(40);
    await page.waitForTimeout(400);
    const m = await measureBar(page, part);
    expect(m.scrolled).toBeGreaterThan(40);
    // (1) Pixels: the strip, buttons masked out, is all page background.
    const shot = PNG.sync.read(await page.screenshot({ clip: { x: m.strip.x, y: m.strip.y, width: m.strip.w, height: m.strip.h } }));
    const [br, bgc, bb] = rgba(m.bg);
    // A button's own edge and drop shadow belong to the bar (6px around it).
    const masked = (x, y) => m.masks.some((k) => x >= k.x - m.strip.x - 6 && x <= k.x - m.strip.x + k.w + 6 && y >= k.y - m.strip.y - 6 && y <= k.y - m.strip.y + k.h + 6);
    let off = 0; let seen = 0;
    for (let y = 0; y < shot.height; y++) for (let x = 0; x < shot.width; x++) {
      if (masked(x, y)) continue; seen++;
      const i = (y * shot.width + x) * 4;
      if (Math.abs(shot.data[i] - br) + Math.abs(shot.data[i + 1] - bgc) + Math.abs(shot.data[i + 2] - bb) > 12) off++;
    }
    expect(seen).toBeGreaterThan(1000);
    expect(off, `${off} of ${seen} pixels in the bar's strip are content showing through`).toBe(0);
    // (2) The band behind the bar is there and opaque, in the page's own color.
    const [r, g, b, al = 1] = rgba(m.band.bg);
    expect(m.band.content, 'a band sits behind the bar').not.toBe('none');
    expect(al, 'the band is opaque').toBe(1);
    expect([r, g, b]).toEqual(rgba(m.bg).slice(0, 3));
    expect(m.band.h).toBeGreaterThanOrEqual(m.strip.h);
  });
}

test('at open the bar and the page head are unchanged: the head starts below the bar', async ({ page }) => {
  await boot(page);
  const kit = await openPart(page, 'What could go wrong', 'risks');
  const gap = await kit.evaluate((k) => {
    const nav = k.querySelector('.view > .navbar').getBoundingClientRect();
    const head = k.querySelector('.view h1, .view .lt').getBoundingClientRect();
    return head.top - nav.bottom;
  });
  expect(gap).toBeGreaterThanOrEqual(0);
});
