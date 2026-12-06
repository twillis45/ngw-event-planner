// ─── SETTLED SAYS WHY THE APP DID NOT START (12/4/2026) ──────────────────────
//
// Matrix 6 (desktop): fiftyHostsHeroClears host 40 failed once after a reload
// with "page.waitForFunction: Timeout 20000ms exceeded" and nothing else. It
// did not come back in 99 runs and 493 timed boots after a reload (worst
// 4.0s), so the run that failed is the only evidence there will be, and it
// said nothing.
//
// The app has two screens with no `.app` under them: the crash screen
// (ErrorBoundary.jsx, "This screen stopped working.") and the load failure
// (main.jsx, "Couldn’t load — please refresh.", when a code chunk does not
// arrive). On either one `settled()` could only wait out its 20 seconds and
// then report a timeout. Now it stops as soon as one shows and says which,
// with the page errors and failed requests it saw. And a plain timeout says
// what was on screen.
//
// The load failure is driven for real here: the shell's chunk is refused.
import { test, expect, settled } from './fixtures.mjs';

test.beforeEach(async ({}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', '[scope] the fixture reads the page, not the layout; one project carries it');
});

test('(premise) a normal boot settles', async ({ page }) => {
  await page.goto('?elegant=1');
  await settled(page);
  await expect(page.locator('.app')).toBeVisible();
});

test('a shell that never loads fails at once and names the screen and the file', async ({ page }) => {
  await page.route(/\/assets\/HostShellV2-[^/]+\.js$/, (route) => route.abort('failed'));
  await page.goto('?elegant=1');
  const t0 = Date.now();
  const err = await settled(page).then(() => null, (e) => e);
  const took = Date.now() - t0;
  expect(err, 'settled() must not pass on the load-failure screen').not.toBeNull();
  expect(took, 'it stops at the screen instead of waiting out 20s').toBeLessThan(8000);
  expect(err.message).toContain('Couldn’t load — please refresh.');
  expect(err.message).toMatch(/HostShellV2-[^/\s]+\.js/);
});
