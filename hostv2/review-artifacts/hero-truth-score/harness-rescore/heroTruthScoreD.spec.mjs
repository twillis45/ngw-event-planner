import { test } from './fixtures.mjs';
import { PLANS, VP, boot, emit, addDays } from './heroTruthScoreKit.mjs';
for (const digits of ['850', '12500', '1250000']) for (const vv of ['PL', 'PL3']) test(`D dial ${digits} ${vv}`, async ({ browser }) => {
  test.setTimeout(100000); const c = await boot(browser, { vp: VP[vv], ev: PLANS.couples, today: addDays(PLANS.couples.date, -4) }); const p = c.page; const rec = { tag: 'dial', digits, vv };
  try {
    await p.locator('.neu-bd-mid').first().tap(); await p.waitForSelector('.neu-bd-in'); await p.locator('.neu-bd-in').first().fill(digits); await p.waitForTimeout(400);
    rec.m = await p.evaluate(() => { const R = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width), t: Math.round(r.top), b: Math.round(r.bottom) }; };
      const ring = document.querySelector('.neu-bd-ring'); const amt = document.querySelector('.neu-bd-amt'); const inp = document.querySelector('.neu-bd-in'); const mid = document.querySelector('.neu-bd-mid');
      return { ring: R(ring), amt: R(amt), amtFs: amt ? parseFloat(getComputedStyle(amt).fontSize) : null, amtText: amt && amt.innerText, inp: R(inp), inpFs: inp ? parseFloat(getComputedStyle(inp).fontSize) : null, mid: R(mid), midFs: mid ? parseFloat(getComputedStyle(mid).fontSize) : null, sw: document.documentElement.scrollWidth, vw: innerWidth }; });
    if (process.env.HTS_SHOTS) await p.screenshot({ path: process.env.HTS_SHOTS + '/dial-' + digits + '-' + vv + '.png' });
  } catch (e) { rec.err = String(e.message).slice(0, 200); } emit(rec); await c.ctx.close();
});
