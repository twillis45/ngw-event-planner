// ─── NEXT STEP'S KEYS STAY IN THEIR PANEL (item 14; review of 12/28/2026: "Go with designated grill master" ended 20px past its plate at 1024) ──
// The lit key asked for its set width inside a grid column that sized itself to that width, so "no wider than 100%" meant no wider than itself.
// At 1024 wide, and on a phone held sideways, it ran out of the middle panel. Own viewports. Made-up plan only (@example.com).
import { test, expect, settled, dateIn } from './fixtures.mjs';

const g = (n) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp: 'Maybe', email: 'g' + n + '@example.com' });
const EV = { id: 'e2e-keys-in-panel', name: 'Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(30), startTime: '15:00', startTimeSource: 'host', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150',
  venueConfirmed: true, guestMode: 'list', totalBudget: 2000, guestEstimate: 8, guests: [1, 2, 3, 4, 5, 6, 7, 8].map(g), dietaryNoted: true, allergiesNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast', vendors: [], timeline: [], budget: [], foodChoices: { fire_type: 'Charcoal grill' } };

for (const [w, h] of [[1024, 768], [1024, 690], [740, 360], [667, 375]]) {
  test(`${w}x${h}: every key on Next step ends inside the panel`, async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, baseURL });
    const page = await ctx.newPage();
    await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
    await page.addInitScript(([e]) => {
      sessionStorage.setItem('ngw-neu-calm-seen', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, [EV]);
    await page.goto('./?neu=1&noanalytics=1'); await settled(page);
    await expect(page.locator('.board .hero .escreen.on [data-pick-go]')).toBeVisible();
    const m = await page.evaluate(() => {
      const scr = document.querySelector('.board .hero .escreen.on');
      const p = scr.getBoundingClientRect();
      const keys = [...scr.querySelectorAll('button')].filter((b) => b.getClientRects().length);
      return { n: keys.length, past: keys.map((b) => { const r = b.getBoundingClientRect(); return [b.textContent.trim().slice(0, 40), Math.round(p.left - r.left), Math.round(r.right - p.right)]; }).filter((k) => k[1] > 0 || k[2] > 0) };
    });
    await page.screenshot({ path: `../review-shots/ipad-window/keys-${w}x${h}.png` });
    expect(m.n, 'premise: the panel has keys').toBeGreaterThan(1);
    expect(m.past, 'keys past the panel [label, px left, px right]').toEqual([]);
    await ctx.close();
  });
}

// THE LIT KEY IS SEEN WHOLE ON A SIDEWAYS PHONE (shell + screens landing): at rest, inside the screen and under nothing.
for (const [w, h] of [[740, 360], [667, 375]]) {
  test(`${w}x${h}: the lit key on Next step is whole at rest`, async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, baseURL });
    const page = await ctx.newPage();
    await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
    await page.addInitScript(([e]) => {
      sessionStorage.setItem('ngw-neu-calm-seen', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, [EV]);
    await page.goto('./?neu=1&noanalytics=1'); await settled(page);
    const key = page.locator('.board .hero .escreen.on [data-pick-go]');
    await expect(key).toBeVisible();
    await page.waitForTimeout(800);
    const m = await key.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const under = [[r.left + r.width / 2, r.top + 3], [r.left + r.width / 2, r.bottom - 3], [r.left + 8, r.top + r.height / 2], [r.right - 8, r.top + r.height / 2]]
        .filter(([x, y]) => { const hit = document.elementFromPoint(x, y); return !(hit && (hit === el || el.contains(hit))); }).length;
      return { in: r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1, under };
    });
    expect(m, 'inside the screen, and no edge of it under something else').toEqual({ in: true, under: 0 });
    await ctx.close();
  });
}
