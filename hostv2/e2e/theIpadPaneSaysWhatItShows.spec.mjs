// ─── THE IPAD PANE SAYS WHAT IT SHOWS (live check of v2026.12.04.1, 12/4/2026) ──
// Three nits a live check found on the default shell, beside the sidebar:
//  (a) At 1194 on Next step the pane's top bar said "Vendors" (the part the
//      question belongs to) over "Pay your caterer." The bar names the place the
//      pane shows, Next step, as the upright iPad's bar and the sidebar already do.
//  (b) At 1194 a second ☰ sat in the pane's header, beside the sidebar it would
//      open. With the sidebar showing on the iPad (1024-1279) it is not drawn.
//      Upright at 820 there is no sidebar, and the pane's bar keeps its ☰. From
//      1280 the ☰ and its Menu sheet stay (pinned by theShellListsWearTheFrame).
//  (c) In light, "Then, in order" is a card, and under 1280 beside the sidebar
//      its heading sat on the card's top border (0px). Measured, not eyeballed:
//      it sits as far inside its border as the cards on Your plan (16px).
// The built-in sample plan ("Pay your caterer."), no real names.
import { test, expect, settled } from './fixtures.mjs';

const boot = async (page, [w, h], theme = 'dark') => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((th) => {
    localStorage.setItem('ngw-hostv2-last-event', 'ev-x-retirement-party');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-theme', th);
  }, theme);
  await page.goto('?elegant=1');
  await settled(page);
};
const side = (page) => page.locator('[data-shell-side]');

// (a)
for (const vp of [[1194, 834], [1024, 768], [1024, 1366], [1440, 900]]) {
  test(`(a) at ${vp.join('x')} the pane's bar names Next step, not the question's part`, async ({ page }) => {
    await boot(page, vp);
    await expect(side(page)).toBeVisible();
    await expect(page.locator('.hero .ask')).toContainText('Pay your caterer');
    const t = page.locator('[data-shell-panebar="detail"] .shell-pane-t');
    await expect(t).toBeVisible();
    // The place the sidebar has selected is the place the bar names.
    const here = side(page).locator('[data-shell-place][aria-current="page"]');
    await expect(here).toHaveText('Next step');
    await expect(t).toHaveText('Next step');
  });
}
test('(a) upright at 820 the bar already names Next step (control)', async ({ page }) => {
  await boot(page, [820, 1180]);
  await expect(page.locator('[data-shell-panebar="pane"] .shell-pane-t')).toHaveText('Next step');
});

// (b)
// The iPad band, 1024-1279. From 1280 the ☰ stays: the Menu sheet is pinned there
// (theShellListsWearTheFrame "the ☰ menu (?shell=new)" at 1920), and the last test
// here holds that.
for (const vp of [[1194, 834], [1024, 768], [1024, 1366]]) {
  test(`(b) at ${vp.join('x')} with the sidebar showing, the pane draws no ☰ of its own`, async ({ page }) => {
    await boot(page, vp);
    await expect(side(page)).toBeVisible();
    await expect(page.locator('.tt-menu')).toHaveCount(0);
    await expect(page.locator('[aria-label="Menu"]:visible')).toHaveCount(0);
    await expect(page.locator('[data-shell-menu]:visible')).toHaveCount(0);
    // The plan's name still heads the pane, and its date line keeps the ☰'s
    // row height, so it clears the pane's top bar rather than touching it.
    await expect(page.locator('[data-tt-title]')).toBeVisible();
    const r1 = await page.locator('.tt-head > .tt-r1').first().boundingBox();
    const pb = await page.locator('[data-shell-panebar="detail"]').boundingBox();
    expect(Math.round(r1.height)).toBeGreaterThanOrEqual(44);
    expect(r1.y).toBeGreaterThanOrEqual(pb.y + pb.height - 1);
    // Your plan, The Day and After draw none either.
    for (const id of ['plan', 'day', 'after']) {
      await side(page).locator(`[data-shell-place="${id}"]`).click();
      await page.waitForTimeout(300);
      await expect(page.locator('.tt-menu'), id).toHaveCount(0);
    }
  });
}
test('(b) upright at 820, no sidebar: the pane\'s bar keeps its ☰ and it opens the places', async ({ page }) => {
  await boot(page, [820, 1180]);
  const menu = page.locator('[data-shell-panebar="pane"] [data-shell-menu]');
  await expect(menu).toBeVisible();
  await expect(menu).toHaveCount(1);
  await menu.click();
  await expect(side(page).locator('[data-shell-place="next"]')).toBeVisible();
});

// (c)
const headingInsets = (page) => page.evaluate(() => [...document.querySelectorAll('.hero.elegant .then-fold, .hero.elegant .ef-watch')]
  .filter((c) => c.getBoundingClientRect().height && parseFloat(getComputedStyle(c).borderTopWidth) > 0)
  .map((c) => {
    const h = c.querySelector(':scope > .ef-sect');
    if (!h || !h.getBoundingClientRect().height) return null;
    return { card: c.className, inset: Math.round(h.getBoundingClientRect().top - c.getBoundingClientRect().top - parseFloat(getComputedStyle(c).borderTopWidth)) };
  }).filter(Boolean));

for (const vp of [[1194, 834], [1024, 768], [1024, 1366]]) {
  test(`(c) light at ${vp.join('x')}: "Then, in order" sits as far inside its card as the other card headings`, async ({ page }) => {
    await boot(page, vp, 'light');
    await expect(page.locator('.then-fold .ef-sect')).toHaveText('Then, in order');
    const next = await headingInsets(page);
    expect(next.length, 'Next step draws "Then, in order" as a card').toBe(1);
    // The other card headings, on Your plan, at the same size.
    await side(page).locator('[data-shell-place="plan"]').click();
    await expect(page.locator('[data-your-plan]')).toBeVisible();
    await page.waitForTimeout(300);
    const ref = await headingInsets(page);
    expect(ref.length).toBeGreaterThan(0);
    const want = ref[0].inset;
    for (const r of ref) expect(r.inset, r.card).toBe(want);
    expect(want).toBeGreaterThanOrEqual(12);
    expect(next[0].inset, `Next step's "Then, in order" (${JSON.stringify(next)} vs ${JSON.stringify(ref)})`).toBe(want);
  });
}

test('(b) from 1280 the ☰ and its Menu sheet stay beside the sidebar (pinned by theShellListsWearTheFrame)', async ({ page }) => {
  await boot(page, [1440, 900]);
  await expect(side(page)).toBeVisible();
  await expect(page.locator('.tt-menu')).toHaveCount(1);
});
