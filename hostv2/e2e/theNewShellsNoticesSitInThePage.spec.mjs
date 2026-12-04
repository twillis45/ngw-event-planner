// ─── THE NEW SHELL'S NOTICES SIT IN THE PAGE (owner, 11/29/2026) ──────────────
// UX_12, hostv2's shell and home: "Notices (sign-in, privacy, save state) sit in
// the page, never over a control." The approved renders saw the privacy note
// covering the primary button live at 390 and 1194. Under ?shell=new on the
// phone it is a row in the notices' place, with its one action and ✕, and the
// page is never dimmed. Its answer ("Analytics off") is the quiet line above
// the bar, in the page's flow.
//
// Analytics runs only on a real hostname, so the made-up host ngw.test is
// routed to the local preview, as theAnalyticsNoticeStandsOut does. PostHog is
// blocked: nothing leaves the machine. Made-up plan.
import { test, expect, settled, dateIn } from './fixtures.mjs';

const EV = {
  id: 'cust-shell-n', name: 'Thanksgiving at ours', type: 'Thanksgiving', createdAt: '2026-11-20', date: dateIn(18),
  startTime: '15:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 14, guestCountSource: 'host', totalBudget: 900, vendors: [], budget: [], timeline: [], guests: [],
};
const mapHost = (page) => page.route(/^http:\/\/ngw\.test(:\d+)?\//,
  async (r) => r.fulfill({ response: await r.fetch({ url: r.request().url().replace('ngw.test', '127.0.0.1') }) }));

const arrive = async (page, baseURL, q) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route(/posthog\.com/, (r) => r.fulfill({ status: 200, body: '{}' }));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await mapHost(page);
  await page.goto(baseURL.replace('127.0.0.1', 'ngw.test') + q);
  await settled(page);
};
const overlaps = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

test('the privacy note is a row in the page, over no control, and Turn this off works', async ({ page, baseURL }) => {
  await arrive(page, baseURL, '?elegant=1&shell=new');
  const row = page.locator('[data-privacy-row]');
  await expect(row).toBeVisible({ timeout: 8000 });
  await expect(row).toContainText('We count which parts of the app get used');
  await expect(page.locator('[data-toast-dim]')).toHaveCount(0);
  await expect(page.locator('.toast', { hasText: 'We count which parts' })).toHaveCount(0);
  // In the page: inside the scroller, and over no other control.
  expect(await row.evaluate((r) => !!r.closest('.app'))).toBe(true);
  const rb = await row.boundingBox();
  const others = await page.locator('button:visible').evaluateAll((bs, sel) => bs
    .filter((b) => !b.closest(sel))
    .map((b) => { const r = b.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, t: b.textContent.trim() }; })
    .filter((r) => r.width && r.height), '[data-privacy-row]');
  expect(others.filter((o) => overlaps(rb, o)).map((o) => o.t)).toEqual([]);
  await row.getByRole('button', { name: 'Turn this off' }).click();
  await expect(row).toHaveCount(0);
  const line = page.locator('[data-shell-line] .toast', { hasText: 'Analytics off' });
  await expect(line).toBeVisible();
  const lb = await line.boundingBox(); const bar = await page.locator('[data-shell-tabs]').boundingBox();
  expect(lb.y + lb.height).toBeLessThanOrEqual(bar.y);
  const cta = page.locator('[data-shell-cta] button');
  if (await cta.count()) expect(overlaps(lb, await cta.first().boundingBox())).toBe(false);
});

test('✕ puts the privacy note away', async ({ page, baseURL }) => {
  await arrive(page, baseURL, '?elegant=1&shell=new');
  const row = page.locator('[data-privacy-row]');
  await expect(row).toBeVisible({ timeout: 8000 });
  await row.getByRole('button', { name: 'Dismiss' }).click();
  await expect(row).toHaveCount(0);
});

// THE DEFAULT FLIPPED (owner, 12/1/2026): the new shell is the default and the
// old one stays reachable with ?shell=old for one release. The control is now
// two: ?shell=old keeps the titled toast, and no switch at all puts the note in
// the page.
test('NEGATIVE CONTROL: with ?shell=old the note is still the titled toast', async ({ page, baseURL }) => {
  await arrive(page, baseURL, '?elegant=1&shell=old');
  await expect(page.locator('.toast', { hasText: 'We count which parts of the app' })).toBeVisible({ timeout: 8000 });
  await expect(page.locator('[data-privacy-row]')).toHaveCount(0);
});

test('without any switch the note sits in the page, not in a toast', async ({ page, baseURL }) => {
  await arrive(page, baseURL, '?elegant=1');
  await expect(page.locator('[data-privacy-row]')).toBeVisible({ timeout: 8000 });
  await expect(page.locator('.toast', { hasText: 'We count which parts of the app' })).toHaveCount(0);
});
