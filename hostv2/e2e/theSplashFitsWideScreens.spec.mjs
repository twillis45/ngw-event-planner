// ─── THE SPLASH FITS WIDE SCREENS (owner, 12/15/2026 10:06; rebuilt for the splash the owner approved 12/26/2026, "Build No shadow") ──
// The 12/15 layout assertions (a centered lockup sized by --t-splash-* tokens, a caps line, a 1180 Content band, 16px phone gutter)
// described the dark splash, which that approval replaced. What stays is measured here at 820x1180, 1180x820, 1440x900, 1920x1080 and
// 2560x1440, depth dark, depth light and the default look, reduced motion so the settled frame is the frame measured:
//   fit         no scroll; every line inside the frame with a margin
//   center      the name and tagline are centered sideways (from 600 wide; the phone is left-set)
//   type        the name's size IS neuTokens splash.name's share of the frame; the name is at least 1.6x the tagline
//   no dead end the splash is a named, focusable "Skip intro" control; a key press leads to the welcome, whose primary action is
//               at least 44px tall, above the fold, centered, and has a way on ("Explore a sample first")
import { test, expect } from './fixtures.mjs';
import { readFileSync } from 'node:fs';
// brand.js is ES-module syntax in a package with no "type", which Playwright's loader cannot import: read its three fields from the source.
const brandSrc = readFileSync(new URL('../../src/lib/brand.js', import.meta.url), 'utf8');
const field = (re) => { const m = brandSrc.match(re); if (!m) throw new Error('brand.js field not found: ' + re); return m[1]; };
const BRAND = {
  full: field(/^\s*full: '([^']+)'/m),
  tagline: [...field(/tagline: Object\.freeze\(\[([^\]]+)\]/).matchAll(/'([^']+)'/g)].map((m) => m[1]),
};
const S = JSON.parse(readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8')).splash;
const nameSize = ([w, h]) => { const [sw, sh] = S.name[w >= S.from.wide ? 'wide' : w >= S.from.mid ? 'mid' : 'phone']; return Math.min((w * sw) / 100, (h * sh) / 100); };

const SIZES = [[820, 1180], [1180, 820], [1440, 900], [1920, 1080], [2560, 1440]];
const LOOKS = [['depth dark', '?neu=1&theme=dark'], ['depth light', '?neu=1&theme=light'], ['default look', '?']];

const measure = (page) => page.evaluate(() => {
  const box = (b) => ({ x: b.x, y: b.y, w: b.width, h: b.height, r: b.right, b: b.bottom });
  const textBox = (el) => { const r = document.createRange(); r.selectNodeContents(el); return box(r.getBoundingClientRect()); };
  const union = (els) => { const bs = els.map(textBox); const x = Math.min(...bs.map((p) => p.x)), r = Math.max(...bs.map((p) => p.r)), y = Math.min(...bs.map((p) => p.y)), b = Math.max(...bs.map((p) => p.b)); return { x, r, y, b, w: r - x, h: b - y }; };
  const splash = document.querySelector('.splash');
  if (!splash) return { splash: false };
  const all = (s) => [...splash.querySelectorAll(s)];
  const fs = (s) => parseFloat(getComputedStyle(splash.querySelector(s)).fontSize);
  return {
    splash: true, frame: box(splash.getBoundingClientRect()), name: union(all('.splash-word')), tag: union(all('.splash-tag > span')),
    role: splash.getAttribute('role'), label: splash.getAttribute('aria-label'), tab: splash.tabIndex,
    sizes: { name: fs('.splash-name'), tag: fs('.splash-tag') },
    texts: { name: all('.splash-word').map((e) => e.textContent).join(' '), tag: all('.splash-tag > span').map((e) => e.textContent) },
    scroll: [document.documentElement.scrollWidth, document.documentElement.scrollHeight, innerWidth, innerHeight],
  };
});

const boot = async (page, vp, q) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: vp[0], height: vp[1] });
  await page.goto('about:blank');
  await page.goto(q);
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.goto(q + (q.endsWith('?') ? '' : '&') + 'splashhold');
  await page.locator('.splash').waitFor();
  await page.waitForTimeout(700);
};

for (const [look, q] of LOOKS) {
  for (const vp of SIZES) {
    test(`the splash fits ${vp[0]}x${vp[1]}, ${look}`, async ({ page }) => {
      await boot(page, vp, q);
      const m = await measure(page);
      expect(m.splash, 'the splash is up on a first run').toBe(true);
      const F = m.frame;
      const cx = F.x + F.w / 2;

      // fit: no scroll, nothing clipped, a margin all round
      expect.soft(m.scroll[0], 'no sideways scroll').toBeLessThanOrEqual(m.scroll[2]);
      expect.soft(m.scroll[1], 'no vertical scroll').toBeLessThanOrEqual(m.scroll[3]);
      for (const [name, b] of [['name', m.name], ['tagline', m.tag]]) {
        expect.soft(b.x, name + ' inside the frame, left').toBeGreaterThanOrEqual(F.x + 16);
        expect.soft(b.r, name + ' inside the frame, right').toBeLessThanOrEqual(F.r - 16);
        expect.soft(b.y, name + ' inside the frame, top').toBeGreaterThanOrEqual(F.y + 16);
        expect.soft(b.b, name + ' inside the frame, bottom').toBeLessThanOrEqual(F.b - 16);
        expect.soft(Math.abs(b.x + b.w / 2 - cx), name + ' is centered sideways').toBeLessThanOrEqual(F.w * 0.02 + (name === 'name' ? m.sizes.name * (S.dot.em + S.dot.gapEm) : 0));
      }
      expect.soft(m.name.b, 'the name sits above the tagline').toBeLessThanOrEqual(m.tag.y);
      expect.soft(m.sizes.name, 'the name is the token share of the frame').toBeCloseTo(nameSize([F.w, F.h]), 0);
      expect.soft(m.sizes.name / m.sizes.tag, 'the name is at least 1.6x the tagline').toBeGreaterThanOrEqual(1.6);

      // the words come from the brand module, not a second copy
      expect.soft(m.texts.name).toBe(BRAND.full);
      expect.soft(m.texts.tag).toEqual(BRAND.tagline.map((t) => t[0].toUpperCase() + t.slice(1)));
    });

    test(`the splash leads on at ${vp[0]}x${vp[1]}, ${look}`, async ({ page }) => {
      await boot(page, vp, q);
      const m = await measure(page);
      expect(m.role).toBe('button');
      expect(m.label).toBe('Skip intro');
      expect(m.tab).toBe(0);
      await page.keyboard.press('a');
      await expect(page.locator('.splash')).toHaveCount(0, { timeout: 5000 });
      const cta = page.getByRole('button', { name: 'Start my event' });
      await expect(cta, 'the welcome has its primary action').toBeVisible();
      await page.waitForTimeout(800);
      const b = await cta.boundingBox();
      const vh = vp[1];
      expect(b.height, 'the primary action is at least 44px tall').toBeGreaterThanOrEqual(44);
      expect(b.y + b.height, 'and above the fold').toBeLessThanOrEqual(vh);
      expect(Math.abs(b.x + b.width / 2 - vp[0] / 2), 'and centered').toBeLessThanOrEqual(vp[0] * 0.02);
      await expect(page.getByText('Explore a sample first'), 'a way on that is not the primary action').toBeVisible();
      const sc = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight, innerWidth, innerHeight]);
      expect(sc[0]).toBeLessThanOrEqual(sc[2]);
      expect(sc[1]).toBeLessThanOrEqual(sc[3]);
    });
  }

  test(`the phone keeps its splash, ${look}`, async ({ page }) => {
    await boot(page, [390, 844], q);
    const m = await measure(page);
    expect(m.splash).toBe(true);
    // left-set, one edge (the 9/26 ruling); the gutter is the approved render's (splash.name.inset)
    expect(m.name.x).toBeCloseTo(S.name.inset, 0);
    expect(m.tag.x).toBeCloseTo(S.name.inset, 0);
    expect(m.sizes.name).toBeCloseTo(nameSize([390, 844]), 0);
    expect(m.sizes.tag).toBe(S.tag.phone);
  });
}
