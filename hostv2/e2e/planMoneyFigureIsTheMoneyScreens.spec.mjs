// ─── THE MONEY FIGURE ON YOUR PLAN IS THE MONEY SCREEN'S FIGURE (?neu=1; canvas YP1-D, YP1-IP "Money open"; re-score 12/15/2026, M3) ───
// The boards draw Money's figure ("Your money · left $73") on the detail plate of Your plan when Money is the open section, and nothing on the
// Money key itself or on Next step. This reads the plate's figure and the Money page's own headline figure and asserts they are one number, at
// 1440, 1180 and 820, both themes, a Brunch and a Wedding. Made-up plans only.
import { test, expect, settled, dateIn } from './fixtures.mjs';

const mk = (id, type, name, budget, vendors) => ({ id, name, type, createdAt: '2026-10-01', date: dateIn(40), startTime: '15:00', startTimeSource: 'host', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'count', guestEstimate: 40, guestCountSource: 'host', guests: [], timeline: [], budget: [], totalBudget: budget, vendors });
const V = [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 250, depositPaid: true, depositAmt: 100 }, { id: 'v2', name: 'DJ Example', category: 'DJ', status: 'Booked', cost: 400, depositPaid: true, depositAmt: 200 }];
const PLANS = { Brunch: mk('e2e-mf-brunch', 'Brunch', 'Test Brunch', 900, V.slice(0, 1)), Wedding: mk('e2e-mf-wed', 'Wedding', 'Test Wedding', 12000, V) };
const SIZES = [[1440, 900], [1180, 820], [820, 1180]];
// A wedding with bookings out has no "left" to print (owner 12/29/2026): both screens show the count instead, and it is still one figure.
const FIG = { Brunch: /^-?\$[\d,]+(\.\d\d)?$/, Wedding: /^\d+ bookings$/ };

for (const [w, h] of SIZES) for (const theme of ['dark', 'light']) for (const [kind, plan] of Object.entries(PLANS)) {
  // 820x1180: a tap on Money opens the Money page at once (no detail plate under the keys, where YP1-IP draws one), so Your plan has no money figure there to compare. Recorded in docs/audits/2026-12-15_MONEY_R2.md as an open (a), not built here.
  (w === 820 ? test.fixme : test)(`the plan's money figure is the Money screen's at ${w} ${theme} ${kind}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript((e) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, plan);
    await page.goto('?elegant=1&neu=1&theme=' + theme); await settled(page);
    await expect(page.locator('[data-neu-calm-go]')).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(1500);
    await expect(async () => { if (await page.locator('[data-neu-calm]').count()) await page.locator('[data-neu-calm-go]').click({ timeout: 2000 }); await expect(page.locator('[data-neu-calm]')).toHaveCount(0, { timeout: 2000 }); }).toPass({ timeout: 20_000 });
    await page.waitForTimeout(500);
    if (w >= 1024) await page.locator('[data-shell-place="plan"]').click(); else await page.locator('[data-shell-tab="plan"]').click();
    const key = (x) => page.locator('.board[data-shell-view="plan"] .yp-row[data-yp-section="' + x + '"]');
    await expect(key('budget')).toBeVisible({ timeout: 10_000 });
    const plate = page.locator('[data-dp-plate]');
    if (await key('budget').getAttribute('data-yp-open') !== null) { await key('venue').click(); await expect(plate).toHaveAttribute('data-dp-open', 'venue'); }
    await key('budget').click();
    await expect(plate).toHaveAttribute('data-dp-open', 'budget');
    const onPlan = (await plate.locator('[data-dp-fig]').innerText()).trim();
    expect(onPlan, 'the plate shows the figure').toMatch(FIG[kind]);
    await plate.locator('[data-dp-key]').click();
    const hero = page.locator('.partpage[data-part="money"] .neu-vp-fig').first();
    await expect(hero).toBeVisible({ timeout: 10_000 });
    const onMoney = (await hero.innerText()).trim();
    expect(onPlan, 'Your plan and Your money say one number').toBe(onMoney);
  });
}
