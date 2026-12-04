// #467 (budget-panel, v2026.12.04.12) live check, read-only on hostv2 (default new shell): every non-GET aborted and
// counted, analytics answered here, share / clipboard / window.open stubbed. Plan: the spec's over-budget Friendsgiving for
// 15 at $200 as an E2E_TEST_ plan, local only. At 390 and 1194 (dark):
//  1 the hero names both figures ("The plan is expected to cost $X. Your budget is $200."); one panel: "$N over, expected",
//    "Expected $X / Budget $200" with X - 200 = N, legend "$… bought so far" and "budget line", parts incl. Food
//    ("on the shopping list"), no Catering / Bar rows, every part row 44px
//  2 "Trim the shopping list" is the lit action (.cta) and opens the shopping list sheet in trim mode (data-trim="1")
//  3 "Change the budget" is quiet (no .cta) and opens "Change your budget" (nothing saved)
//  4 Your plan's Where you stand holds the panel (data-bop="stand") with its note
//  5 a plan inside its budget shows no panel
//  E 0 console / page errors; 0 sends
// Usage: node livecheck/b467.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b467';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const OVER = { id: 'e2e-test-bop', name: 'E2E_TEST_ Friendsgiving', type: 'Friendsgiving', date: dateIn(24), startTime: '4:00 PM',
  venue: "Vida's", venueKind: 'venue', guestMode: 'count', guestEstimate: 15, guestCountSource: 'host',
  budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', totalBudget: 200, dietaryNoted: true,
  foodChoices: { hosting_model: 'Potluck — host makes the main, friends each bring an assigned dish', main_dish: 'Roast turkey',
    drinks: 'Friends bring a bottle; host covers ice, water, and something alcohol-free' } };
const rows = []; let bad = 0; const allErrs = []; let sends = 0;
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };
const T = async (l) => ((await l.first().innerText().catch(() => null)) || '').replace(/\s+/g, ' ').trim() || null;

async function open(b, [w, h], ev) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York' }); const p = await ctx.newPage();
  p.on('pageerror', (e) => allErrs.push(`${w} pageerror: ` + String(e.message).slice(0, 160)));
  p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|net::|Failed to load resource/.test(m.text())) allErrs.push(`${w} console: ` + m.text().slice(0, 160)); });
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { if (!/sentry/.test(u.host)) sends++; return r.abort(); }
    return r.continue(); });
  await p.addInitScript((e) => {
    navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(1500);
  return { ctx, p };
}
const visible = async (p) => { const all = p.locator('[data-bop]'); const n = await all.count(); const out = []; for (let i = 0; i < n; i++) if (await all.nth(i).isVisible()) out.push(all.nth(i)); return out; };

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const vp of [[390, 844], [1194, 834]]) {
    const at = '@' + vp[0];
    // 1 hero + panel
    { const { ctx, p } = await open(b, vp, OVER);
      const ask = await p.getByText('Bring the plan inside your budget.').first().isVisible().catch(() => false);
      const sentence = await T(p.locator('[data-bop-sentence]:visible'));
      const shown = await visible(p); const panel = shown[0];
      let info = { ask, sentence, panels: shown.length };
      if (panel) {
        const head = await T(panel.locator('[data-bop-head]')); const figs = await T(panel.locator('[data-bop-figures]')); const legend = await T(panel.locator('[data-bop-legend]'));
        const parts = await panel.locator('[data-bop-part]').evaluateAll((els) => els.map((e) => ({ k: e.getAttribute('data-bop-part'), t: e.innerText.replace(/\s+/g, ' ').trim(), h: Math.round(e.getBoundingClientRect().height) })));
        const n = Number((head || '').replace(/[^\d]/g, '')); const m = /Expected \$([\d,]+)/.exec(figs || ''); const x = m ? Number(m[1].replace(/,/g, '')) : NaN;
        const where = await panel.getAttribute('data-bop');
        info = { ...info, where, head, figures: figs, legend, parts, sum: x - 200 === n };
        await panel.scrollIntoViewIfNeeded().catch(() => {}); await p.screenshot({ path: `${OUT}/panel-${vp[0]}.jpg`, type: 'jpeg', quality: 70 });
        const food = parts.find((r) => r.k === 'Food');
        rec(`1 hero + panel ${at}`, ask && /^The plan is expected to cost \$[\d,]+( \(est\.\)| \(\$[\d,]+ est\.\))?\. Your budget is \$200\.$/.test(sentence || '') && shown.length === 1
          && /^\$[\d,]+ over, expected$/.test(head || '') && /^Expected \$[\d,]+ \/ Budget \$200$/.test(figs || '') && x - 200 === n && /bought so far/.test(legend || '') && /budget line/.test(legend || '')
          && !!food && /on the shopping list/.test(food.t) && !parts.some((r) => /^(Catering|Bar \/ Beverage)$/.test(r.k)) && parts.every((r) => r.h >= 44), info);
      } else { await p.screenshot({ path: `${OUT}/panel-${vp[0]}-MISSING.jpg`, type: 'jpeg', quality: 70 }); rec(`1 hero + panel ${at}`, false, info); }
      // 2 Trim
      const trim = p.locator('[data-bop-trim]:visible').first(); const tt = await T(trim); const cta = /\bcta\b/.test((await trim.getAttribute('class').catch(() => '')) || '');
      await trim.click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(900);
      const sheet = p.locator('.sheet[role="dialog"]').last(); const list = await sheet.locator('[data-food-section="list"]').isVisible().catch(() => false); const trimMode = await sheet.getAttribute('data-trim').catch(() => null);
      await p.screenshot({ path: `${OUT}/trim-${vp[0]}.jpg`, type: 'jpeg', quality: 70 });
      rec(`2 Trim opens the list in trim mode ${at}`, tt === 'Trim the shopping list' && cta && list && trimMode === '1', { text: tt, lit: cta, list, trim: trimMode });
      await ctx.close(); }
    // 3 Change the budget
    { const { ctx, p } = await open(b, vp, OVER);
      const ch = p.locator('[data-bop-change]:visible').first(); const ct = await T(ch); const cta = /\bcta\b/.test((await ch.getAttribute('class').catch(() => '')) || '');
      await ch.click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(800);
      const drawer = await p.getByText('Change your budget').first().isVisible().catch(() => false);
      rec(`3 Change the budget ${at}`, ct === 'Change the budget' && !cta && drawer, { text: ct, lit: cta, drawer });
      await ctx.close(); }
    // 4 Your plan's Where you stand
    { const { ctx, p } = await open(b, vp, OVER);
      const before = await Promise.all((await visible(p)).map((x) => x.getAttribute('data-bop')));
      const tab = p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true });
      if (await tab.isVisible().catch(() => false)) await tab.click(); else await p.getByRole('button', { name: 'Your plan', exact: true }).first().click({ timeout: 5000 }).catch(() => {});
      await p.waitForTimeout(900);
      const stand = p.locator('[data-bop="stand"]'); const vis = await stand.isVisible().catch(() => false); const after = await Promise.all((await visible(p)).map((x) => x.getAttribute('data-bop')));
      const note = await T(stand.locator('[data-bop-note]'));
      if (vis) { await stand.scrollIntoViewIfNeeded().catch(() => {}); await p.screenshot({ path: `${OUT}/stand-${vp[0]}.jpg`, type: 'jpeg', quality: 70 }); }
      rec(`4 Where you stand holds it ${at}`, vis && after.length === 1 && after[0] === 'stand' && !!note, { onNextStep: before, onYourPlan: after, note });
      await ctx.close(); }
    // 5 inside the budget: no panel
    { const { ctx, p } = await open(b, vp, { ...OVER, id: 'e2e-test-bop-in', totalBudget: 100000 });
      const n = (await visible(p)).length; const ask = await p.getByText('Bring the plan inside your budget.').count();
      rec(`5 no panel inside budget ${at}`, n === 0 && ask === 0, { panels: n, ask });
      await ctx.close(); }
  }
  rec('E errors + sends', allErrs.length === 0 && sends === 0, { errs: allErrs.slice(0, 8), sends });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
