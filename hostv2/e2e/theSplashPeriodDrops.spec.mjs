// ─── THE SPLASH'S PERIOD STILL DROPS (owner, 12/15/2026 11:59: "period is splash no longer dropping") ──────────────────────────
// The wide-splash change (theSplashFitsWideScreens) must not cost the phone's film its last beat: the bead is held aloft and then
// falls onto the baseline as the period. Sampled in a real browser, motion ON, every animation frame from navigation:
//   start    the bead's top at its first sample is above its rest top by at least the drop distance
//   arrives  it is at rest (within 3px) by the entrance's end (3.7s)
//   falls    from the start of the fall (after the held beat, 2s) to arrival it only moves down (2px tolerance)
//   reduced  with prefers-reduced-motion the bead is at rest at once
// 390x844 and the five wide sizes, depth dark and light, FIRST RUN (nothing seeded, so the full film plays). A returning visitor within
// 21 days gets the 1s quick cut by design (.splash-quick: the bead sits at its seat, no fall); that path is not asserted here.
// 12/15 finding: on current preview the full film's bead falls 244px (390) and 247px (1440) in Chromium and WebKit; see the audit.
import { test, expect } from './fixtures.mjs';

const SIZES = [[390, 844], [820, 1180], [1180, 820], [1440, 900], [1920, 1080], [2560, 1440]];
const LOOKS = [['depth dark', '?neu=1&theme=dark'], ['depth light', '?neu=1&theme=light']];
const DROP = 200;

const sampler = () => {
  window.__beadSamples = [];
  const t0 = performance.now();
  const tick = () => {
    const el = document.querySelector('.sp-dot');
    if (el) { const r = el.getBoundingClientRect(); window.__beadSamples.push([Math.round(performance.now() - t0), r.top, getComputedStyle(el).transform]); }
    if (performance.now() - t0 < 4200) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};

const run = async (page, vp, q, reduced) => {
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
  await page.setViewportSize({ width: vp[0], height: vp[1] });
  await page.goto('about:blank');
  await page.goto(q);
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.addInitScript(sampler);
  await page.goto(q + (q.endsWith('?') ? '' : '&') + 'splashhold&splashfull');
  await page.waitForTimeout(4400);
  return page.evaluate(() => window.__beadSamples);
};

for (const [look, q] of LOOKS) {
  for (const vp of SIZES) {
    test(`the period drops at ${vp[0]}x${vp[1]}, ${look}`, async ({ page }) => {
      const s = await run(page, vp, q, false);
      expect(s.length, 'the bead was sampled').toBeGreaterThan(40);
      const rest = s[s.length - 1][1];
      expect(rest - s[0][1], 'the bead starts above its seat by the drop distance').toBeGreaterThanOrEqual(DROP);
      const arrive = s.find((x) => Math.abs(x[1] - rest) <= 3 && x[0] > 2000);
      expect(arrive, 'the bead reaches its seat').toBeTruthy();
      expect(arrive[0], 'by the end of the entrance').toBeLessThanOrEqual(3800);
      const fall = s.filter((x) => x[0] >= 2000 && x[0] <= arrive[0]);
      for (let i = 1; i < fall.length; i++) expect(fall[i][1] + 2, 'the fall only moves down at ' + fall[i][0] + 'ms').toBeGreaterThanOrEqual(fall[i - 1][1]);
    });

    test(`the period is at rest at once with reduced motion at ${vp[0]}x${vp[1]}, ${look}`, async ({ page }) => {
      const s = await run(page, vp, q, true);
      const rest = s[s.length - 1][1];
      expect(Math.abs(s[0][1] - rest), 'at rest from the first frame').toBeLessThanOrEqual(3);
    });
  }
}
