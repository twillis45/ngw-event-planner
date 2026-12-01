// ─── YOUR PLAN USES THE WIDTH BESIDE THE SIDEBAR (owner, 12/1/2026) ──────────
// Follow-up to Shell S2/S3 (?shell=new). Owner's call: on a wide iPad and on
// a desktop the sidebar IS the list (every part with its state) and a part's
// page opens beside it as the detail, so Your plan gets no second list of the
// parts (UX_11 rule 8, one door). Its own page uses the width instead: Where
// you stand and Then, in order on the left; Who's confirmed and the risks on
// the right. Below 1140 wide the pane is narrow (UX_13 §1: a narrow pane
// stacks), so it stays one column. Made-up plan.
import { test, expect, settled, dateIn } from './fixtures.mjs';

const EV = {
  id: 'cust-yp-wide', name: 'Thanksgiving at ours', type: 'Thanksgiving', createdAt: '2026-11-20', date: dateIn(18),
  startTime: '15:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 14, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only',
  rsvpDeadline: dateIn(8), totalBudget: 900, vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Ada Pine', rsvp: 'Yes', email: 'ada@example.com' }, { id: 'g1', name: 'Bo Reed', phone: '555-0101' }],
};

const boot = async (page, { w, h, q = '?elegant=1&shell=new' }) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto(q);
  await settled(page);
  await page.locator('[data-shell-side] [data-shell-place="plan"]').click();
  await expect(page.locator('[data-your-plan]')).toBeVisible();
};
const box = (page, sel) => page.locator(sel).first().boundingBox();
const noSideScroll = async (page) => {
  const sx = await page.evaluate(() => [document.documentElement.scrollWidth - innerWidth,
    ...[...document.querySelectorAll('.app, .board')].map((e) => e.scrollWidth - e.clientWidth)]);
  for (const d of sx) expect(d).toBeLessThanOrEqual(1);
};

for (const [w, h] of [[1194, 834], [1366, 1024], [1440, 900]]) {
  test(`at ${w}x${h}: Where you stand and the order on the left, Who's confirmed and the risks on the right`, async ({ page }) => {
    await boot(page, { w, h });
    const head = await box(page, '[data-yp-head]');
    const stand = await box(page, '.bento');
    const then = await box(page, '.then-fold');
    const who = await box(page, '[data-who-confirmed]');
    const watch = await box(page, '.ef-watch');
    // The heading spans the pane, above both columns.
    expect(head.y + head.height).toBeLessThanOrEqual(Math.min(stand.y, who.y) + 1);
    // Left column: Where you stand, then the order under it.
    expect(then.y).toBeGreaterThanOrEqual(stand.y + stand.height - 1);
    expect(Math.abs(then.x - stand.x)).toBeLessThanOrEqual(2);
    // Right column: Who's confirmed, then the risks, beside the left one.
    expect(who.x).toBeGreaterThanOrEqual(stand.x + stand.width - 1);
    expect(watch.y).toBeGreaterThanOrEqual(who.y + who.height - 1);
    // The risks follow Who's confirmed closely: no column-high gap between them.
    expect(watch.y - (who.y + who.height)).toBeLessThanOrEqual(48);
    expect(Math.abs(watch.x - who.x)).toBeLessThanOrEqual(2);
    // Side by side: the right column starts level with the left one.
    expect(Math.abs(who.y - stand.y)).toBeLessThanOrEqual(24);
    // Neither column is cramped.
    expect(stand.width).toBeGreaterThanOrEqual(360);
    expect(who.width).toBeGreaterThanOrEqual(360);
    // The parts are listed once, in the sidebar.
    await expect(page.locator('[data-your-plan] [data-yp-section]').first()).toBeHidden();
    await noSideScroll(page);
  });
}

test('at 1024x768 the pane is narrow, so Your plan stays one column', async ({ page }) => {
  await boot(page, { w: 1024, h: 768 });
  const stand = await box(page, '.bento');
  const who = await box(page, '[data-who-confirmed]');
  expect(who.y).toBeGreaterThanOrEqual(stand.y + stand.height - 1);
  await noSideScroll(page);
});

test('a part still opens beside the sidebar as the detail, and Back returns to Your plan', async ({ page }) => {
  await boot(page, { w: 1194, h: 834, q: '?elegant=1&shell=new&parts=new' });
  await page.locator('[data-shell-side] [data-side-section="budget"]').click();
  await expect(page.locator('[data-shell-side] [data-side-section="budget"]')).toHaveAttribute('aria-current', 'page');
  const side = await box(page, '[data-shell-side]');
  const back = page.getByRole('button', { name: 'Back to Your plan' });
  await expect(back).toBeVisible();
  expect((await back.boundingBox()).x).toBeGreaterThanOrEqual(side.x + side.width - 1);
  await back.click();
  await expect(page.locator('[data-your-plan]')).toBeVisible();
});
