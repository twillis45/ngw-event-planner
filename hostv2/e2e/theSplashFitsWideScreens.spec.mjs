// ─── THE SPLASH FITS WIDE SCREENS (owner, 12/15/2026 10:06: "also adjust the splash screen for wide screens and desktops") ──────
// The owner gave no detail, so the defects were measured first (docs/audits/2026-12-15_SPLASH_WIDE.md): from 700 wide the wordmark
// sat 16px from the frame's left edge while the caps line and the tagline were centered, the glow floated in the empty right half, and
// the wordmark stopped growing at 100px while the frame kept growing to 1280. There is no canvas board for the splash or for a desktop
// welcome (only WL1, the phone), so the wide composition is designed from the phone's grammar and the shell's own measures.
// Measured here, at 820x1180, 1180x820, 1440x900, 1920x1080 and 2560x1440, depth dark, depth light and the default look, first run
// (nothing seeded, reduced motion so the settled frame is the frame measured):
//   fit         no scroll; every line inside the frame with a margin; the group is not a phone column in a big canvas
//   measure     the group's width sits in the Content band (at most 1180) and fills at least 45% of the frame
//   center      the group and every line are centered on the frame, sideways and up and down, within a tolerance
//   type        the wordmark, caps and tagline sizes ARE the --t-* tokens (read back through a probe), never a literal
//   hierarchy   one hero: the wordmark is at least 1.6x the next tier
//   no dead end the splash is a named, focusable "Skip intro" control; a key press leads to the welcome, whose primary action is
//               at least 44px tall, above the fold, centered, and has a way on ("Explore a sample first")
// The phone (390x844) is NOT changed: its cells below assert the same left edge the owner ruled on 9/26 and the byte-identical pixels
// are compared in the audit. RED-PROOF: run against the build before the fix, the wide fit/center/type assertions fail.
import { test, expect } from './fixtures.mjs';
import { readFileSync } from 'node:fs';
// brand.js is ES-module syntax in a package with no "type", which Playwright's loader cannot import: read its three fields from the source.
const brandSrc = readFileSync(new URL('../../src/lib/brand.js', import.meta.url), 'utf8');
const field = (re) => { const m = brandSrc.match(re); if (!m) throw new Error('brand.js field not found: ' + re); return m[1]; };
const BRAND = {
  full: field(/^\s*full: '([^']+)'/m),
  caps: field(/^\s*caps: '([^']+)'/m),
  tagline: [...field(/tagline: Object\.freeze\(\[([^\]]+)\]/).matchAll(/'([^']+)'/g)].map((m) => m[1]),
};

const SIZES = [[820, 1180], [1180, 820], [1440, 900], [1920, 1080], [2560, 1440]];
const LOOKS = [['depth dark', '?neu=1&theme=dark'], ['depth light', '?neu=1&theme=light'], ['default look', '?']];
const CONTENT_BAND = 1180;

const measure = (page) => page.evaluate(() => {
  const $ = (s) => document.querySelector(s);
  const box = (b) => ({ x: b.x, y: b.y, w: b.width, h: b.height, r: b.right, b: b.bottom });
  const textBox = (el) => { const r = document.createRange(); r.selectNodeContents(el); return box(r.getBoundingClientRect()); };
  const splash = $('.splash');
  if (!splash) return { splash: false };
  const frame = box(splash.getBoundingClientRect());
  // a probe element takes each token the way a rule would, so "is a token" is read from the browser, not from the CSS text
  const probe = (tok) => { const p = document.createElement('div'); p.style.cssText = 'position:absolute;visibility:hidden;font-size:var(' + tok + ')'; splash.appendChild(p); const v = parseFloat(getComputedStyle(p).fontSize); p.remove(); return v; };
  const fs = (s) => parseFloat(getComputedStyle($(s)).fontSize);
  const l1 = textBox($('.sp-l1')), l2 = box($('.sp-l2row').getBoundingClientRect()), caps = textBox($('.sp-caps'));
  const t1 = textBox($('.sp-line-1')), t2 = textBox($('.sp-line-2'));
  const tag = { x: Math.min(t1.x, t2.x), r: Math.max(t1.r, t2.r), y: t1.y, b: t2.b }; tag.w = tag.r - tag.x; tag.h = tag.b - tag.y;
  const parts = [l1, l2, caps, tag];
  const u = { x: Math.min(...parts.map((p) => p.x)), r: Math.max(...parts.map((p) => p.r)), y: Math.min(...parts.map((p) => p.y)), b: Math.max(...parts.map((p) => p.b)) };
  return {
    splash: true, frame, l1, l2, caps, tag, u,
    role: splash.getAttribute('role'), label: splash.getAttribute('aria-label'), tab: splash.tabIndex,
    sizes: { l1: fs('.sp-l1'), l2: fs('.sp-l2'), caps: fs('.sp-caps'), tag: fs('.sp-line'), tMark: probe('--t-splash-mark'), tMark2: probe('--t-splash-mark-2'), tLabel: probe('--t-label'), tTitle: probe('--t-title') },
    texts: { l1: $('.sp-l1').textContent, l2: $('.sp-l2').textContent, caps: $('.sp-caps').textContent, line1: $('.sp-line-1').textContent, line2: $('.sp-line-2').textContent },
    scroll: [document.documentElement.scrollWidth, document.documentElement.scrollHeight, innerWidth, innerHeight],
  };
});

const boot = async (page, vp, q) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: vp[0], height: vp[1] });
  await page.goto('about:blank');
  await page.goto(q);
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.goto(q + (q.endsWith('?') ? '' : '&') + 'splashhold&splashfull');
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
      const cx = F.x + F.w / 2, cy = F.y + F.h / 2;

      // fit: no scroll, nothing clipped, a margin all round
      expect.soft(m.scroll[0], 'no sideways scroll').toBeLessThanOrEqual(m.scroll[2]);
      expect.soft(m.scroll[1], 'no vertical scroll').toBeLessThanOrEqual(m.scroll[3]);
      for (const [name, b] of [['wordmark', m.l1], ['Events row', m.l2], ['caps', m.caps], ['tagline', m.tag]]) {
        expect.soft(b.x, name + ' inside the frame, left').toBeGreaterThanOrEqual(F.x + 16);
        expect.soft(b.r, name + ' inside the frame, right').toBeLessThanOrEqual(F.r - 16);
        expect.soft(b.y, name + ' inside the frame, top').toBeGreaterThanOrEqual(F.y + 16);
        expect.soft(b.b, name + ' inside the frame, bottom').toBeLessThanOrEqual(F.b - 16);
      }

      // measure: Content band at most, and not a phone column floating in the canvas
      const gw = m.u.r - m.u.x;
      expect.soft(gw, 'the group fits the Content measure').toBeLessThanOrEqual(CONTENT_BAND);
      expect.soft(gw / F.w, 'the group fills the frame, not a phone-width column').toBeGreaterThanOrEqual(0.45);

      // center: the group and each line on the frame's centre
      const tol = F.w * 0.02;
      expect.soft(Math.abs((m.u.x + m.u.r) / 2 - cx), 'the group is centered sideways').toBeLessThanOrEqual(tol);
      for (const [name, b] of [['wordmark', m.l1], ['Events row', m.l2], ['caps', m.caps], ['tagline', m.tag]]) {
        expect.soft(Math.abs(b.x + b.w / 2 - cx), name + ' is centered sideways').toBeLessThanOrEqual(tol);
      }
      expect.soft(Math.abs((m.u.y + m.u.b) / 2 - cy), 'the group is centered up and down').toBeLessThanOrEqual(F.h * 0.06);

      // type: the sizes are the token roles
      expect.soft(m.sizes.l1, 'wordmark line one is --t-splash-mark').toBeCloseTo(m.sizes.tMark, 1);
      expect.soft(m.sizes.l2, 'wordmark line two is --t-splash-mark-2').toBeCloseTo(m.sizes.tMark2, 1);
      expect.soft(m.sizes.caps, 'caps is --t-label').toBeCloseTo(m.sizes.tLabel, 1);
      expect.soft(m.sizes.tag, 'tagline is --t-title').toBeCloseTo(m.sizes.tTitle, 1);

      // hierarchy: one hero
      expect.soft(Math.min(m.sizes.l1, m.sizes.l2) / Math.max(m.sizes.caps, m.sizes.tag), 'the wordmark is at least 1.6x the next tier').toBeGreaterThanOrEqual(1.6);

      // the words come from the brand module, not a second copy
      expect.soft(m.texts.l1 + ' ' + m.texts.l2).toBe(BRAND.full);
      expect.soft(m.texts.caps).toBe(BRAND.caps);
      expect.soft([m.texts.line1, m.texts.line2]).toEqual([...BRAND.tagline]);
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
    // the owner's 9/26 ruling: the wordmark lines share a left edge, 16px in; caps and tagline stay centered
    expect(m.l1.x).toBeCloseTo(16, 0);
    expect(m.l2.x).toBeCloseTo(16, 0);
    expect(Math.abs(m.caps.x + m.caps.w / 2 - 195), 'caps centered (text range includes the trailing letter-space)').toBeLessThanOrEqual(4);
    expect(m.sizes.l1).toBeCloseTo(390 * 0.186, 0);
    expect(m.sizes.caps).toBe(11);
    expect(m.sizes.tag).toBeCloseTo(390 * 0.053, 0);
  });
}
