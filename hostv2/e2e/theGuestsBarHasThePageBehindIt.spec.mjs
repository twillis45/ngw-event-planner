// ─── THE GUESTS KIT'S BAR HAS THE PAGE BEHIND IT (live check .16, 12/2/2026) ─
// The same defect as the part pages (thePartBarHasThePageBehindIt): on a
// tablet or wider, the Guests kit's bar ("‹ Your plan" and the pane's one
// button) is positioned over the scrolling pane with nothing behind it, so a
// scrolled pane showed through under it. Each pane that carries the bar is
// checked at 1440 after scrolling it to the bottom: in a screenshot of the
// bar's strip, with the buttons masked out, every pixel is the page's
// background. The guest opened beside the list carries no bar at this size,
// so there is nothing for it to show through and it is not checked.
// Made-up guests (@example.com); every non-GET request is aborted.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
import { PNG } from 'pngjs';
import { PART_NAME } from './partNames.mjs';

const NAMES = Array.from({ length: 40 }, (_, i) => `Guest Number${i + 1}`);
const EV = {
  id: 'gk-bar', name: 'Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20', date: dateIn(20), startTime: '18:00', startTimeSource: 'host',
  venueKind: 'home', venueCity: 'Springfield, VA', guestMode: 'list', guestEstimate: 40, guestCountSource: 'host',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(10), vendors: [], budget: [], timeline: [],
  guests: NAMES.map((name, i) => ({ id: 'g' + i, name, email: `guest${i}@example.com` })),
};

const boot = async (page) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, PART_NAME.guests, { settle: 700 });
  await expect(page.locator('[data-guests-kit="guests"]')).toBeVisible();
  await page.waitForTimeout(600);
};

const rgba = (s) => (s.match(/[\d.]+/g) || []).map(Number);

// Scroll the view that holds this bar to the bottom, then read the bar's strip:
// the view's top border plus its top padding (#421 made the 60px a border).
const checkBar = async (page, label) => {
  const m = await page.evaluate(() => {
    const k = document.querySelector('[data-guests-kit]');
    const nav = [...k.querySelectorAll('.view > .navbar')].find((n) => n.getBoundingClientRect().width > 0);
    const view = nav.parentElement;
    let pane = nav.parentElement; while (pane && getComputedStyle(pane).position === 'static') pane = pane.parentElement;
    view.scrollTop = view.scrollHeight;
    const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
    const p = box(pane);
    const acts = [...pane.querySelectorAll('.action')].filter((a) => a.getBoundingClientRect().width > 0 && a.getBoundingClientRect().top < p.y + 80);
    // 16px in from each side: the kit frame's rounded corners are not the bar's.
    return { strip: { x: Math.ceil(p.x) + 16, y: Math.ceil(p.y), w: Math.floor(p.w) - 32, h: Math.floor(parseFloat(getComputedStyle(view).borderTopWidth) + parseFloat(getComputedStyle(view).paddingTop)) - 2 },
      masks: [nav, ...acts].map(box), bg: getComputedStyle(k).backgroundColor, scrolled: view.scrollTop, max: view.scrollHeight - view.clientHeight };
  });
  expect(m.max, `${label}: the pane scrolls, so something sits under the bar`).toBeGreaterThan(40);
  await page.waitForTimeout(400);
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
  expect(off, `${label}: ${off} of ${seen} pixels in the bar's strip are content showing through`).toBe(0);
};

test('the guest list, scrolled at 1440: nothing shows through its bar', async ({ page }) => {
  await boot(page);
  await checkBar(page, 'guest list');
});

const openKitPage = async (page, door, kitPage) => {
  await page.locator('[data-guests-kit] button').filter({ hasText: door }).first().click();
  await expect(page.locator(`[data-guests-kit="${kitPage}"]`)).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(700);
};

test('Your invite, scrolled at 1440: nothing shows through its bar', async ({ page }) => {
  await boot(page);
  await openKitPage(page, 'Your invite', 'invite');
  await checkBar(page, 'Your invite');
});

// Signed out, Updates and questions is one short line and cannot scroll; its
// bar is built the same way as Your invite's (the pane's own .view > .navbar).
// What is checked is that the pane carrying it has the opaque band behind it.
test('Updates and questions: its bar has the opaque band of the page behind it', async ({ page }) => {
  await boot(page);
  await openKitPage(page, 'Updates and questions', 'updates');
  const m = await page.evaluate(() => {
    const k = document.querySelector('[data-guests-kit]');
    const nav = [...k.querySelectorAll('.view > .navbar')].find((n) => n.getBoundingClientRect().width > 0);
    let pane = nav.parentElement; while (pane && getComputedStyle(pane).position === 'static') pane = pane.parentElement;
    const band = getComputedStyle(pane, '::before');
    return { content: band.content, bg: band.backgroundColor, h: parseFloat(band.height), page: getComputedStyle(k).backgroundColor,
      navBottom: nav.getBoundingClientRect().bottom - pane.getBoundingClientRect().top };
  });
  expect(m.content).not.toBe('none');
  const [r, g, b, a = 1] = rgba(m.bg);
  expect(a).toBe(1);
  expect([r, g, b]).toEqual(rgba(m.page).slice(0, 3));
  expect(m.h).toBeGreaterThanOrEqual(m.navBottom);
});
