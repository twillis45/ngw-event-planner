// ─── THE VENDOR SHEET READS IN SENTENCE CASE, AND ITS ROWS LINE UP (owner,
// 11/29/2026, live 916415ce) ─────────────────────────────────────────────────
// The owner saw eyebrows #369's walk never seeded: "VENUE · FOOD ·
// ENTERTAINMENT" on the vendor tiles and "A NOTE ABOUT PRIVACY", and circled the
// "which one needs you most" row: a boxed card with a side stripe, its name
// flush against the stripe, out of line with the rows around it. Read on the
// sample plan the owner was looking at, at 390 and 1194.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

const boot = async (page, w, h) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript(() => {
    localStorage.setItem('ngw-hostv2-last-event', 'test-day-before-vendors');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  });
  await page.goto('?elegant=1&demo=1');
  await settled(page);
  await openSectionByName(page, 'People you’re hiring', { settle: 700 });
};
// Every visible line of words in the open sheet: no capitals transform, no
// small caps, no eyebrow tracking.
const eyebrows = (page) => page.evaluate(() => {
  const root = document.querySelector('.sheet, [role=dialog]') || document.body;
  const out = [];
  for (const el of root.querySelectorAll('*')) {
    if (!el.offsetParent) continue;
    const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ').trim();
    if (own.length < 2) continue;
    const cs = getComputedStyle(el);
    const ls = (parseFloat(cs.letterSpacing) || 0) / parseFloat(cs.fontSize);
    if (cs.textTransform === 'uppercase' || cs.fontVariantCaps !== 'normal' || ls >= 0.05) out.push(own.slice(0, 30));
  }
  return out;
});

for (const [w, h] of [[390, 844], [1194, 834]]) {
  test(`no eyebrows in the vendor sheet, and its rows line up — ${w}`, async ({ page }) => {
    await boot(page, w, h);
    await expect(page.locator('.wchip .wl').first()).toBeVisible();
    expect(await eyebrows(page)).toEqual([]);
    // The "which one needs you most" row starts where the market row starts,
    // with no side stripe.
    const top = page.locator('[data-vtop]').first();
    await expect(top).toBeVisible();
    const m = await page.evaluate(() => {
      const t = document.querySelector('[data-vtop]');
      const tl = t.querySelector('.fstat-l').getBoundingClientRect().left;
      const mk = [...document.querySelectorAll('.fstat')].find((x) => /Which market/.test(x.innerText));
      const ml = mk.querySelector('.fstat-l, span').getBoundingClientRect().left;
      return { tl, ml, stripe: parseFloat(getComputedStyle(t).borderLeftWidth) };
    });
    expect(Math.abs(m.tl - m.ml), 'the name lines up with the rows around it').toBeLessThanOrEqual(1);
    expect(m.stripe, 'no side stripe').toBeLessThanOrEqual(1);
  });
}
