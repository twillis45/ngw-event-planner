// #480 (shopping-package, v2026.12.04.16) live check, read-only on hostv2: every non-GET aborted (Sentry / Turnstile listed,
// not counted), analytics answered here, share / clipboard / window.open stubbed, and NO share act is ever tapped (Copy,
// Mail, Messages, Print, Instacart are only listed). Plan: the over-budget E2E_TEST_ Friendsgiving ($200), local only.
//  T trim mode (?open=trim): the gap pinned on top ("$N over, expected" + "Expected $X · budget $200. Skip or downsize
//    lines…"); one Skip says what it took off ("<item> skipped · $… off"); 390 and 1194
//  L list chrome (the over-budget panel's "Trim the shopping list"): "The list", a Share button whose sheet lists its acts
//    (not tapped), "All stores ⌄", a "Prices: … Change" line; 390 and 1194
//  P iPad landscape 1194x834: an opened item shows three panes, sidebar 260 · list 400 · detail (>= 400, on screen)
//  E 0 console / page errors; 0 app sends
// Usage: node livecheck/b480.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b480';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const OVER = { id: 'e2e-test-shop', name: 'E2E_TEST_ Friendsgiving', type: 'Friendsgiving', date: dateIn(24), startTime: '4:00 PM',
  venue: "Vida's", venueKind: 'venue', guestMode: 'count', guestEstimate: 15, guestCountSource: 'host', budget: [], vendors: [], guests: [], timeline: [],
  createdAt: '2026-11-20', totalBudget: 200, dietaryNoted: true,
  foodChoices: { hosting_model: 'Potluck — host makes the main, friends each bring an assigned dish', main_dish: 'Roast turkey', drinks: 'Friends bring a bottle; host covers ice, water, and something alcohol-free' } };
const rows = []; let bad = 0; const allErrs = []; let sends = 0; const writes = {};
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };
const T = async (l) => ((await l.first().innerText().catch(() => null)) || '').replace(/\s+/g, ' ').trim() || null;

async function boot(b, [w, h], q) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York' }); const p = await ctx.newPage();
  p.on('pageerror', (e) => allErrs.push(`${w} pageerror: ` + String(e.message).slice(0, 160)));
  p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|net::|Failed to load resource/.test(m.text())) allErrs.push(`${w} console: ` + m.text().slice(0, 160)); });
  await p.route('**/*', (r) => { const q2 = r.request(); const u = new URL(q2.url());
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (!['GET', 'HEAD', 'OPTIONS'].includes(q2.method())) { const k = q2.method() + ' ' + u.host; writes[k] = (writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) sends++; return r.abort(); }
    return r.continue(); });
  await p.addInitScript((e) => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null; window.print = () => {};
    window.addEventListener('click', (x) => { const a = x.target && x.target.closest && x.target.closest('a[href^="sms:"], a[href^="mailto:"], a[href^="tel:"]'); if (a) x.preventDefault(); }, true);
    try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, OVER);
  await p.goto(BASE + '?noanalytics=1&elegant=1' + q, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(2000);
  return { ctx, p };
}

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const vp of [[390, 844], [1194, 834]]) {
    const at = '@' + vp[0];
    // T trim mode
    { const { ctx, p } = await boot(b, vp, '&open=trim'); const gap = p.locator('[data-trim-gap]').first();
      const vis = await gap.isVisible().catch(() => false); const gt = await T(gap); await p.screenshot({ path: `${OUT}/trim-${vp[0]}.jpg`, type: 'jpeg', quality: 70 });
      // Skip sits in an opened item (spec: open the row, then 'Skip <name>'): open the first row first.
      const openRow = p.getByRole('button', { name: /^Open / }).first(); await openRow.click({ timeout: 6000 }).catch(() => {}); await p.waitForTimeout(700);
      const skip = p.getByRole('button', { name: /^Skip / }).first(); const sk = (await skip.getAttribute('aria-label').catch(() => null)) || (await T(skip));
      await skip.click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(800); const item = (sk || '').replace(/^Skip /, '');
      const said = await T(p.getByText(/skipped · \$[\d.,]+ off/));
      rec(`T trim mode ${at}`, vis && /\$[\d,]+ over, expected/.test(gt || '') && /Expected \$[\d,]+ · budget \$200\. Skip or downsize lines to bring it in\./.test(gt || '') && !!said && said.includes(item),
        { gapShown: vis, gap: gt, skipped: item, said });
      await ctx.close(); }
    // L list chrome
    { const { ctx, p } = await boot(b, vp, ''); await p.locator('[data-bop-trim]:visible').first().click({ timeout: 8000 }).catch(() => {}); await p.waitForTimeout(1200);
      const sheet = p.locator('.sheet[role="dialog"]').last(); const list = await sheet.locator('[data-food-section="list"]').isVisible().catch(() => false);
      const txt = (await T(sheet)) || ''; const stores = await T(sheet.getByText(/^All stores\s*⌄$/)); const prices = await T(sheet.locator('[data-price-change]').locator('xpath=..'));
      await sheet.getByRole('button', { name: 'Share' }).first().click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(700);
      const share = p.locator('[data-shop-share-sheet]'); const shareVis = await share.isVisible().catch(() => false);
      const acts = await share.locator('[data-share-act]').evaluateAll((els) => els.map((e) => e.getAttribute('data-share-act'))).catch(() => []);
      await p.screenshot({ path: `${OUT}/share-sheet-${vp[0]}.jpg`, type: 'jpeg', quality: 70 });
      rec(`L list chrome ${at}`, list && /The list/.test(txt) && !!stores && shareVis && acts.length >= 3, { list, theList: /The list/.test(txt), allStores: stores, pricesLine: prices, shareSheet: shareVis, shareActs: acts, actsTapped: 0 });
      await ctx.close(); }
  }
  // P three panes at 1194x834
  { const { ctx, p } = await boot(b, [1194, 834], ''); await p.locator('[data-bop-trim]:visible').first().click({ timeout: 8000 }).catch(() => {}); await p.waitForTimeout(1200);
    const sheet = p.locator('.sheet[role="dialog"]').last(); const open = sheet.getByRole('button', { name: /^Open / }).first(); const on = await open.getAttribute('aria-label').catch(() => null);
    await open.click({ timeout: 6000 }).catch(() => {}); await p.waitForTimeout(1000);
    const pane = await p.locator('.fopen.fo-pane').isVisible().catch(() => false);
    const g = await p.evaluate(() => { const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x), w: Math.round(b.width) }; };
      return { rail: r('.srail'), body: r('.sheet .sheet-body'), pane: r('.fopen.fo-pane'), vw: document.documentElement.clientWidth }; });
    await p.screenshot({ path: `${OUT}/panes-1194.jpg`, type: 'jpeg', quality: 70 });
    rec('P three panes @1194x834', pane && g.rail && g.rail.w === 260 && g.body && g.body.w === 400 && g.pane && g.pane.x === g.body.x + 400 && g.pane.w >= 400 && g.pane.x + g.pane.w <= g.vw, { opened: on, pane, geometry: g });
    await ctx.close(); }
  rec('E errors + sends', allErrs.length === 0 && sends === 0, { errs: allErrs.slice(0, 8), sends, abortedWrites: writes });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
