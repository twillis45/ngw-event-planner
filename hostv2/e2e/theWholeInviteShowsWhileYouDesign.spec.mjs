// ─── THE WHOLE INVITE SHOWS WHILE YOU DESIGN IT (owner, 12/5/2026) ──────────
// Owner: "Invite should have full view on design this page. And should it say
// design this page." Measured on main (05ad7ce4) as the page opened: the card
// (the guest's own page, .inv2-sheet, inside the preview frame) was 44% on
// screen at 390x844, 42% at 375x667, 67% at 1194x834 and 41% at 834x1194, in
// light and dark alike. The frame was a fixed 360px (560 on the split), so the
// reply buttons and the countdown were always cut off.
// Approved renders (owner, 12/5/2026): the guest's page drawn at a phone's
// width and its full height, scaled to the room above the look's controls
// (never above 100%), so the whole card shows and a change shows with it,
// without scrolling. The page is titled "Design your invite", and every door
// to it carries that one name (UX_11 rule 8).
// The card is measured through the frame: its box, moved out of the iframe,
// cut by the frame, the page's scroll view and the window. Made-up plan, read
// from this browser only; every non-GET request is aborted, nothing is sent.
import { test, expect, settled, dateIn, openSectionByName, partTitle } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const EV = {
  id: 'whole-invite', name: 'Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20', date: dateIn(20), startTime: '18:00', startTimeSource: 'host',
  venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA', guestMode: 'list', guestEstimate: 8, guestCountSource: 'host',
  rsvpCode: 'whole-invite-code-0001', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(10),
  hostName: 'Dana Lane', hostContact: '(555) 010-2299', deckLine: 'Come hungry, leave happy', vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com' }],
};
const SIZES = [[390, 844], [375, 667], [1194, 834], [834, 1194]];
const VIEW = '[data-guests-kit] [data-view="invite-design"]';
const TITLE = 'Design your invite';

const boot = async (page, [w, h], theme = 'light', ev = EV) => {
  await page.setViewportSize({ width: w, height: h });
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.addInitScript(([e, th]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', th);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [ev, theme]);
  await page.goto('?elegant=1');
  await settled(page);
};
const toYourInvite = async (page) => {
  await openSectionByName(page, PART_NAME.guests, { settle: 700 });
  await page.locator('[data-guests-kit]').getByText('Your invite', { exact: true }).first().click();
  await expect(partTitle(page)).toHaveText('Your invite');
};
const openDesign = async (page) => {
  await toYourInvite(page);
  await page.locator('[data-guests-kit="invite"] [data-open-design]').click();
  await expect(page.locator(VIEW + ' [data-preview-frame]')).toBeVisible({ timeout: 10_000 });
};

// The card on screen, measured through the frame.
const card = (page) => page.evaluate((sel) => {
  const v = document.querySelector(sel);
  const ifr = v && v.querySelector('.lk-card iframe[data-invite-preview]');
  const d = ifr && ifr.contentDocument;
  const c = d && d.querySelector('.inv2-sheet');
  if (!c) return null;
  const fr = ifr.getBoundingClientRect();
  const s = fr.height / ifr.offsetHeight;       // the frame's own scale, 1 when unscaled
  const cr = c.getBoundingClientRect();
  const top = fr.top + cr.top * s, bottom = fr.top + cr.bottom * s;
  const vr = v.getBoundingClientRect();
  const lo = Math.max(fr.top, vr.top, 0), hi = Math.min(fr.bottom, vr.bottom, innerHeight);
  const shown = Math.max(0, Math.min(bottom, hi) - Math.max(top, lo));
  const use = v.querySelector('[data-use-look]');
  const u = use && use.getBoundingClientRect();
  return {
    share: +(shown / (bottom - top)).toFixed(3), full: Math.round(bottom - top), width: Math.round(fr.width),
    top: Math.round(top), bottom: Math.round(bottom), scrollTop: v.scrollTop,
    useOnScreen: u ? u.top >= 0 && u.bottom <= innerHeight : null, look: ifr.title,
  };
}, VIEW);
// Wait until the card has settled: two equal readings, the frame's page drawn.
const settledCard = async (page) => {
  let last = null;
  for (let i = 0; i < 40; i++) {
    const c = await card(page);
    if (c && last && JSON.stringify(c) === JSON.stringify(last)) return c;
    last = c; await page.waitForTimeout(250);
  }
  return last;
};

for (const vp of SIZES) for (const theme of ['light', 'dark']) {
  test(`${vp[0]}x${vp[1]} ${theme}: the whole invite is on screen as the page opens, titled "${TITLE}"`, async ({ page }) => {
    await boot(page, vp, theme);
    await openDesign(page);
    const c = await settledCard(page);
    expect(c, 'the card is drawn').not.toBeNull();
    expect({ share: c.share >= 0.99, inWindow: c.top >= 0 && c.bottom <= vp[1] }, JSON.stringify(c)).toEqual({ share: true, inWindow: true });
    await expect(page.locator(VIEW + ' h1')).toHaveText(TITLE);
    await expect(page.locator('[data-guests-kit]')).toHaveAttribute('aria-label', TITLE);
  });
}

for (const vp of SIZES) {
  test(`${vp[0]}x${vp[1]}: a look tried on, and the layout changed, show whole without scrolling`, async ({ page }) => {
    await boot(page, vp);
    await openDesign(page);
    await settledCard(page);
    const next = page.locator(VIEW + ' [aria-label="Next look"]');
    await next.click(); await next.click();
    await expect(page.locator(VIEW + ' [data-use-look]')).toBeVisible();
    let c = await settledCard(page);
    expect({ share: c.share >= 0.99, scrolled: c.scrollTop, use: c.useOnScreen }, 'trying a look ' + JSON.stringify(c)).toEqual({ share: true, scrolled: 0, use: true });
    // Legible enough to judge: the whole card is never narrower than 150px on screen.
    expect(c.width, 'the card on screen ' + JSON.stringify(c)).toBeGreaterThanOrEqual(150);
    if (vp[0] === 834) expect(c.full, 'full size in iPad portrait').toBeGreaterThanOrEqual(c.width * 2);
    // Layout → At a glance: a saved change reloads the frame; the new card is whole.
    await page.locator(VIEW + ' [data-layout-menu]').click();
    await page.getByRole('menuitemradio', { name: /At a glance/ }).click();
    await page.waitForTimeout(400);
    c = await settledCard(page);
    // (Opening the menu may scroll the page to show its list; the card is still whole in the window.)
    expect({ share: c.share >= 0.99, inWindow: c.top >= 0 && c.bottom <= vp[1] }, 'At a glance ' + JSON.stringify(c)).toEqual({ share: true, inWindow: true });
  });
}

// ONE DOOR, ONE NAME: every way in lands on the page by its one name.
for (const vp of [[390, 844], [1194, 834]]) {
  test(`${vp[0]}: every door is named "${TITLE}" and opens it`, async ({ page }) => {
    await boot(page, vp);
    await toYourInvite(page);
    // The preview on Your invite opens it too.
    await page.locator('[data-guests-kit="invite"] [data-preview-tap]').click();
    await expect(partTitle(page)).toHaveText(TITLE);
    // Make it yours → More → All five: its row carries the same name.
    await page.goto('?elegant=1'); await settled(page);
    await openSectionByName(page, PART_NAME.meaning, { settle: 700 });
    await page.locator('[data-parts-kit="meaning"]').getByRole('button', { name: 'More' }).click();
    await page.locator('[data-more] [data-row="all"]').click();
    await expect(page.getByRole('button', { name: /Invite page/ })).toHaveCount(0);
    await page.getByRole('button', { name: new RegExp('^' + TITLE) }).first().click();
    await expect(partTitle(page)).toHaveText(TITLE);
  });
}
