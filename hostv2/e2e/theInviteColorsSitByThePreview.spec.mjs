// ─── THE INVITE'S COLORS SIT BY ITS PREVIEW (owner, 12/2/2026) ──────────────
// Owner: "In some views, color options for invite need to be closer to
// preview", then "The invite share page on iPad." Measured live (v2026.12.02.7):
// on Design this page the colors came after Layout, the message, who it's from
// and the photo, 687-755px under the preview. In landscape the preview was gone
// by the time the colors were on screen, so a tap changed something she
// couldn't see. Approved renders (12/2/2026): from 1024 wide (UX_13's split)
// the preview is pinned in its own column with the colors leading the column
// beside it; below that, the colors sit directly under the preview.
//
// Measured as it opens, at the three iPad sizes, in all three shells: the
// colors are wholly on screen, the preview at least 60% on screen, and the
// colors within 120px under the preview or beside it (within 64px). From 1024,
// the preview stays on screen when the page is scrolled to its end. Made-up
// plan, read from this browser only; nothing is sent.
// MOVED (owner-approved invite renders, frame r2-1, 12/4/2026): the colors are
// the Looks deck, the preview its card. What steps the colors is the deck's
// ‹ dots › row under the card; the same floors hold for it.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const EV = {
  id: 'colors-near', name: 'Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20', date: dateIn(20), startTime: '18:00', startTimeSource: 'host',
  venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA', guestMode: 'list', guestEstimate: 8, guestCountSource: 'host',
  rsvpCode: 'colors-near-code-0001', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(10),
  hostName: 'Dana Lane', hostContact: '(555) 010-2299', deckLine: 'Come hungry, leave happy', vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com' }],
};
const SHELLS = [['the default shell', '?elegant=1'], ['parts=new', '?elegant=1&parts=new'], ['the new shell', '?elegant=1&shell=new&parts=new']];
const SIZES = [[1194, 834], [834, 1194], [1024, 1366]];
const VIEW = '[data-guests-kit] [data-view="invite-design"]';

const openDesign = async (page, q, [w, h]) => {
  await page.setViewportSize({ width: w, height: h });
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto(q);
  await settled(page);
  await openSectionByName(page, PART_NAME.guests, { settle: 700 });
  await page.locator('[data-guests-kit]').getByText('Your invite', { exact: true }).first().click();
  await page.locator('[data-guests-kit] [data-open-design]').first().click();
  await expect(page.locator(VIEW + ' [data-preview-frame]')).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(800);
};

// Where the preview (the deck's card) and the deck's ‹ dots › row are, in the viewport.
const where = (page) => page.evaluate((sel) => {
  const v = document.querySelector(sel);
  const p = v.querySelector('[data-preview-frame]').getBoundingClientRect();
  const s = v.querySelector('[data-looks-deck] .lk-nav').getBoundingClientRect();
  const shown = (r) => Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) / r.height;
  const beside = s.top < p.bottom && s.bottom > p.top;
  return {
    preview: +shown(p).toFixed(2), colors: +shown(s).toFixed(2), beside,
    gap: Math.round(beside ? Math.max(p.left - s.right, s.left - p.right) : s.top - p.bottom),
  };
}, VIEW);

for (const [shell, q] of SHELLS) for (const vp of SIZES) {
  test(`${shell} at ${vp[0]}x${vp[1]}: the colors open on screen beside or right under the preview`, async ({ page }) => {
    await openDesign(page, q, vp);
    const at = await where(page);
    expect({
      colorsOnScreen: at.colors >= 0.99,
      previewOnScreen: at.preview >= 0.6,
      near: at.beside ? at.gap >= 0 && at.gap <= 64 : at.gap >= 0 && at.gap <= 120,
    }, JSON.stringify(at)).toEqual({ colorsOnScreen: true, previewOnScreen: true, near: true });
    if (vp[0] >= 1024) {
      // Pinned: scrolled to the page's end, the preview is still there.
      await page.locator(VIEW).evaluate((v) => v.scrollTo(0, v.scrollHeight));
      await page.waitForTimeout(300);
      const end = await where(page);
      expect(end.preview, 'preview on screen at the end of the page ' + JSON.stringify(end)).toBeGreaterThanOrEqual(0.6);
    }
  });
}
