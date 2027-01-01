// 3.11 (audit batch 9): a key's whole label shows, however long the town. Measured on the venue help row, where
// "Find venues near Santa Fe, New Mexico · Google Maps" ran past both sides of its key.
import { test, expect, settled, goToStage } from './fixtures.mjs';

const SAID = "Jordan's 50th birthday party in Santa Fe, New Mexico on Saturday June 12, 2027 for 60 guests";
const SIZES = [[320, 700, 1], [360, 800, 1], [390, 844, 1], [820, 1180, 1], [1440, 900, 1], [390, 844, 2]];

for (const [w, h, text] of SIZES) {
  test(`the venue keys hold their words at ${w}px${text > 1 ? ' with 200% text' : ''}`, async ({ page }) => {
    test.setTimeout(90000);
    await page.addInitScript(() => { if (!sessionStorage.getItem('fresh')) { try { localStorage.clear(); } catch { /* private */ } sessionStorage.setItem('fresh', '1'); } });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('./?elegant=1');
    await page.getByRole('button', { name: 'Start my event' }).first().click();
    await page.getByPlaceholder(/crab feast/i).first().fill(SAID);
    await page.getByRole('button', { name: /^Put my plan together$/ }).click({ timeout: 20000 });
    await page.getByRole('button', { name: /^Open your plan$/ }).click({ timeout: 30000 });
    await settled(page);
    await page.setViewportSize({ width: w, height: h });
    if (await page.locator('[data-shell-tabs], [data-shell-side], [data-shell-menu]').count()) await goToStage(page, 'Your plan');
    await page.waitForTimeout(500);
    const help = page.locator('[data-venue-help]:visible').first();
    await expect(help).toBeVisible();
    if (text > 1) await page.evaluate((k) => { document.querySelectorAll('[data-venue-help] .mini').forEach((e) => { e.style.fontSize = (parseFloat(getComputedStyle(e).fontSize) * k) + 'px'; }); }, text);
    const bad = await help.evaluate((row) => {
      const R = row.getBoundingClientRect();
      return [...row.querySelectorAll('.mini')].map((el) => { const r = el.getBoundingClientRect(); return { t: el.textContent.trim(), over: el.scrollWidth - el.clientWidth, out: Math.max(R.left - r.left, r.right - R.right, -r.left, r.right - innerWidth) }; })
        .filter((k) => k.over > 1 || k.out > 1);
    });
    if (bad.length) console.log('LONGKEY ' + JSON.stringify(bad) + JSON.stringify(await help.evaluate((row) => [row, ...row.querySelectorAll('.mini')].map((el) => { const c = getComputedStyle(el); return [el.tagName, el.className, c.display, c.flexDirection, c.whiteSpace, c.maxWidth, c.width, c.flexShrink]; }))));
    await help.screenshot({ path: `test-results/longkey-${w}-${text}.png` });
    expect(bad).toEqual([]);
  });
}
