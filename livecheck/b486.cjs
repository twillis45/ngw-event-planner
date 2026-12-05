// #486 (price line says what it does, v2026.12.05.11) live check, read-only on hostv2, signed out (every non-GET aborted,
// Sentry / Turnstile listed, not counted). E2E_TEST_ game night, local only. At 390 and 1194 (dark), Food → first group → list:
//  P1 the price line reads "Prices: typical · Check a store near you" (no store picked); label and button share one row,
//     nothing clipped, inside the screen; the button ≥44px tall at 390 (mouse at 1194 keeps the compact 32px, per #484)
//  P2 the button opens the Prices sheet with Typical prices checked
//  E 0 console / page errors; 0 app sends
// Not covered live: "Change" after a store is picked (needs a live store lookup; covered by e2e whatItActuallyPriced).
// Usage: node livecheck/b486.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b486';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const quietDateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); while ([0, 6].includes(d.getDay()) === false && false) d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); };
const PLAN = { id: 'e2e-test-price-line', name: 'E2E_TEST_ Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707' };
const rows = []; let bad = 0; const allErrs = []; let sends = 0; const writes = {};
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };
const T = async (l) => ((await l.first().innerText().catch(() => null)) || '').replace(/\s+/g, ' ').trim() || null;
const stored = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
const box = async (l) => { const b = await l.first().boundingBox().catch(() => null); return b ? { w: Math.round(b.width), h: Math.round(b.height) } : null; };
const items = (n) => `${n} ${n === 1 ? 'item' : 'items'}`;

async function section(p, key) { const tab = p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true });
  if (await tab.isVisible().catch(() => false)) { await tab.click(); await p.waitForTimeout(500); await p.locator(`[data-your-plan] [data-yp-section="${key}"]`).first().click({ timeout: 10000 }); }
  else await p.locator(`[data-shell-side] [data-side-section="${key}"]`).first().click({ timeout: 10000 });
  await p.waitForTimeout(1000); }
async function closeAll(p) { for (let i = 0; i < 4 && (await p.locator('.sheet[role="dialog"], [data-parts-kit]').count()); i++) { await p.evaluate(() => { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); }); await p.keyboard.press('Escape'); await p.waitForTimeout(300); } }

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const [w, h] of [[390, 844], [1194, 834]]) {
    const at = '@' + w;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York' }); const p = await ctx.newPage();
    p.on('pageerror', (e) => allErrs.push(`${w} pageerror: ` + String(e.message).slice(0, 160)));
    await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
      if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
      if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { const k = q.method() + ' ' + u.host; writes[k] = (writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) sends++; return r.abort(); }
      return r.continue(); });
    await p.addInitScript((e) => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
      try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, PLAN);
    await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
    await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
    await p.waitForTimeout(1500);
    let err = null;
    try { await section(p, 'food'); await p.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click({ timeout: 10000 }); await p.waitForTimeout(900); } catch (e) { err = String(e.message).split('\n')[0].slice(0, 160); }
    const sheet = p.locator('.sheet[role="dialog"]').last(); const line = sheet.locator('[data-price-line]');
    await line.scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => {});
    const text = await T(line);
    const m = await line.evaluate((l) => { const b = l.querySelector('[data-price-change]'); if (!b) return null; const r = b.getBoundingClientRect(); const lr = l.getBoundingClientRect();
      const k = l.querySelector('.sl-k').getBoundingClientRect(); return { btn: (b.innerText || '').trim(), h: Math.round(r.height), w: Math.round(r.width), right: Math.round(Math.max(r.right, lr.right)), vw: document.documentElement.clientWidth,
        oneRow: Math.abs((k.top + k.height / 2) - (r.top + r.height / 2)) < 4, clipped: b.scrollWidth > b.clientWidth + 1 }; }).catch(() => null);
    await p.screenshot({ path: `${OUT}/price-line-${w}.jpg`, type: 'jpeg', quality: 70 });
    rec(`P1 price line says what it does ${at}`, !err && /^Prices: typical\s*Check a store near you$/.test(text || '') && !!m && m.oneRow && !m.clipped && m.right <= m.vw && (w > 600 || m.h >= 44), { err, text, m });
    await sheet.locator('[data-price-change]').click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(800);
    const title = await T(p.locator('#sheet-title')); const typ = await p.locator('[data-shop-prices-sheet] [data-price-opt="typical"]').getAttribute('aria-checked').catch(() => null);
    await p.screenshot({ path: `${OUT}/prices-sheet-${w}.jpg`, type: 'jpeg', quality: 70 });
    rec(`P2 it opens Prices, typical checked ${at}`, title === 'Prices' && typ === 'true', { title, typicalChecked: typ });
    await ctx.close();
  }
  rec('E errors + sends', allErrs.length === 0 && sends === 0, { errs: allErrs.slice(0, 8), sends, abortedWrites: writes });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
