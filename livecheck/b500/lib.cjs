// b500 harness (adapted from owner-1205/lib.cjs): signed out, local E2E_TEST_ plan seeded into localStorage,
// every non-GET/HEAD/OPTIONS aborted (Sentry/Turnstile listed, not counted as sends), share/clipboard/open stubbed,
// sms:/mailto:/tel: taps caught in capture phase. Nothing is sent.
const { chromium } = require('playwright');
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const state = { errs: [], sends: 0, writes: {}, caught: [] };
async function launch() { return chromium.launch(); }
async function open(b, { w = 1194, h = 834, theme = 'dark', ev, q = '' } = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: theme, timezoneId: 'America/New_York', hasTouch: w < 600 }); const p = await ctx.newPage();
  p.setDefaultTimeout(9000);
  p.on('pageerror', (e) => state.errs.push(`${theme} ${w} ${ev && ev.id}: ` + e.message.slice(0, 160)));
  await p.route('**/*', (r) => { const rq = r.request(); const u = new URL(rq.url());
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (!['GET', 'HEAD', 'OPTIONS'].includes(rq.method())) { const k = rq.method() + ' ' + u.host; state.writes[k] = (state.writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) state.sends++; return r.abort(); }
    return r.continue(); });
  await p.addInitScript(([e, th]) => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    window.__caught = []; window.addEventListener('click', (x) => { const a = x.target && x.target.closest && x.target.closest('a[href^="sms:"], a[href^="mailto:"], a[href^="tel:"]'); if (a) { x.preventDefault(); window.__caught.push(a.getAttribute('href')); } }, true);
    try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', th);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [ev, theme]);
  await p.goto(BASE + '?noanalytics=1&elegant=1' + q, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(1500);
  return { ctx, p };
}
async function section(p, key) { if (await p.locator('.sheet').count()) { await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
  const backBtn = p.locator('button[aria-label="Back to Your plan"]:visible').first();
  if (await backBtn.isVisible().catch(() => false)) { await backBtn.click().catch(() => {}); await p.waitForTimeout(700); }
  const tab = p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }); const side = p.locator('[data-shell-side] [data-side-section]').first();
  for (let i = 0; i < 4 && !(await tab.isVisible().catch(() => false)) && !(await side.isVisible().catch(() => false)); i++) {
    const back = p.locator('[data-parts-kit]:visible button[aria-label^="Back"], [data-parts-kit]:visible button:has-text("Your plan")').first();
    if (await back.isVisible().catch(() => false)) await back.click().catch(() => {}); else await p.keyboard.press('Escape'); await p.waitForTimeout(500); }
  if (await tab.isVisible().catch(() => false)) { if (!(await p.locator('[data-your-plan] [data-yp-section]:visible').count())) { await tab.click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(500); } await p.locator(`[data-your-plan] [data-yp-section="${key}"]`).first().click({ timeout: 10000 }); }
  else await p.locator(`[data-shell-side] [data-side-section="${key}"]`).first().click({ timeout: 10000 });
  await p.waitForTimeout(1400); }
async function partMore(p, part, label) { const kit = p.locator(`[data-parts-kit="${part}"]:not([data-under])`).first();
  await kit.getByRole('button', { name: 'More', exact: true }).first().click({ timeout: 8000 }); await p.waitForTimeout(400);
  const m = p.locator(`[data-more="${part}"]`).last(); const ev = m.locator('[data-row="everything"]'); const row = (await ev.count()) ? ev.first() : m.getByText(label, { exact: false }).first(); await row.click({ timeout: 8000 }); await p.waitForTimeout(1400); }
const build = (p) => p.evaluate(() => (document.querySelector('meta[name="ngw-build"]') || {}).content);
const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const money = (s) => (String(s || '').match(/-?\$[\d,]+(?:\.\d\d)?/g) || []);
module.exports = { launch, open, section, partMore, state, build, flat, money, BASE };
