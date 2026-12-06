// #505 (reasons list; v2026.12.05.20) RECORDER + check, read-only on hostv2, signed out (every non-GET aborted). Records,
// for later BEFORE→AFTER comparison:
//  R1 @390, Next step: the plan line "N of M handled · What's counted ▾" — its aria-expanded at rest; then tapped open:
//     the list's text (parts and their reasons) and the bar's controls
//  R2 @1194: every sidebar row (key + status word) and the plan ribbon (.eprog: its text, and each segment's label/state),
//     so Date & time / If it rains / The stay / The crab order can be compared with what the ribbon counts
// Plans: the app's own sample crab feast ("my-crab-feast"), and a local E2E_TEST_ destination plan with a stay and no
// start time (so "The stay" and "Date & time" have rows). Writes nothing outside the test browser.
// Usage: node livecheck/b505.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b505';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const d = new Date(); d.setDate(d.getDate() + 40);
const DEST = { id: 'e2e-test-dest-stay', name: 'E2E_TEST_ Mom’s 80th', type: 'Birthday', createdAt: '2026-11-20', date: d.toISOString().slice(0, 10),
  isDestination: true, venueCity: 'Santa Fe', state: 'NM', guestMode: 'count', guestEstimate: 10, guestCountSource: 'host', totalBudget: 4000, budget: [], vendors: [], guests: [], timeline: [] };
const out = { errs: [], sends: 0, writes: {}, runs: {} };

async function boot(b, [w, h], ev) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York', hasTouch: w < 600 }); const p = await ctx.newPage();
  p.on('pageerror', (e) => out.errs.push(`${w} pageerror: ` + String(e.message).slice(0, 160)));
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { const k = q.method() + ' ' + u.host; out.writes[k] = (out.writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) out.sends++; return r.abort(); }
    return r.continue(); });
  await p.addInitScript((e) => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
    if (typeof e === 'string') { localStorage.setItem('ngw-hostv2-last-event', e); return; }
    try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); }, ev);
  await p.goto(BASE + '?noanalytics=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(2000);
  return { ctx, p };
}
const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const [label, ev] of [['crab', 'my-crab-feast'], ['dest', DEST]]) {
    { const { ctx, p } = await boot(b, [390, 844], ev);
      const t = p.locator('[data-pp-prog] button, [data-pp-prog] [aria-expanded], button:has-text("What’s counted")').first();
      const r1 = { line: flat(await p.locator('[data-pp-prog]').first().innerText().catch(() => null)), expandedAtRest: await t.getAttribute('aria-expanded').catch(() => null) };
      await p.screenshot({ path: `${OUT}/R1-${label}-rest-390.png` });
      await t.click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(800);
      r1.expandedAfterTap = await t.getAttribute('aria-expanded').catch(() => null);
      r1.list = await p.evaluate(() => { const bar = document.querySelector('[data-wc-bar]'); const host = bar ? (bar.closest('section, aside, .sheet, [role=dialog], div[data-wc], .wc') || bar.parentElement) : null;
        const items = host ? [...host.querySelectorAll('li, [data-wc-part], .row, button')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean) : [];
        return { bar: bar ? bar.innerText.replace(/\s+/g, ' ').trim() : null, text: host ? host.innerText.replace(/\s+/g, ' ').trim().slice(0, 1500) : null, items: [...new Set(items)].slice(0, 30) }; });
      await p.screenshot({ path: `${OUT}/R1-${label}-open-390.png` });
      out.runs[`${label}@390`] = r1; await ctx.close(); }
    { const { ctx, p } = await boot(b, [1194, 834], ev);
      const r2 = await p.evaluate(() => ({
        side: [...document.querySelectorAll('[data-shell-side] [data-side-section]')].map((e) => ({ key: e.getAttribute('data-side-section'), text: e.innerText.replace(/\s+/g, ' ').trim() })),
        ribbon: [...document.querySelectorAll('.eprog')].slice(0, 1).map((e) => ({ text: e.innerText.replace(/\s+/g, ' ').trim(),
          segs: [...e.querySelectorAll('.eprog-seg, [class*="seg"]')].map((s) => ({ cls: String(s.className), label: s.getAttribute('aria-label') || s.getAttribute('title') || s.innerText.trim() })) })) }));
      await p.screenshot({ path: `${OUT}/R2-${label}-1194.png` });
      out.runs[`${label}@1194`] = r2; await ctx.close(); }
  }
  // R3 upright iPad (portrait): the ribbon's text (open parts' reasons under their labels, after #505) and whether the
  // fold control ("What's counted" / the ribbon's toggle) sits above the bottom bar (its bottom ≤ the bar's top).
  for (const [label, ev] of [['crab', 'my-crab-feast'], ['dest', DEST]]) for (const [w, h] of [[834, 1194], [768, 1024]]) {
    const { ctx, p } = await boot(b, [w, h], ev);
    const r3 = await p.evaluate(() => {
      const R = (e) => { if (!e) return null; const q = e.getBoundingClientRect(); return { top: Math.round(q.top), bottom: Math.round(q.bottom), left: Math.round(q.left), right: Math.round(q.right) }; };
      const rib = document.querySelector('[data-tt-ribbon]'); const partsBar = rib && rib.querySelector('.tt-parts');
      const parts = rib ? [...rib.querySelectorAll('.tt-part')].map((x) => ({ state: (String(x.className).match(/is-(open|done|now)/) || [])[1] || null, text: x.innerText.replace(/\s+/g, ' ').trim(), ...R(x) })) : [];
      const fold = rib && (rib.querySelector('[data-tt-ribbon-foot] [aria-expanded]') || rib.querySelector('.tt-rib-count'));
      const fixedBars = [...document.querySelectorAll('body *')].filter((e) => { const cs = getComputedStyle(e); const q = e.getBoundingClientRect(); return (cs.position === 'fixed' || cs.position === 'sticky') && q.height > 20 && q.width > innerWidth / 2; }).map((e) => ({ cls: String(e.className).slice(0, 40), ...R(e) }));
      const fr = R(fold), pb = R(partsBar);
      return { ribbon: rib ? rib.innerText.replace(/\s+/g, ' ').trim().slice(0, 700) : null, partsBar: pb, parts,
        fold: fold ? { text: fold.innerText.replace(/\s+/g, ' ').trim().slice(0, 80), expanded: fold.getAttribute('aria-expanded'), ...fr } : null,
        foldBelowPartsBar: fr && pb ? fr.top >= pb.bottom - 0.5 : null, fixedBars, overlapsFixed: fr ? fixedBars.some((f) => fr.top < f.bottom && fr.bottom > f.top) : null }; });
    await p.screenshot({ path: `${OUT}/R3-${label}-${w}x${h}.png` });
    out.runs[`${label}@${w}x${h}`] = r3; await ctx.close();
  }
  await b.close(); fs.writeFileSync(`${OUT}/record.json`, JSON.stringify(out, null, 1));
  for (const [k, v] of Object.entries(out.runs)) console.log(k, JSON.stringify(v).slice(0, 900));
  console.log('errs', out.errs.length, 'sends', out.sends, JSON.stringify(out.writes));
})();
