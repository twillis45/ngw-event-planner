// ─── TURNING AN iPAD BACK LEAVES NO STALE LAYER (dead-ends audit round 2, F9, 12/15/2026) ────────
// At 1180 wide the page "opens its lead item" beside the list on its own (HostShellV2 `auto`). Turn the iPad to portrait and that lead card
// was left open as a layer: the host pressed Escape/Back twice to leave a page they opened once. The lead card closes when the width falls
// below the split, and only then. Check: dialogs open at 820x1180 before the turn equal the dialogs after 820 -> 1180 -> 820.
// iPad, touch; made-up plan; both looks; Your checklist, Calls to make, What could go wrong.
import { test, expect, settled, openSectionByName, turnTo } from './fixtures.mjs';
import { readFileSync } from 'node:fs';

const EV = JSON.parse(readFileSync(new URL('./deadControlsCouples.json', import.meta.url), 'utf8'));
const PORTRAIT = { width: 820, height: 1180 };
const LANDSCAPE = { width: 1180, height: 820 };
const layers = (page) => page.evaluate(() => [...document.querySelectorAll('[role=dialog]')]
  .filter((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed')
  .map((e) => (e.getAttribute('aria-label') || e.className || '').toString().slice(0, 40)));

test.use({ hasTouch: true });
for (const look of ['', '&neu=1']) for (const [name, key] of [['Your checklist', 'tasks'], ['Calls to make', 'decisions'], ['What could go wrong', 'risks']]) {
  test(`${look ? 'depth' : 'default'} look, ${name}: turn to landscape and back leaves the layers as they were`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize(PORTRAIT);
    await page.clock.setFixedTime(new Date('2027-04-20T10:00:00'));
    await page.addInitScript((e) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
      sessionStorage.setItem('ngw-neu-calm-seen', '1');
    }, EV);
    await page.goto('?elegant=1&theme=dark' + look);
    await settled(page);
    // The default look keeps its places behind the menu button at this width.
    const hb = page.getByRole('button', { name: /show places|^menu$/i }).first();
    if (!(await page.locator('[data-shell-tab]:visible, [data-shell-place]:visible').count()) && (await hb.count())) { await hb.click().catch(() => {}); await page.waitForTimeout(500); }
    await page.locator('[data-shell-place="plan"], [data-shell-tab="plan"]').first().click({ timeout: 8000 });
    await page.waitForTimeout(600);
    const more = page.locator('[data-yp-more][aria-expanded="false"]').first();
    if (await more.count()) await more.click().catch(() => {});
    await page.locator(`[data-yp-section="${key}"]:visible`).first().click({ timeout: 8000 });
    await page.waitForTimeout(1200);
    const before = await layers(page);
    await turnTo(page, LANDSCAPE); await page.waitForTimeout(1200);
    await turnTo(page, PORTRAIT); await page.waitForTimeout(1200);
    const after = await layers(page);
    expect(after, `layers after the turn (${after.join(' | ')}) match those before (${before.join(' | ')})`).toEqual(before);
    // One Escape leaves the page, as it did before the turn.
    await page.keyboard.press('Escape'); await page.waitForTimeout(600);
    expect((await layers(page)).length, 'one Escape reaches zero layers').toBe(0);
  });
}
