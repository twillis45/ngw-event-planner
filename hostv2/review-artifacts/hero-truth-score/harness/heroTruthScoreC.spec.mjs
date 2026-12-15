import { test } from './fixtures.mjs';
import { PLANS, COOKOUT, QUIET, QUIET_TODAY, VP, boot, emit, addDays } from './heroTruthScoreKit.mjs';
const BUILD = process.env.HTS_BUILD || 'x'; const SHOTS = process.env.HTS_SHOTS;
const V = {
  cookout: { ev: COOKOUT, today: '2026-12-14' }, couples: { ev: PLANS.couples, today: addDays(PLANS.couples.date, -4) },
  noDiet: { ev: { ...QUIET, id: 'hts-c-diet', dietaryNoted: false }, today: QUIET_TODAY }, overBudget: { ev: { ...QUIET, id: 'hts-c-ob', totalBudget: 100, budget: [{ id: 'b1', category: 'Food', label: 'Food', estimated: 900, actual: 900, amount: 900, paid: true }] }, today: QUIET_TODAY },
  noGuests: { ev: { ...QUIET, id: 'hts-c-ng', guests: [], guestEstimate: 0 }, today: QUIET_TODAY },
};
const shot = async (p, n) => { if (SHOTS) await p.screenshot({ path: SHOTS + '/' + BUILD + '-' + n + '.png' }); };
for (const k of Object.keys(V)) test(`C shot ${k}`, async ({ browser }) => {
  test.setTimeout(100000); const c = await boot(browser, { vp: VP.PL, ev: V[k].ev, today: V[k].today }); await shot(c.page, k + '-844x390'); await c.ctx.close();
});
test('C calendar door', async ({ browser }) => {
  test.setTimeout(100000); const rec = { build: BUILD, tag: 'caldoor' }; const c = await boot(browser, { vp: VP.PL, ev: V.couples.ev, today: V.couples.today }); const p = c.page;
  try {
    rec.cands = await p.evaluate(() => [...document.querySelectorAll('button, a, [role=button]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && /calendar/i.test((e.innerText || '') + (e.getAttribute('aria-label') || '')); }).map((e) => { const r = e.getBoundingClientRect(); return { t: (e.innerText || e.getAttribute('aria-label')).replace(/\s+/g, ' ').slice(0, 40), cls: String(e.className).slice(0, 30), top: Math.round(r.top), bot: Math.round(r.bottom), h: Math.round(r.height) }; }));
    const el = p.locator('button, a, [role=button]').filter({ hasText: /calendar/i }).first();
    if (await el.count()) { await el.scrollIntoViewIfNeeded().catch(() => {}); await el.tap({ timeout: 4000 }).catch((e) => { rec.tapErr = String(e.message).slice(0, 120); }); await p.waitForTimeout(1200);
      rec.after = await p.evaluate(() => { const s = document.querySelector('[role=dialog], .sheet, #sheet-title'); return { dialog: !!s, title: (document.querySelector('#sheet-title') || {}).textContent || null, late: (document.body.innerText.match(/\b\d+ late\b|days? late/gi) || []).slice(0, 4), url: location.href.slice(-60) }; });
      await shot(p, 'caldoor-after'); }
  } catch (e) { rec.err = String(e.message).slice(0, 200); } emit(rec); await c.ctx.close();
});
for (const vv of ['PL', 'PL2', 'PL3']) test(`C typed ${vv}`, async ({ browser }) => {
  test.setTimeout(120000); const rec = { build: BUILD, tag: 'typed', vp: vv }; const c = await boot(browser, { vp: VP.P, ev: V.couples.ev, today: V.couples.today }); const p = c.page;
  try {
    await p.locator('.neu-bd-mid').first().tap(); await p.waitForSelector('.neu-bd-in', { timeout: 5000 }); const inp = p.locator('.neu-bd-in').first(); await inp.fill('850');
    const st = () => p.evaluate(() => { const i = document.querySelector('.neu-bd-in'); const s = document.querySelector('.neu-bd-save'); const R = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { top: Math.round(r.top), bot: Math.round(r.bottom), h: Math.round(r.height), inView: r.top >= 0 && r.bottom <= innerHeight, dis: !!e.disabled }; };
      return { vh: innerHeight, value: i && i.value, focusInput: !!i && document.activeElement === i, input: R(i), save: R(s), amtFs: parseFloat(getComputedStyle(document.querySelector('.neu-bd-amt') || document.body).fontSize), amtText: (document.querySelector('.neu-bd-amt') || {}).innerText }; });
    rec.p0 = await st();
    await p.setViewportSize({ width: VP[vv].w, height: VP[vv].h }); await p.waitForTimeout(900); rec.land = await st(); await shot(p, 'typed-land-' + vv);
    await p.setViewportSize({ width: VP[vv].w, height: Math.round(VP[vv].h * 0.6) }); await p.waitForTimeout(700); rec.kbd = await st(); await shot(p, 'typed-kbd-' + vv);
    await p.setViewportSize({ width: VP[vv].w, height: VP[vv].h }); await p.waitForTimeout(500);
    await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(900); rec.back = await st();
  } catch (e) { rec.err = String(e.message).slice(0, 200); } emit(rec); await c.ctx.close();
});
