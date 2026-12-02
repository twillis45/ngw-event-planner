// ─── THE ONE-TIME NOTICE STANDS OUT (owner, 11/16/2026) ──────────────────────
//
// "These toasts need better attention formatting. It blends right in." Owner
// pick: all three treatments where each fits. Every toast wears the lit steel
// edge; a toast given a title shows it as an eyebrow; a one-time notice dims
// the page behind it. The analytics notice is the one-time notice.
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

const arrive = async (page, baseURL, w, h, q = '?elegant=1&shell=old') => {
  await page.setViewportSize({ width: w, height: h });
  await page.route(/posthog\.com/, (r) => r.fulfill({ status: 200, body: '{}' }));
  await page.addInitScript(() => {
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  });
  await mapHost(page);
  await page.goto(baseURL.replace('127.0.0.1', 'ngw.test') + q);
  await settled(page);
};

// ?shell=old (flip triage, 12/2/2026): the titled, lit toast over a dimmed page
// is the old shell's notice. The new shell puts the note in the page and never
// dims it (owner 11/29/2026; theNewShellsNoticesSitInThePage), and a consent
// note still has to be seen: the "new shell" rows below hold that at 390, 1194
// and 1440.
for (const [w, h] of [[390, 844], [1440, 900]]) {
  test(`?shell=old: at ${w}px the privacy notice is titled, lit, and the page dims behind it`, async ({ page, baseURL, isMobile }) => {
    test.skip(isMobile && w > 500, 'desktop width on a desktop project only');
    await arrive(page, baseURL, w, h);
    const toast = page.locator('.toast', { hasText: 'We count which parts of the app' });
    await expect(toast).toBeVisible({ timeout: 8000 });
    await expect(toast.locator('[data-toast-title]')).toHaveText('A note about privacy');
    await expect(page.locator('[data-toast-dim]')).toHaveCount(1);
    // Lit: a steel glow, not a flat card.
    expect(await toast.evaluate((t) => getComputedStyle(t).boxShadow)).toMatch(/28px/);
    // The dim never takes a tap: the plan stays usable while the note is up.
    expect(await page.locator('[data-toast-dim]').evaluate((d) => getComputedStyle(d).pointerEvents)).toBe('none');
    // The dim covers the whole frame inside its border (the rail too, on desktop).
    const inner = await page.locator('.stagewrap').evaluate((f) => f.clientWidth);
    const dim = await page.locator('[data-toast-dim]').boundingBox();
    expect(Math.round(dim.width)).toBe(inner);
    // ...and sits over the rail, not under it (the rail keeps z-index 60).
    // (elementsFromPoint skips a pointer-events:none layer, so compare stacking.)
    const railDimmed = await page.evaluate(() => {
      const rail = document.querySelector('.srail'); if (!rail || !rail.offsetParent) return true;
      const z = (e) => Number(getComputedStyle(e).zIndex) || 0;
      return z(document.querySelector('[data-toast-dim]')) > z(rail);
    });
    expect(railDimmed, 'the rail stayed bright above the dim').toBe(true);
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

// A CONSENT NOTE HAS TO BE SEEN (flip triage, 12/2/2026). On the new shell the
// privacy note is a row in the page: on the first screen, its own words, and
// its Turn this off takes the tap and turns analytics off.
for (const [w, h] of [[390, 844], [1194, 834], [1440, 900]]) {
  test(`new shell, ${w}x${h}: the privacy note is on the first screen, reachable, and Turn this off works`, async ({ page, baseURL, isMobile }) => {
    test.skip(isMobile && w > 500, 'desktop widths on a desktop project only');
    await arrive(page, baseURL, w, h, '?elegant=1');
    const row = page.locator('[data-privacy-row]');
    await expect(row).toBeVisible({ timeout: 8000 });
    await expect(row).toContainText('We count which parts of the app get used');
    const r = await row.boundingBox();
    const vh = await page.evaluate(() => window.innerHeight);
    expect(r.y, 'the note starts on the first screen').toBeGreaterThanOrEqual(0);
    expect(r.y + r.height, 'and ends on it').toBeLessThanOrEqual(vh);
    const off = row.getByRole('button', { name: 'Turn this off' });
    const hit = await off.evaluate((b) => { const q = b.getBoundingClientRect(); return document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2) === b; });
    expect(hit, 'a tap on Turn this off reaches it').toBe(true);
    await off.click();
    await expect(row).toHaveCount(0);
    await expect(page.locator('.toast', { hasText: 'Analytics off' })).toBeVisible();
  });
}
