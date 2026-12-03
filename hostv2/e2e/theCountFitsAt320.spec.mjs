// ─── THE COUNT FITS AT 320 ───────────────────────────────────────────────────
//
// Run 2 (11/6/2026, R2-12): on a 320×640 phone the home progress line truncated
// to "3 of 7 plan par…" (the count itself lost) and the fold handle sat against
// "dated work needs you now". Measured, not looked at.
import { test, expect, withShellOld } from './fixtures.mjs';

const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const seed = async (page) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addInitScript((d) => {
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([{
      id: 'E2E_320', type: 'Game Night', name: 'Game night', date: d, createdAt: new Date().toISOString(),
      guestMode: 'count', guestEstimate: 10, venueAddress: '12 Sample Rd', venueCity: 'Pasadena', venueState: 'MD',
      budget: [], vendors: [], guests: [], timeline: [],
    }]));
    localStorage.setItem('ngw-hostv2-last-event', 'E2E_320');
    localStorage.setItem('ngw-v2-splash-seen', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, day(1));
};

test('at 320×640 the progress labels are whole and the handle keeps a gap', async ({ page }) => {
  await seed(page);
  // PINNED TO ?shell=old (flip triage (a), 12/3/2026): the fold handle
  // (.efold-grab) and the pill ([data-tt-bar]) are the old shell's. In the new
  // shell the handle is display:none in .tt-fold-slot and the four tabs replace
  // the pill: theShellHasFourTabs "the phone bar is four places, and none of
  // them is an action". The progress line's half runs on the new shell below.
  await page.goto(withShellOld('./?elegant=1'));
  // The progress moved on top as one line (owner ruling 3, 11/23/2026); the
  // same two claims, on it: the line is whole, and the handle keeps clear of
  // the text above it. And the pill fits 320 (ruling 4).
  await page.locator('[data-pp-line]').first().waitFor({ state: 'visible', timeout: 20000 });
  // Measure at rest: the hero's entrance moves its text for a moment (under
  // load the first run read a handle 14px "into" text that was still sliding).
  await page.waitForFunction(() => document.getAnimations()
    .filter((a) => { const t = a.effect && a.effect.getTiming(); return t && t.iterations !== Infinity && t.duration !== 'auto'; })
    .every((a) => a.playState !== 'running'));
  // The text above the handle is the text a host can SEE. A closed <details>
  // keeps its body laid out (Chromium hides it with content-visibility, so it
  // still reports a box); counting it read the hidden "Not included: …" line
  // of the budget ask's "How we got these" as text under the handle (−10px,
  // 12/1/2026) while the nearest shown text sat 68px clear. Its summary counts.
  const measure = () => page.evaluate(() => {
    const line = document.querySelector('[data-pp-line]');
    const grab = document.querySelector('.efold-grab');
    const esc = document.querySelector('.escreen.on');
    const shown = (e) => e.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true })
      && !e.closest('details:not([open]) > :not(summary)');
    const above = [...esc.querySelectorAll('*')].filter((e) => e.children.length === 0 && (e.textContent || '').trim() && !e.closest('.efold') && e.getBoundingClientRect().height > 0 && shown(e));
    const lowest = Math.max(...above.map((s) => s.getBoundingClientRect().bottom));
    const lr = line.getBoundingClientRect();
    return {
      clipped: line.scrollWidth > line.clientWidth + 1 || lr.right > innerWidth,
      lines: (() => { const r = document.createRange(); r.selectNodeContents(line); return new Set([...r.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.bottom))).size; })(),
      text: line.innerText,
      gap: grab ? grab.getBoundingClientRect().top - lowest : null,
      pill: [...document.querySelectorAll('[data-tt-bar] button')].map((b) => { const r = b.getBoundingClientRect(); return { w: r.width, h: r.height, right: r.right }; }),
      sw: document.documentElement.scrollWidth, iw: innerWidth,
    };
  });
  const m = await measure();
  expect(m.clipped, `the progress line is whole: "${m.text}"`).toBe(false);
  expect(m.lines, 'one line').toBe(1);
  expect(m.gap, 'the handle sits clear of the text').toBeGreaterThanOrEqual(8);
  expect(m.sw).toBeLessThanOrEqual(m.iw);
  for (const b of m.pill) { expect(b.w).toBeGreaterThanOrEqual(44); expect(b.h).toBeGreaterThanOrEqual(44); expect(b.right).toBeLessThanOrEqual(m.iw); }
  // Opened, the same lines ARE shown, and the handle still keeps its gap.
  const why = page.locator('.escreen.on [data-budget-why]');
  await expect(why).toHaveCount(1);
  await why.locator('summary').click();
  await expect(why).toHaveAttribute('open', '');
  await page.waitForFunction(() => document.getAnimations().filter((a) => { const t = a.effect && a.effect.getTiming(); return t && t.iterations !== Infinity && t.duration !== 'auto'; }).every((a) => a.playState !== 'running'));
  const open = await measure();
  expect(open.gap, 'opened, the handle still sits clear of the text').toBeGreaterThanOrEqual(8);
});

// THE SAME LINE ON THE NEW SHELL (flip triage, 12/3/2026): the progress line
// is on Next step in the default shell too, so its half of R2-12 (whole, one
// line, no sideways scroll at 320) is measured there as well. The handle and
// the pill have no new-shell counterpart; see the pin above.
test('at 320×640 on the new shell the progress line is whole', async ({ page }) => {
  await seed(page);
  await page.goto('./?elegant=1&shell=new');
  await page.locator('[data-pp-line]').first().waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForFunction(() => document.getAnimations()
    .filter((a) => { const t = a.effect && a.effect.getTiming(); return t && t.iterations !== Infinity && t.duration !== 'auto'; })
    .every((a) => a.playState !== 'running'));
  const m = await page.evaluate(() => {
    const line = document.querySelector('[data-pp-line]');
    const lr = line.getBoundingClientRect();
    return {
      clipped: line.scrollWidth > line.clientWidth + 1 || lr.right > innerWidth,
      lines: (() => { const r = document.createRange(); r.selectNodeContents(line); return new Set([...r.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.bottom))).size; })(),
      text: line.innerText, sw: document.documentElement.scrollWidth, iw: innerWidth,
    };
  });
  expect(m.clipped, `the progress line is whole: "${m.text}"`).toBe(false);
  expect(m.lines, 'one line').toBe(1);
  expect(m.sw).toBeLessThanOrEqual(m.iw);
});
