// A ticked shopping row wears its round dot and nothing else: the chosen-control recipe drew a square blue box round it (owner 12/29/2026).
import { test, expect, settled, quietDateIn, openSectionByName, toFoodSheet } from './fixtures.mjs';

const PLAN = { id: 'tick', name: 'Sunday brunch', type: 'Brunch', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCount: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 600 };

for (const vp of [[390, 844], [1194, 834]]) {
  test(`${vp[0]} · a ticked row draws no box round its dot`, async ({ page }) => {
    await page.setViewportSize({ width: vp[0], height: vp[1] });
    await page.addInitScript((e) => {
      sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, PLAN);
    await page.goto('?elegant=1&parts=new&shell=new&neu=1');
    await settled(page);
    await openSectionByName(page, /The spread|Food/, { settle: 700 });
    await toFoodSheet(page);
    const row = page.locator('.sheet[role="dialog"]').last().locator('.frow.food-row').first();
    const tick = row.locator('.fcheck-hit');
    await tick.click();
    await expect(tick).toHaveAttribute('aria-pressed', 'true');
    await expect(tick).toHaveCSS('box-shadow', 'none');
    await expect(row.locator('.fcheck')).toHaveCSS('border-radius', '50%');
    // done is told by shape, not by color alone: the ticked mark carries the family's check, an unticked one none (owner 12/29/2026)
    const check = (el) => el.evaluate((n) => { const a = getComputedStyle(n, '::after'); return a.display !== 'none' && a.content !== 'none' && (a.maskImage || a.webkitMaskImage).startsWith('url('); });
    expect(await check(row.locator('.fcheck')), 'the ticked row shows the check').toBe(true);
    // one mark for The Day and the list: the dome is the done check's size (neuTokens.dot.check) and the check fills it
    const size = await row.locator('.fcheck').evaluate((n) => ({ dome: getComputedStyle(n, '::before').width, check: getComputedStyle(n, '::after').width, token: getComputedStyle(n).getPropertyValue('--neu-dot-check-size').trim() }));
    expect([size.dome, size.check]).toEqual([size.token, size.token]);
    expect(await check(page.locator('.sheet[role="dialog"]').last().locator('.frow.food-row').nth(1).locator('.fcheck')), 'an open row shows none').toBe(false);
  });
}
