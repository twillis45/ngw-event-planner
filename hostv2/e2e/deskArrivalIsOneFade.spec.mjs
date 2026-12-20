// ─── THE DESKTOP ARRIVAL AND EXIT ARE ONE FADE (owner 12/17/2026: "screen transition on desktop a little jarring ... any click of tiles") ──────────
// MEASURED in a real browser (arrivalHarness.mjs reads the arriving panel every frame from the press). Before: opening a sidebar tile hard-cut the
// old page and a full-window panel rose 320 px at 40% opacity in 260 ms (the Next step page ghosting through it, ~6,000 px/s), Guests slid 264 px
// sideways, and closing any page was a one-frame cut. After: with the rail up, a page that arrives FADES IN on the tokens (no translate, an opaque
// ground so the page under it never shows through), and a page that leaves FADES OUT.
//   1. EVERY sidebar tile: no translate on the panel or its page; no frame where the old page shows through the panel; the content fades (it is
//      not a cut); every animation in the arrival is in the token range, 150 to 260 ms (--ms-base to --ms-enter).
//   2. back (the page's Back, and Escape): the leaving panel runs a fade-out, opacity only, 100 to 200 ms (--ms-fast), shorter than the arrival.
//   3. reduced motion: no animation at all, in or out, and the page is whole in its first frame.
// Red on the build before the change (the rise, the push, the cut), green after.
import { test, expect } from './fixtures.mjs';
import { boot, installRecorder, record } from './motionHarness.mjs';
import { installArrivalSampler, sampleWindow, summarize } from './arrivalHarness.mjs';

const VPS = [['d1440', { width: 1440, height: 900 }, 'light'], ['d1194', { width: 1194, height: 834 }, 'dark']];
// The tile that leaves the shell for its own page is not an arrival in this layout.
const LEAVES = new Set(['lodging']);
const vt = (r) => r.animations.filter((a) => /view-transition/.test(a.target) && !/anim-root/.test(a.kind) && !/group\(root\)|\(root\)/.test(a.target));
const tile = (page, k) => page.locator(`[data-shell-side] .srail-row[data-side-section="${k}"]`).first();
const back = async (page) => {
  const b = page.locator('[data-part-back]').first();
  if (await b.isVisible().catch(() => false)) await b.click(); else await page.keyboard.press('Escape');
};
const settleClosed = async (page) => {
  for (let i = 0; i < 3 && await page.locator('[data-guests-kit], [data-parts-kit], .sheet[role="dialog"]').count(); i++) {
    await page.evaluate(() => { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); });
    await page.keyboard.press('Escape'); await page.waitForTimeout(350);
  }
};
const TOKENS = (page) => page.evaluate(() => { const c = getComputedStyle(document.documentElement); const n = (v) => parseFloat(c.getPropertyValue(v)); return { base: n('--ms-base'), enter: n('--ms-enter'), fast: n('--ms-fast') }; });

for (const [vpName, vp, theme] of VPS) {
  test(`${vpName} ${theme}: every sidebar tile arrives as a fade: no translate, no show-through, on the tokens`, async ({ page }) => {
    test.setTimeout(180_000);
    await boot(page, vp, { event: 'brunch', theme });
    expect(await page.locator('.stagewrap').getAttribute('data-rail'), 'premise: the rail is up').toBe('1');
    await installArrivalSampler(page);
    const tok = await TOKENS(page);
    expect([tok.base, tok.enter, tok.fast], 'the motion tokens are on the page').toEqual([200, 240, 140]);
    const keys = await page.evaluate(() => [...new Set([...document.querySelectorAll('[data-shell-side] [data-side-section]')].map((e) => e.dataset.sideSection))]);
    expect(keys.length, 'premise: the sidebar has its tiles').toBeGreaterThan(10);
    const opened = []; const bad = [];
    for (const k of keys.filter((x) => !LEAVES.has(x))) {
      const t = tile(page, k);
      if (!(await t.isVisible().catch(() => false))) continue;
      const r = await sampleWindow(page, k, () => t.click(), 700);
      const s = summarize(r);
      if (s.frames < 3) { await settleClosed(page); continue; }   // a tile that opens no panel in this layout (a place, a link) is not an arrival
      opened.push(k);
      const why = [];
      if (s.translatePx > 1) why.push(`moved ${s.translatePx}px`);
      if (s.ghostMs > 0) why.push(`the old page showed through for ${s.ghostMs}ms (panel opacity ${s.minOp}, ground alpha ${s.minBgA})`);
      if (!(s.minInner < 0.95)) why.push('no fade: the content was whole in its first frame');
      const fades = s.anims.filter((a) => a.props.includes('opacity'));
      if (!fades.length) why.push('no opacity animation');
      // a breathing light (infinite) is not an arrival
      for (const a of s.anims.filter((x) => x.duration && x.duration !== 'auto' && !x.infinite)) if (a.duration < tok.base - 1 || a.duration > tok.enter + 20) why.push(`${a.name} runs ${a.duration}ms, outside ${tok.base}..${tok.enter + 20}`);
      if (s.anims.some((a) => /sheetrise|gk-push/.test(a.name) && a.duration > tok.enter + 20)) why.push('the phone rise or push at its own length');
      if (why.length) bad.push(`${k}: ${why.join('; ')}`);
      await settleClosed(page);
    }
    expect(opened.length, `tiles that opened a panel: ${opened.join(', ')}`).toBeGreaterThanOrEqual(10);
    expect(bad, 'tiles that did not arrive as one fade').toEqual([]);
  });

  test(`${vpName} ${theme}: Food, Guests and Money leave as a fade: opacity only, shorter than the arrival`, async ({ page }) => {
    test.setTimeout(120_000);
    await boot(page, vp, { event: 'brunch', theme });
    await installRecorder(page); await installArrivalSampler(page);
    const tok = await TOKENS(page);
    for (const k of ['food', 'guests', 'budget']) {
      await tile(page, k).click(); await page.waitForTimeout(700);
      expect(await page.locator('[data-guests-kit], [data-parts-kit], .sheet[role="dialog"]').count(), `${k} opened a panel`).toBeGreaterThan(0);
      const out = await record(page, 'back ' + k, () => back(page));
      const leaving = vt(out);
      expect(leaving.length, `${k}: closing is a hard cut (no view-transition animation)`).toBeGreaterThan(0);
      for (const a of leaving) {
        expect(a.props.filter((p) => /transform|translate|scale|width|height|top|left|margin|padding/.test(p)), `${k}: the exit moves`).toEqual([]);
        expect(a.props, `${k}: the exit is a fade`).toContain('opacity');
        expect(a.duration, `${k}: exit length`).toBeGreaterThanOrEqual(tok.fast - 40);
        expect(a.duration, `${k}: exit is shorter than the arrival`).toBeLessThan(tok.base);
      }
      await settleClosed(page);
    }
  });

  test(`${vpName} ${theme}, reduced motion: a tile opens and a page closes with no animation at all`, async ({ page }) => {
    test.setTimeout(120_000);
    await boot(page, vp, { event: 'brunch', theme, reduce: true });
    await installRecorder(page); await installArrivalSampler(page);
    for (const k of ['food', 'guests']) {
      const r = await sampleWindow(page, k, () => tile(page, k).click(), 600);
      const s = summarize(r);
      expect(s.frames, `${k}: opened`).toBeGreaterThan(2);
      expect(s.anims, `${k}: an animation ran under reduced motion`).toEqual([]);
      expect(s.translatePx, `${k}: moved`).toBe(0);
      expect(s.firstFrameInner, `${k}: the page was not whole in its first frame`).toBe(1);
      const out = await record(page, 'back ' + k, () => back(page));
      expect(vt(out), `${k}: a view transition ran under reduced motion`).toEqual([]);
      await settleClosed(page);
    }
  });
}
