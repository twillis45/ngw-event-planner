// ─── EVERY EDGE OF A FOCUS RING CLEARS 3:1 AGAINST WHAT IS BESIDE IT (?neu=1; reviewer 12/12/2026, fix 2, defect 4) ─────────────────────
// The Day dial's face drew the dark theme's blue on the pale light surface (2.11 to 2.16:1). In dark, three single edges were marginal:
// the top of "Plan parts" (1.16, against the blue progress segment above it), the bottom of "Plan with $700" (1.79) and the bottom of the
// first After step row (1.98). Each ring is measured on all four sides, light and dark, against the pixel 2px past its outer edge.
// Made-up plans only (@example.com). Shots: review-shots/a11y-fix2/.
import { test, expect, settled, dateIn, goToStage } from './fixtures.mjs';
import { bootDay } from './theDayParityFixture.mjs';
import { boot, ringContrast, SHOTS2 } from './a11yKit.mjs';

const said = (m) => m.name + ' ' + m.kind + ' ' + m.ring + ' min ' + m.min.toFixed(2) + ' (' + m.vals.map((v) => v.k + ' ' + v.c.toFixed(2)).join(', ') + ')';
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const ASK = { id: 'e2e-a11y2-ring', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(4), startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  guests: Array.from({ length: 12 }, (_, i) => g(i, i < 7 ? 'Yes' : 'Pending')), vendors: [], budget: [], timeline: [] };

const bootDesktopNext = async (page, theme) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(([e, th]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-theme', th);
  }, [ASK, theme]);
  await page.goto('?elegant=1&neu=1&theme=' + theme); await settled(page);
  await expect(async () => { if (await page.locator('[data-neu-calm]').count()) await page.locator('[data-neu-calm-go]').click({ timeout: 2000 }); await expect(page.locator('[data-neu-calm]')).toHaveCount(0, { timeout: 2000 }); }).toPass({ timeout: 20_000 });
  await page.waitForTimeout(900);
};

for (const theme of ['light', 'dark']) {
  test('the Day dial’s face and its focused dot wear a ring that clears 3:1, ' + theme, async ({ page }) => {
    await bootDay(page, { width: 390, height: 844 }, { theme });
    const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
    await goToStage(page, 'The Day');
    await expect(page.locator('[data-neu-dial]')).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(600);
    const face = page.locator('.neu-dial-well[role="button"]').first();
    const all = [];
    if (await face.count()) all.push(await ringContrast(page, face, 'dial face'));
    all.push(await ringContrast(page, page.locator('.neu-dial-dot[tabindex="0"]'), 'dial dot'));
    await page.screenshot({ path: SHOTS2 + 'ring-dial-' + theme + '.png' });
    console.log('RING dial ' + theme + ': ' + all.map(said).join(' | '));
    expect(all.length, 'the dial face is a button with a ring to measure').toBeGreaterThan(1);
    expect(all.filter((m) => m.min < 3).map(said), 'rings under 3:1').toEqual([]);
  });

  test('the desktop Next step’s "Plan parts" line and "Plan with" key wear rings that clear 3:1 on every edge, ' + theme, async ({ page }) => {
    await bootDesktopNext(page, theme);
    const all = [];
    all.push(await ringContrast(page, page.locator('[data-dn-prog-line]'), 'Plan parts'));
    await page.screenshot({ path: SHOTS2 + 'ring-planparts-' + theme + '.png' });
    all.push(await ringContrast(page, page.locator('[data-budget-plan]'), 'Plan with'));
    await page.screenshot({ path: SHOTS2 + 'ring-planwith-' + theme + '.png' });
    console.log('RING next ' + theme + ': ' + all.map(said).join(' | '));
    expect(all.filter((m) => m.min < 3).map(said), 'rings under 3:1').toEqual([]);
  });

  for (const vp of [{ width: 1440, height: 900 }, { width: 1180, height: 820 }]) {
    test('every After step row wears a ring that clears 3:1 on every edge, at ' + vp.width + ', ' + theme, async ({ page }) => {
      await boot(page, { vp, theme });
      await expect(page.locator('[data-step-row]').first()).toBeVisible({ timeout: 15_000 });
      await page.waitForTimeout(600);
      const all = [];
      for (const k of ['turnout', 'thanks', 'recap', 'lesson']) all.push(await ringContrast(page, page.locator('[data-step-row="' + k + '"]'), 'After row ' + k));
      await page.screenshot({ path: SHOTS2 + 'ring-afterrow-' + vp.width + '-' + theme + '.png' });
      console.log('RING after ' + vp.width + ' ' + theme + ': ' + all.map(said).join(' | '));
      expect(all.filter((m) => m.min < 3).map(said), 'rings under 3:1').toEqual([]);
    });
  }
}
