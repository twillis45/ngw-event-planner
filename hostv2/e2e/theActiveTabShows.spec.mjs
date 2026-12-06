// ─── THE ACTIVE TAB SHOWS (owner, 12/6/2026) ─────────────────────────────────
// "Nav active cannot be seen. Looks same or similar to the others" (phone,
// dark). The selected tab's label was --steel-soft next to --muted labels: two
// light grays of near-equal lightness (1.00:1 apart in dark, 1.12:1 in light), so which of Next
// step / Your plan / The Day / After was open could not be told at a glance.
//
// Measured, not judged, at 390x844 in dark and light:
//   (1) the active label's color and an inactive label's color are at least
//       3:1 apart (WCAG luminance ratio between the two colors);
//   (2) a cue that is not hue alone: the active tab is drawn on a filled
//       shape with a real size, and no inactive tab has one;
//   (3) the active label reads at 4.5:1 on that fill, and every inactive label
//       still reads at 4.5:1 on the bar.
import { test, expect, settled } from './fixtures.mjs';

const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const parse = (s) => {
  const m = s.match(/rgba?\(([^)]+)\)/);
  if (!m) throw new Error(`unparsed color ${s}`);
  const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
  return { r, g, b, a };
};
const over = (top, under) => ({
  r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1,
});
const lum = ({ r, g, b }) => {
  const f = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const ratio = (x, y) => { const [a, b] = [lum(x), lum(y)].sort((p, q) => q - p); return (a + 0.05) / (b + 0.05); };

for (const theme of ['dark', 'light']) {
  test(`${theme} at 390x844: the open tab is 3:1 from the others and sits on a filled shape they lack`, async ({ page }) => {
    await page.route('**/*', (route) => (route.request().method() === 'GET' ? route.fallback() : route.abort()));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(([d, th]) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([{
        id: 'E2E_ACTIVE_TAB', type: 'Game Night', name: 'Game night', date: d, createdAt: '2026-11-20',
        guestMode: 'count', guestEstimate: 10, venueAddress: '12 Sample Rd', venueCity: 'Pasadena', venueState: 'MD',
        budget: [], vendors: [], guests: [], timeline: [],
      }]));
      localStorage.setItem('ngw-hostv2-last-event', 'E2E_ACTIVE_TAB');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
      localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
      localStorage.setItem('ngw-theme', th);
    }, [day(10), theme]);
    await page.goto('./?elegant=1&shell=new');
    await settled(page);
    await expect(page.locator('[data-shell-tabs] .shell-tab.on')).toBeVisible({ timeout: 20_000 });
    // Each tab in turn is the open one: the cue holds for all four, not just the first.
    for (const id of ['next', 'plan', 'day', 'after']) {
      await page.locator(`[data-shell-tab="${id}"]`).click();
      await expect(page.locator(`[data-shell-tab="${id}"]`)).toHaveClass(/\bon\b/);
      await page.waitForFunction(() => document.getAnimations()
        .filter((a) => { const t = a.effect && a.effect.getTiming(); return t && t.iterations !== Infinity && t.duration !== 'auto'; })
        .every((a) => a.playState !== 'running'));
      const m = await page.evaluate(() => {
        const bar = document.querySelector('[data-shell-tabs]');
        return {
          bar: getComputedStyle(bar).backgroundColor,
          tabs: [...bar.querySelectorAll('.shell-tab')].map((t) => {
            const cs = getComputedStyle(t); const r = t.getBoundingClientRect();
            const pseudo = ['::before', '::after'].map((p) => getComputedStyle(t, p))
              .filter((p) => p.content !== 'none' && p.content !== 'normal');
            return {
              id: t.dataset.shellTab, on: t.classList.contains('on'),
              label: getComputedStyle(t.querySelector('span')).color,
              fill: cs.backgroundColor, w: r.width, h: r.height, pseudo: pseudo.length,
            };
          }),
        };
      });
      const bar = parse(m.bar);
      const on = m.tabs.filter((t) => t.on);
      const off = m.tabs.filter((t) => !t.on);
      expect(on.map((t) => t.id), 'exactly one tab is open').toEqual([id]);
      expect(off.length).toBe(3);
      const active = on[0];
      const fill = parse(active.fill);
      // (2) the filled shape: opaque enough to see, and a real size.
      expect(fill.a, `${theme}: the open tab "${id}" sits on a fill`).toBeGreaterThan(0.5);
      expect(active.w * active.h, 'the fill has a size').toBeGreaterThan(44 * 44);
      const ground = over(fill, bar);
      expect(ratio(ground, bar), `${theme}: the fill stands off the bar`).toBeGreaterThanOrEqual(3);
      for (const t of off) {
        expect(parse(t.fill).a, `${theme}: "${t.id}" (not open) has no fill`).toBe(0);
        expect(t.pseudo, `${theme}: "${t.id}" (not open) draws no indicator`).toBe(0);
        // (1) label vs label.
        const lr = ratio(over(parse(active.label), ground), over(parse(t.label), bar));
        expect(lr, `${theme}: open "${id}" label vs "${t.id}" label (${lr.toFixed(2)}:1)`).toBeGreaterThanOrEqual(3);
        // (3) the inactive label still reads on the bar.
        const ir = ratio(over(parse(t.label), bar), bar);
        expect(ir, `${theme}: "${t.id}" label on the bar (${ir.toFixed(2)}:1)`).toBeGreaterThanOrEqual(4.5);
      }
      const ar = ratio(over(parse(active.label), ground), ground);
      expect(ar, `${theme}: open "${id}" label on its fill (${ar.toFixed(2)}:1)`).toBeGreaterThanOrEqual(4.5);
    }
    await page.locator('[data-shell-tab="next"]').click();
    await page.screenshot({ path: test.info().outputPath(`active-tab-${theme}-390.png`) });
  });
}
