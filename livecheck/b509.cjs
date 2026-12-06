// #509 (the budget question is sized for who is coming) live check / recorder, read-only on hostv2, signed out (every
// non-GET aborted; Sentry / Turnstile listed, not counted). Mirrors hostv2/e2e/theBudgetFollowsThePlannedCount with made-up
// local plans (E2E_TEST_ Friendsgiving, six @example.com guests). At 390x844 and 1194x834, light:
//  replied: five yes (one brings two kids), one no → every surface names 7
//  partial: four replied (yes, yes, yes, no; one brings two kids), two owed → every surface names 5–7
// B1 the food sheet's "estimate, all in · … a head · N guests" names the count (premise)
// B2 each budget choice's per-head = its amount ÷ the food sheet's count (top of a range)
// B3 "How we got these" says "For N at a …" with the same count
// E  0 page errors, 0 app sends
// Usage: node livecheck/b509.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b509';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const dateIn = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const FC = { hosting_model: 'Potluck — host makes the main, friends each bring an assigned dish', main_dish: 'Roast turkey', drinks: 'Friends bring a bottle; host covers ice, water, and something alcohol-free' };
const NAMES = ['Ann Example', 'Ben Example', 'Cara Example', 'Dev Example', 'Eve Example', 'Fay Example'];
const roster = (id, rsvp, kids = {}) => ({ id, name: 'E2E_TEST_ Friendsgiving', type: 'Friendsgiving', date: dateIn(24), startTime: '4:00 PM',
  venue: 'Test Hall', venueKind: 'venue', budget: [], vendors: [], timeline: [], createdAt: '2026-11-20', dietaryNoted: true, foodChoices: FC, hostName: 'Pat Example', guestMode: 'list',
  guests: NAMES.map((name, i) => ({ id: 'g' + i, name, email: `guest${i}@example.com`, ...(rsvp[i] ? { rsvp: rsvp[i] } : {}), kids: kids[i] || 0 })) });
const PLANS = { replied: [roster('e2e-test-tbftpc-replied', ['Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'No'], { 0: 2 }), '7'],
  partial: [roster('e2e-test-tbftpc-partial', ['Yes', 'Yes', 'Yes', 'No'], { 0: 2 }), '5–7'] };
const rows = []; let bad = 0; const allErrs = []; let sends = 0; const writes = {};
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };
const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const num = (s) => Number(String(s).replace(/[$,]/g, ''));

async function boot(b, ev, [w, h]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'light', timezoneId: 'America/New_York' }); const p = await ctx.newPage();
  p.on('pageerror', (e) => allErrs.push(`${w} pageerror: ` + String(e.message).slice(0, 160)));
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { const k = q.method() + ' ' + u.host; writes[k] = (writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) sends++; return r.abort(); }
    return r.continue(); });
  await p.addInitScript((e) => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'light');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
  await p.goto(BASE + '?noanalytics=1&elegant=1&theme=light', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(1200);
  return { ctx, p };
}
async function openSection(p, key) {
  const tab = p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true });
  if (await tab.isVisible().catch(() => false)) { await tab.click(); await p.waitForTimeout(500); await p.locator(`[data-your-plan] [data-yp-section="${key}"]`).first().click({ timeout: 10000 }); }
  else await p.locator(`[data-shell-side] [data-side-section="${key}"]`).first().click({ timeout: 10000 });
  await p.waitForTimeout(1200);
}

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const vp of [[390, 844], [1194, 834]]) for (const [key, [plan, want]] of Object.entries(PLANS)) {
    const at = `${key} @${vp[0]}`; let err = null, food = null, tiers = [], why = null;
    const { ctx, p } = await boot(b, plan, vp);
    try {
      await openSection(p, 'food');
      const kit = p.locator('[data-parts-kit="food"]:not([data-under])');
      if (await kit.count()) { await kit.getByRole('button', { name: 'More', exact: true }).first().click({ timeout: 8000 }); await p.locator('[data-more="food"] [data-row="everything"]').click({ timeout: 8000 }); await p.waitForTimeout(1200); }
      const line = flat(await p.getByText(/estimate, all in ·/).first().innerText({ timeout: 8000 }));
      food = (line.match(/a head · ([\d–]+) guests/) || [])[1] || null;
      await p.screenshot({ path: `${OUT}/food-${key}-${vp[0]}.png` });
      await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.waitForTimeout(500);
      await p.goto(BASE + '?noanalytics=1&elegant=1&theme=light', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await p.waitForTimeout(1500);
      await openSection(p, 'budget');
      const q = p.locator('[data-parts-kit="money"] .optlist[aria-label="Budget"]').first(); await q.waitFor({ timeout: 10000 });
      for (const t of (await q.locator('.optrow .optsub').allInnerTexts()).map(flat)) { const m = t.match(/^\$([\d,]+)\s*\$([\d,]+) a head/); if (m) tiers.push({ text: t, amount: num(m[1]), each: num(m[2]) }); }
      why = flat(await p.locator('[data-parts-kit="money"] [data-budget-why]').first().textContent({ timeout: 5000 }).catch(() => null));
      await p.screenshot({ path: `${OUT}/budget-${key}-${vp[0]}.png` });
    } catch (e) { err = String(e.message).split('\n')[0].slice(0, 160); }
    const heads = food ? Number(food.split('–').pop()) : null; const whyCount = ((why || '').match(/[Ff]or ([\d–]+) at /) || [])[1] || null;
    const perHeadsFollow = tiers.length > 1 && !!heads && tiers.every((t) => t.each === Math.round(t.amount / heads));
    rec(`B1 food sheet names ${want} ${at}`, !err && food === want, { err, food });
    rec(`B2 budget per-heads = amount ÷ ${food || '?'} ${at}`, !err && perHeadsFollow, { tiers: tiers.map((t) => `${t.amount}/${t.each}` + (heads ? ` (÷${heads}=${Math.round(t.amount / heads)}; ÷each=${(t.amount / t.each).toFixed(1)})` : '')) });
    rec(`B3 "How we got these" names ${want} ${at}`, !err && whyCount === want, { whyCount, why: (why || '').slice(0, 160) });
    await ctx.close();
  }
  rec('E errors + sends', allErrs.length === 0 && sends === 0, { errs: allErrs.slice(0, 8), sends, abortedWrites: writes });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
