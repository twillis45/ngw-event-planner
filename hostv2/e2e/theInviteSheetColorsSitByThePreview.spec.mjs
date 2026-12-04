// ─── THE INVITE PAGE SHEET'S COLORS SIT BY ITS PREVIEW (owner, 12/2/2026) ───
// The older "Invite page" sheet (Share & invite, the default shell) opened with
// Layout, then the preview, the message, who it's from and the photo, and the
// colors last: 725px under the preview (measured live). No color was on screen
// when it opened at any iPad size. Approved renders (12/2/2026), matching Design
// this page (theInviteColorsSitByThePreview): from 1024 wide two columns, the
// colors, their note and Arrange on the left, the preview pinned on the right;
// below that the colors directly under a 340px preview, every choice on
// screen; Layout just under the colors. Words, swatches and saving unchanged.
//
// Measured inside the sheet's own visible area, as it opens, at the three iPad
// sizes: every color choice on screen, the preview at least 60% on screen, the
// colors within 120px under it or beside it (within 64px), and Layout after the
// colors. From 1024, the preview is still on screen at the sheet's end. Made-up
// plan, read from this browser only; nothing is sent.
import { test, expect, settled, dateIn } from './fixtures.mjs';

const EV = {
  id: 'sheet-colors', name: 'Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20', date: dateIn(20), startTime: '18:00', startTimeSource: 'host',
  venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA', guestMode: 'list', guestEstimate: 8, guestCountSource: 'host',
  rsvpCode: 'sheet-colors-code-0001', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(10),
  hostName: 'Dana Lane', hostContact: '(555) 010-2299', deckLine: 'Come hungry, leave happy', vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com' }],
};
const SIZES = [[1194, 834], [834, 1194], [1024, 1366]];
const PANEL = '[data-invite-panel]';

const openSheet = async (page, [w, h]) => {
  await page.setViewportSize({ width: w, height: h });
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-analytics-notice-seen', '1');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  // This spec is the older "Invite page" sheet, so it names the old path under the
  // #417 flip. The new path's Design this page: theInviteColorsSitByThePreview.
  await page.goto('?elegant=1&parts=old&open=invite');
  await settled(page);
  await expect(page.locator('#sheet-title')).toHaveText('Invite page', { timeout: 15_000 });
  await expect(page.locator(PANEL + ' [data-invite-preview]')).toBeVisible();
  await page.waitForTimeout(800);
};

// Where the preview and the colors are, inside the sheet's visible area.
const where = (page) => page.evaluate((sel) => {
  const panel = document.querySelector(sel);
  let top = 0, bot = innerHeight;
  for (let n = panel.parentElement; n; n = n.parentElement) {
    if (/(auto|scroll|hidden)/.test(getComputedStyle(n).overflowY)) { const r = n.getBoundingClientRect(); top = Math.max(top, r.top); bot = Math.min(bot, r.bottom); }
  }
  const p = panel.querySelector('[data-invite-preview]').getBoundingClientRect();
  const s = panel.querySelector('[data-invite-colors]').getBoundingClientRect();
  const lay = panel.querySelector('[role="radiogroup"][aria-label="Layout"]').getBoundingClientRect();
  const shown = (r) => Math.max(0, Math.min(r.bottom, bot) - Math.max(r.top, top)) / r.height;
  const beside = s.top < p.bottom && s.bottom > p.top;
  return {
    preview: +shown(p).toFixed(2), colors: +shown(s).toFixed(2), beside,
    gap: Math.round(beside ? Math.max(p.left - s.right, s.left - p.right) : s.top - p.bottom),
    layoutAfterColors: lay.top >= s.bottom,
    choices: panel.querySelectorAll('[data-invite-colors] [role="radio"]').length,
  };
}, PANEL);

for (const vp of [...SIZES]) {
  test(`the Invite page sheet at ${vp[0]}x${vp[1]}: every color opens on screen beside or right under the preview`, async ({ page }) => {
    await openSheet(page, vp);
    const at = await where(page);
    expect({
      colorsOnScreen: at.colors >= 0.99,
      previewOnScreen: at.preview >= 0.6,
      near: at.beside ? at.gap >= 0 && at.gap <= 64 : at.gap >= 0 && at.gap <= 120,
      layoutAfterColors: at.layoutAfterColors,
    }, JSON.stringify(at)).toEqual({ colorsOnScreen: true, previewOnScreen: true, near: true, layoutAfterColors: true });
    if (vp[0] >= 1024) {
      // Pinned: scrolled to the sheet's end, the preview is still there.
      await page.locator(PANEL).evaluate((p) => { for (let n = p.parentElement; n; n = n.parentElement) if (n.scrollHeight > n.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(n).overflowY)) { n.scrollTop = n.scrollHeight; break; } });
      await page.waitForTimeout(300);
      const end = await where(page);
      expect(end.preview, 'preview on screen at the sheet’s end ' + JSON.stringify(end)).toBeGreaterThanOrEqual(0.6);
    }
  });
}
