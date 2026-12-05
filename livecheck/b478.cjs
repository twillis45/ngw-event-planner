// #478 (phone-landscape-shell, v2026.12.04.15) live check, read-only on hostv2: every non-GET aborted (Sentry / Turnstile
// listed, not counted), analytics answered here. Plan: an E2E_TEST_ dinner, local only. A phone on its side, as a phone
// (isMobile + touch), at 860x430, 932x430, 740x360 and 667x375:
//  1 the new shell's side list shows (data-shell-side visible, its part rows listed), no phone tab bar, no sideways scroll
//  2 every side-list row with a page carries a status, and "Your plan · N of M handled" counts them
//  3 turning: open Guests upright (390x844), turn to 844x390 and back: the same page is open after each turn
//  4 a notch on the left (safe-area inset 59px): no side-list label or icon sits under it
//  E 0 console / page errors; 0 app sends. Info: targets under 44px on the sideways screen.
// Usage: node livecheck/b478.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b478';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const SIDEWAYS = [[860, 430], [932, 430], [740, 360], [667, 375]];
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const EV = { id: 'e2e-test-side-phone', name: 'E2E_TEST_ Lantern supper', type: 'Dinner party', createdAt: '2026-11-20', date: dateIn(30),
  startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA', vendors: [], budget: [], timeline: [],
  guestMode: 'list', guests: [{ id: 'g1', name: 'Casey Test', email: 'casey.test@example.com' }] };
const rows = []; let bad = 0; const allErrs = []; let sends = 0; const writes = {};
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };

async function boot(b, w, h, q = '') {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, colorScheme: 'dark', timezoneId: 'America/New_York' }); const p = await ctx.newPage();
  p.on('pageerror', (e) => allErrs.push(`${w}x${h} pageerror: ` + String(e.message).slice(0, 160)));
  await p.route('**/*', (r) => { const q2 = r.request(); const u = new URL(q2.url());
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (!['GET', 'HEAD', 'OPTIONS'].includes(q2.method())) { const k = q2.method() + ' ' + u.host; writes[k] = (writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) sends++; return r.abort(); }
    return r.continue(); });
  await p.addInitScript((e) => { try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
  await p.goto(BASE + '?noanalytics=1&elegant=1' + q, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(1500);
  return { ctx, p };
}
const title = (p) => p.locator('.sheet #sheet-title, [data-parts-kit]:not([data-under]) h1.lt, [data-guests-kit] h1.lt, .shell-pane-t').last().innerText().then((t) => t.trim()).catch(() => null);

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const [w, h] of SIDEWAYS) {
    const at = `@${w}x${h}`; const { ctx, p } = await boot(b, w, h);
    const side = await p.locator('[data-shell-side]').first().isVisible().catch(() => false);
    const tabs = await p.locator('[data-shell-tabs]').first().isVisible().catch(() => false);
    const parts = await p.locator('[data-shell-side] [data-side-section]').count();
    const sideways = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    await p.screenshot({ path: `${OUT}/sideways-${w}x${h}.jpg`, type: 'jpeg', quality: 70 });
    rec(`1 side list on a sideways phone ${at}`, side && !tabs && parts > 3 && !sideways, { sideList: side, tabBar: tabs, partRows: parts, sidewaysScroll: sideways });
    const st = await p.locator('[data-shell-side] [data-shell-row]').evaluateAll((els) => els.map((el) => { const t = el.querySelector('[data-yp-state]'); return t ? t.getAttribute('data-yp-state') : null; }));
    const shown = st.filter(Boolean); const d = shown.filter((s) => s === 'done').length; const want = d === shown.length ? `All ${shown.length} handled` : `${d} of ${shown.length} handled`;
    const line = ((await p.locator('[data-side-prog]').first().textContent().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
    rec(`2 statuses + handled line ${at}`, shown.length > 4 && line.includes(want), { line, want });
    const small = await p.evaluate(() => [...document.querySelectorAll('button, a[href], [role="button"], input, select, textarea')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.top < innerHeight && r.bottom > 0 && (r.width < 44 || r.height < 44); }).map((e) => (e.getAttribute('aria-label') || e.innerText || e.tagName).trim().slice(0, 30)));
    rows.push({ k: `info small targets ${at}`, ok: true, small: small.slice(0, 12), n: small.length });
    // 4 notch on the left
    const cdp = await ctx.newCDPSession(p); let notch = null;
    try { await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { left: 59, right: 0, top: 0, bottom: 21 } }); await p.waitForTimeout(800);
      notch = await p.evaluate(() => [...document.querySelectorAll('[data-shell-side] .srail-l, [data-shell-side] .srail-i, [data-shell-side] .yp-st')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.top < innerHeight; }).filter((e) => e.getBoundingClientRect().left < 58.5).map((e) => (e.closest('button') || e).textContent.trim().slice(0, 24) + ' at ' + Math.round(e.getBoundingClientRect().left)));
      await p.screenshot({ path: `${OUT}/notch-left-${w}x${h}.jpg`, type: 'jpeg', quality: 60 });
    } catch (e) { notch = ['ERR ' + String(e.message).slice(0, 80)]; }
    rec(`4 notch clear ${at}`, Array.isArray(notch) && notch.length === 0, { underNotch: notch });
    await ctx.close();
  }
  // 3 turning keeps the page
  { const { ctx, p } = await boot(b, 390, 844); const tab = p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true });
    await tab.click({ timeout: 8000 }).catch(() => {}); await p.waitForTimeout(500); await p.locator('[data-your-plan] [data-yp-section="guests"]').first().click({ timeout: 8000 }).catch(() => {}); await p.waitForTimeout(1200);
    const t0 = await title(p); const gk0 = await p.locator('[data-guests-kit]').last().getAttribute('data-guests-kit').catch(() => null);
    await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(1500); const t1 = await title(p); const gk1 = await p.locator('[data-guests-kit]').last().getAttribute('data-guests-kit').catch(() => null);
    const side1 = await p.locator('[data-shell-side]').first().isVisible().catch(() => false);
    await p.screenshot({ path: `${OUT}/turned-guests-844x390.jpg`, type: 'jpeg', quality: 70 });
    await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(1500); const t2 = await title(p); const gk2 = await p.locator('[data-guests-kit]').last().getAttribute('data-guests-kit').catch(() => null);
    rec('3 turning keeps the page (Guests)', !!gk0 && gk0 === gk1 && gk1 === gk2 && side1, { upright: [t0, gk0], sideways: [t1, gk1, side1 ? 'side list' : 'no side list'], back: [t2, gk2] });
    await ctx.close(); }
  rec('E errors + sends', allErrs.length === 0 && sends === 0, { errs: allErrs.slice(0, 8), sends, abortedWrites: writes });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
