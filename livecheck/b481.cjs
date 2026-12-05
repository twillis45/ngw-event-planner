// #481 (settled() names why the app didn't start; data-app-failed) live smoke check, read-only on hostv2, signed out.
// No visible change, no What's New entry. At 390 and 1194: the app boots to the plan (E2E_TEST_ plan visible, tabs/sidebar
// present), no [data-app-failed] on the page, 0 console / page errors, 0 app sends.
// Usage: node livecheck/b481.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b481';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const d = new Date(); d.setDate(d.getDate() + 20);
const EV = { id: 'e2e-test-smoke', name: 'E2E_TEST_ Smoke supper', type: 'Dinner Party', createdAt: '2026-11-20', date: d.toISOString().slice(0, 10), guestMode: 'count', guestEstimate: 8, guestCountSource: 'host', vendors: [], budget: [], timeline: [], guests: [] };
const rows = []; let bad = 0; const errs = []; let sends = 0; const writes = {};
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };
(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const [w, h] of [[390, 844], [1194, 834]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark' }); const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(`${w} pageerror: ` + String(e.message).slice(0, 160)));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource: net::ERR_FAILED/.test(m.text())) /* our own aborted writes log ERR_FAILED */ errs.push(`${w} console: ` + m.text().slice(0, 160)); });
    await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
      if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
      if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { const k = q.method() + ' ' + u.host; writes[k] = (writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) sends++; return r.abort(); }
      return r.continue(); });
    await p.addInitScript((e) => { try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-analytics-notice-seen', '1');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
    await p.goto(BASE + '?noanalytics=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
    await p.waitForTimeout(3000);
    const s = await p.evaluate(() => ({ build: (document.querySelector('meta[name="ngw-build"]') || {}).content, failed: document.querySelectorAll('[data-app-failed]').length,
      name: document.body.innerText.includes('E2E_TEST_ Smoke supper'), shell: !!document.querySelector('[data-shell-tabs], [data-shell-side]') }));
    await p.screenshot({ path: `${OUT}/boot-${w}.jpg`, type: 'jpeg', quality: 60 });
    rec(`boots @${w}`, s.failed === 0 && s.name && s.shell, s);
    await ctx.close();
  }
  rec('E errors + sends', errs.length === 0 && sends === 0, { errs: errs.slice(0, 8), sends, abortedWrites: writes });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
