// #510 (Costco prices each line from its own written price; v2026.12.06.6) RECORDER, read-only on hostv2, signed out
// (every non-GET aborted; Sentry / Turnstile listed, not counted). Made-up local plans, one per event type, 15 guests,
// sourcing "costco" (and one grocery control, the Cookout). At 1194 (dark). Records, for BEFORE→AFTER comparison:
//  the Food page's money line (hero) and every row on it: How it's sourced + each group (Food / Drinks / Dessert / Supplies,
//  with its dollar range). Per-item prices are not drawn as dollar text in the sheet, so groups are the finest live unit.
// Expected after #510 (its What's New, 15 guests): Holiday Party ≈ +$85, Dinner Party ≈ +$63, Anniversary ≈ +$63,
// Watch Party ≈ +$48, The Cookout ≈ −$3; Sunday Dinner's chicken exactly its own price; grocery control unchanged.
// Usage: node livecheck/b510.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b510';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const plan = (type, sourcing) => ({ id: 'e2e-test-costco-' + type.toLowerCase().replace(/\W+/g, '-') + '-' + sourcing, name: 'E2E_TEST_ ' + type, type, createdAt: '2026-11-20',
  date: dateIn(40), guestMode: 'count', guestEstimate: 15, guestCount: 15, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 3000,
  venueZip: '20707', sourcing });
const PLANS = [...['Holiday Party', 'Dinner Party', 'Anniversary', 'Watch Party', 'The Cookout', 'Sunday Dinner'].map((t) => plan(t, 'costco')), plan('The Cookout', 'grocery')];
const out = { errs: [], sends: 0, writes: {}, runs: {} };
const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();

async function boot(b, ev) {
  const ctx = await b.newContext({ viewport: { width: 1194, height: 834 }, colorScheme: 'dark', timezoneId: 'America/New_York' }); const p = await ctx.newPage();
  p.on('pageerror', (e) => out.errs.push(`${ev.type} pageerror: ` + String(e.message).slice(0, 160)));
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { const k = q.method() + ' ' + u.host; out.writes[k] = (out.writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) out.sends++; return r.abort(); }
    return r.continue(); });
  await p.addInitScript((e) => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
  await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(1200);
  await p.locator('[data-shell-side] [data-side-section="food"]').first().click({ timeout: 10000 }).catch(() => {});
  await p.waitForTimeout(1200);
  return { ctx, p };
}

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const ev of PLANS) {
    const key = `${ev.type} / ${ev.sourcing}`; const r = { err: null };
    const { ctx, p } = await boot(b, ev);
    try {
      // Some types first ask "How is the food happening?": answer host-cooked (in this test browser only), as the Costco
      // list is the host's own shopping; the answer is recorded.
      const groupRow = p.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first();
      await Promise.race([groupRow.waitFor({ timeout: 20000 }), p.getByText('How is the food happening?').waitFor({ timeout: 20000 })]).catch(() => {});
      if (await p.getByText('How is the food happening?').isVisible().catch(() => false)) {
        const kit = p.locator('[data-parts-kit="food"]'); const hc = kit.getByRole('button', { name: /host-cooked|cook it|cooked at home/i }).first();
        const opt = (await hc.count()) ? hc : kit.getByRole('button', { name: /^Go with/ }).first();
        r.approach = flat(await opt.innerText({ timeout: 5000 }).catch(() => null)) || null;
        await opt.click({ timeout: 5000 }); await p.waitForTimeout(1200);
      }
      await groupRow.waitFor({ timeout: 20000 });
      await p.waitForTimeout(800);
      Object.assign(r, await p.evaluate(() => { const k = document.querySelector('[data-parts-kit="food"]'); const h = k && k.querySelector('[data-part-hero]');
        const rows = [...k.querySelectorAll('[data-part-rows] [data-row]')].map((e) => e.closest('[data-part-rows]').getAttribute('data-part-rows') + ' | ' + e.innerText.replace(/\s+/g, ' ').trim());
        return { hero: h ? h.innerText.replace(/\s+/g, ' ').trim() : null, rows, pageDollars: (k.innerText.match(/\$[\d,]+(?:–\$[\d,]+)?/g) || []).slice(0, 10) }; }));
      await p.screenshot({ path: `${OUT}/food-${ev.type.replace(/\W+/g, '-')}-${ev.sourcing}.jpg`, type: 'jpeg', quality: 70 });
    } catch (e) { r.err = String(e.message).split('\n')[0].slice(0, 160); }
    out.runs[key] = r; console.log(key, JSON.stringify({ approach: r.approach, hero: r.hero, rows: r.rows, err: r.err }).slice(0, 500));
    await ctx.close();
  }
  await b.close(); fs.writeFileSync(`${OUT}/record.json`, JSON.stringify(out, null, 1));
  console.log('errs', out.errs.length, 'sends', out.sends, JSON.stringify(out.writes));
})();
