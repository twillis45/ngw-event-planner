// ─── THE ONE-TIME NOTICE STANDS OUT (owner, 11/16/2026) ──────────────────────
//
// "These toasts need better attention formatting. It blends right in." Owner
// pick: all three treatments where each fits. Every toast wears the lit steel
// edge; a toast given a title shows it as an eyebrow; a one-time notice dimmed
// the page behind it. The analytics notice is the one-time notice.
// THE DIM IS RETIRED (live audit W7, 12/3/2026): the page under it still works,
// and the dim took its text to 2.88-4.24:1 for the notice's 6.5s. The notice
// keeps its title and lit edge; the page is not dimmed (as in the new shell).
// The painted check is theLiveAccessibilityAuditIsClosed (5).
//
// Analytics is off on localhost, which is why this notice was never under test.
// The browser resolves a made-up host to the local preview, so the bundle sees
// a real hostname and the notice runs exactly as it does in production.
// PostHog is blocked: nothing leaves the machine.
import { test, expect, settled } from './fixtures.mjs';

// The made-up host reaches the preview by ROUTING, not a launch flag: the
// first cut used Chromium's --host-resolver-rules, which crashed WebKit at
// launch (WebKit full run, 11/17/2026). The page still sees ngw.test as its
// hostname, which is all the bundle's analytics check reads.
// (Fetched from Node and fulfilled: WebKit does not honor a host change in
// route.continue, so the page never loaded there.)
const mapHost = (page) => page.route(/^http:\/\/ngw\.test(:\d+)?\//,
  async (r) => r.fulfill({ response: await r.fetch({ url: r.request().url().replace('ngw.test', '127.0.0.1') }) }));

const arrive = async (page, baseURL, w, h) => {
  await page.setViewportSize({ width: w, height: h });
  await page.route(/posthog\.com/, (r) => r.fulfill({ status: 200, body: '{}' }));
  await page.addInitScript(() => {
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  });
  await mapHost(page);
  await page.goto(baseURL.replace('127.0.0.1', 'ngw.test') + '?elegant=1');
  await settled(page);
};

for (const [w, h] of [[390, 844], [1440, 900]]) {
  test(`at ${w}px the privacy notice is titled and lit, and the page behind it is not dimmed`, async ({ page, baseURL, isMobile }) => {
    test.skip(isMobile && w > 500, 'desktop width on a desktop project only');
    await arrive(page, baseURL, w, h);
    const toast = page.locator('.toast', { hasText: 'We count which parts of the app' });
    await expect(toast).toBeVisible({ timeout: 8000 });
    await expect(toast.locator('[data-toast-title]')).toHaveText('A note about privacy');
    // Not dimmed: nothing is laid over the page while the notice is up.
    await expect(page.locator('[data-toast-dim]')).toHaveCount(0);
    // Lit: a steel glow, not a flat card.
    expect(await toast.evaluate((t) => getComputedStyle(t).boxShadow)).toMatch(/28px/);
    // ...and it sits above the rail, so the rail never covers it.
    const aboveRail = await page.evaluate(() => {
      const rail = document.querySelector('.srail'); if (!rail || !rail.offsetParent) return true;
      const z = (e) => Number(getComputedStyle(e).zIndex) || 0;
      return z(document.querySelector('.toast')) > z(rail);
    });
    expect(aboveRail, 'the rail sat above the notice').toBe(true);
    await page.screenshot({ path: test.info().outputPath(`notice-${w}.png`) });
    // Turning it off answers with a plain toast: no title, no dim.
    await toast.getByRole('button', { name: 'Turn this off' }).click();
    const after = page.locator('.toast', { hasText: 'Analytics off' });
    await expect(after).toBeVisible();
    await page.waitForTimeout(500);
    await page.screenshot({ path: test.info().outputPath(`plain-${w}.png`) });
    await expect(after.locator('[data-toast-title]')).toHaveCount(0);
    await expect(page.locator('[data-toast-dim]')).toHaveCount(0);
  });
}
