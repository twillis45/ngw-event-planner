// ─── THE TAB LABELS KEEP CLEAR AT 320 (12/1/2026) ────────────────────────────
// Seen in the 320×640 screenshot behind theCountFitsAt320: the phone's tab
// labels crowded each other ("The Day" ran into "After", "Create" touched
// "Plan"). Each shell's bar is measured by its labels' TEXT boxes (a Range
// over each label's words), never the buttons: a button can be wide enough
// while its words spill past it. Every name stays whole: nothing clipped, no
// ellipsis, inside the screen.
//   ?shell=new  the four tabs (Next step, Your plan, The Day, After): the
//               default from #417.
//   ?shell=old  the pill (Create, Plan, The Day, After): kept one release.
import { test, expect, settled } from './fixtures.mjs';

const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const SHELLS = [
  { shell: 'new', labels: '[data-shell-tabs] .shell-tab > span' },
  { shell: 'old', labels: '[data-tt-bar] .tt-seg-b .nav-l' },
];
const CLEAR = 4;

for (const { shell, labels } of SHELLS) {
  test(`?shell=${shell} at 320×640: no two tab labels touch, each keeps ${CLEAR}px clear, every name whole`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.addInitScript((d) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([{
        id: 'E2E_TABS', type: 'Game Night', name: 'Game night', date: d, createdAt: '2026-11-20',
        guestMode: 'count', guestEstimate: 10, venueAddress: '12 Sample Rd', venueCity: 'Pasadena', venueState: 'MD',
        budget: [], vendors: [], guests: [], timeline: [],
      }]));
      localStorage.setItem('ngw-hostv2-last-event', 'E2E_TABS');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
      localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, day(10));
    await page.goto(`./?elegant=1&shell=${shell}`);
    await settled(page);
    const first = page.locator(labels).first();
    await expect(first).toBeVisible({ timeout: 20_000 });
    await page.waitForFunction(() => document.getAnimations()
      .filter((a) => { const t = a.effect && a.effect.getTiming(); return t && t.iterations !== Infinity && t.duration !== 'auto'; })
      .every((a) => a.playState !== 'running'));
    const m = await page.evaluate((sel) => [...document.querySelectorAll(sel)].map((el) => {
      const r = document.createRange(); r.selectNodeContents(el);
      const boxes = [...r.getClientRects()].filter((b) => b.width > 0);
      const btn = el.closest('button');
      const cs = getComputedStyle(el);
      return {
        text: el.textContent.trim(),
        boxes: boxes.map((b) => ({ l: b.left, r: b.right, t: b.top, b: b.bottom })),
        clipped: el.scrollWidth > el.clientWidth + 1 || btn.scrollWidth > btn.clientWidth + 1,
        ellipsis: cs.textOverflow === 'ellipsis' || getComputedStyle(btn).textOverflow === 'ellipsis',
      };
    }), labels);
    const iw = 320;
    expect(m.length, 'four tabs').toBe(4);
    for (const l of m) {
      expect(l.boxes.length, `"${l.text}" has text on screen`).toBeGreaterThan(0);
      expect(l.clipped, `"${l.text}" is whole`).toBe(false);
      expect(l.ellipsis, `"${l.text}" is never cut with an ellipsis`).toBe(false);
      for (const b of l.boxes) { expect(b.l, `"${l.text}" inside the screen`).toBeGreaterThanOrEqual(0); expect(b.r).toBeLessThanOrEqual(iw); }
    }
    // Every pair of labels: their text boxes neither touch nor come within CLEAR.
    for (let i = 0; i < m.length; i++) for (let j = i + 1; j < m.length; j++) {
      for (const a of m[i].boxes) for (const b of m[j].boxes) {
        const dx = Math.max(b.l - a.r, a.l - b.r);
        const dy = Math.max(b.t - a.b, a.t - b.b);
        const clear = Math.max(dx, dy);
        expect(clear, `"${m[i].text}" and "${m[j].text}" keep ${CLEAR}px clear`).toBeGreaterThanOrEqual(CLEAR);
      }
    }
    await page.screenshot({ path: test.info().outputPath(`tabs-${shell}-320.png`) });
  });
}
