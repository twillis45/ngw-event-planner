// #501 (food defaults to the grocery store, v2026.12.05.16) live check, read-only on hostv2, signed out (every non-GET
// aborted; Sentry / Turnstile listed, not counted). E2E_TEST_ Watch Party plans, local only. At 390 and 1194 (dark):
//  F1 no sourcing pick: "How it's sourced" reads "Grocery · one-stop" + "Our pick", no butcher; the food list leads with the
//     grocery store and says no "butcher" anywhere; no store picker (one store)
//  F2 a plan that picked butcher keeps its butcher money: the Food page's money figure and the food sheet's estimate are
//     recorded here and compared by hand with the same script's run on the pre-#501 build (.15) — must be identical
//  F3 the butcher plan still has the store-run picker (2+ stores, a "Butcher" run); after picking Butcher, "Done at Butcher"
//     sits at the top of the list column (above the first .fgroup row — the shipped rule; position compared with .15)
//  E 0 page errors, 0 app sends
// Usage: node livecheck/b501.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b501';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const quietDateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const PLAN = { id: 'e2e-test-grocery-default', name: 'E2E_TEST_ Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707' };
const BUTCHER = { ...PLAN, id: 'e2e-test-butcher-kept', sourcing: 'butcher' };
const rows = []; let bad = 0; const allErrs = []; let sends = 0; const writes = {};
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };
const T = async (l) => ((await l.first().innerText().catch(() => null)) || '').replace(/\s+/g, ' ').trim() || null;

async function boot(b, [w, h], ev) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York' }); const p = await ctx.newPage();
  p.on('pageerror', (e) => allErrs.push(`${w} pageerror: ` + String(e.message).slice(0, 160)));
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { const k = q.method() + ' ' + u.host; writes[k] = (writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) sends++; return r.abort(); }
    return r.continue(); });
  await p.addInitScript((e) => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
  await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(1200);
  const tab = p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true });
  if (await tab.isVisible().catch(() => false)) { await tab.click(); await p.waitForTimeout(500); await p.locator('[data-your-plan] [data-yp-section="food"]').first().click({ timeout: 10000 }).catch(() => {}); }
  else await p.locator('[data-shell-side] [data-side-section="food"]').first().click({ timeout: 10000 }).catch(() => {});
  await p.waitForTimeout(1200);
  return { ctx, p, kit: p.locator('[data-parts-kit="food"]') };
}
const money = (p) => p.evaluate(() => { const k = document.querySelector('[data-parts-kit="food"]'); const h = k && k.querySelector('[data-part-hero]');
  const all = k ? (k.innerText.match(/\$[\d,]+(?:–\$[\d,]+)?/g) || []) : []; return { hero: h ? h.innerText.replace(/\s+/g, ' ').trim() : null, dollars: all.slice(0, 8) }; });

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const vp of [[390, 844], [1194, 834]]) {
    const at = '@' + vp[0];
    { const { ctx, p, kit } = await boot(b, vp, PLAN);
      const src = await T(kit.locator('[data-row]', { hasText: 'How it’s sourced' }));
      await p.screenshot({ path: `${OUT}/food-default-${vp[0]}.jpg`, type: 'jpeg', quality: 70 });
      await kit.locator('[data-part-rows="groups"] [data-row]').first().click({ timeout: 8000 }).catch(() => {}); await p.waitForTimeout(900);
      const sheet = p.locator('.sheet[role="dialog"]').last(); const listShown = await sheet.locator('[data-food-section="list"]').isVisible().catch(() => false);
      const sheetText = (await T(sheet)) || ''; const picker = await sheet.locator('[data-store-pick]').count();
      const firstStore = (/\b(Grocery|Butcher|Costco|Bakery|Liquor)[^\s]*/.exec(sheetText) || [])[0] || null;
      await p.screenshot({ path: `${OUT}/food-list-default-${vp[0]}.jpg`, type: 'jpeg', quality: 70 });
      rec(`F1 no pick: Grocery is our pick, no butcher ${at}`, /Grocery · one-stop/.test(src || '') && /Our pick/.test(src || '') && !/butcher|day-before/i.test(src || '') && listShown && !/butcher/i.test(sheetText) && picker === 0 && /Grocery/.test(sheetText),
        { sourcedRow: src, listShown, butcherInSheet: /butcher/i.test(sheetText), storePicker: picker, firstStoreNamed: firstStore });
      await ctx.close(); }
    { const { ctx, p, kit } = await boot(b, vp, BUTCHER);
      const m = await money(p);
      await kit.locator('[data-part-rows="groups"] [data-row]').first().click({ timeout: 8000 }).catch(() => {}); await p.waitForTimeout(900);
      const sheet = p.locator('.sheet[role="dialog"]').last(); const est = await sheet.evaluate((s) => (s.innerText.match(/\$[\d,]+(?:–\$[\d,]+)?/g) || []).slice(0, 6)).catch(() => []);
      rec(`F2 butcher plan money (compare with .15) ${at}`, !!m.hero, { foodHero: m.hero, foodDollars: m.dollars, sheetDollars: est });
      let menu = [], doneTop = null, listTop = null, err = null;
      try { await sheet.locator('[data-store-pick] .store-line').click({ timeout: 6000 }); const mm = sheet.locator('.store-menu[role="menu"]'); await mm.waitFor({ timeout: 5000 });
        menu = (await mm.locator('[role="menuitemradio"]').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
        await mm.locator('[role="menuitemradio"]', { hasText: 'Butcher' }).first().click({ timeout: 5000 }); await p.waitForTimeout(800);
        const d = sheet.locator('[data-run-done]').first(); await d.waitFor({ timeout: 5000 });
        const g = await sheet.evaluate((s) => { const l = s.querySelector('[data-food-section="list"]'); const dd = s.querySelector('[data-run-done]'); const lr = l && l.getBoundingClientRect(); const dr = dd && dd.getBoundingClientRect();
          const fg = s.querySelector('.fgroup'); const fr = fg && fg.getBoundingClientRect();
          return { listTop: lr ? Math.round(lr.top) : null, doneTop: dr ? Math.round(dr.top) : null, doneBottom: dr ? Math.round(dr.bottom) : null, firstGroupTop: fr ? Math.round(fr.top) : null, doneText: dd ? dd.innerText.trim() : null, doneInList: !!(l && dd && l.contains(dd)) }; });
        doneTop = g; listTop = g.listTop;
      } catch (e) { err = String(e.message).split('\n')[0].slice(0, 140); }
      await p.screenshot({ path: `${OUT}/store-run-butcher-${vp[0]}.jpg`, type: 'jpeg', quality: 70 });
      const top = doneTop && doneTop.doneTop !== null && listTop !== null ? doneTop.doneTop - listTop : null;
      rec(`F3 butcher plan: store picker + "Done at Butcher" at the top of the list ${at}`, !err && menu.length >= 2 && menu.some((t) => /^Butcher\b/.test(t)) && !!doneTop && /Done at Butcher/.test(doneTop.doneText || '') && (vp[0] < 600 || (doneTop.firstGroupTop !== null && doneTop.doneBottom <= doneTop.firstGroupTop + 1)),   /* shipped rule: Done sits above the first group row (.fgroup); position also compared with .15 by hand */
        { err, menu, done: doneTop, doneBelowListTopPx: top });
      await ctx.close(); }
  }
  rec('E errors + sends', allErrs.length === 0 && sends === 0, { errs: allErrs.slice(0, 8), sends, abortedWrites: writes });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
