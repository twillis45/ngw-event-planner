// Shared harness for the owner-notes checks (12/5): signed out, fresh local E2E_TEST_ plan, every non-GET aborted
// (Sentry listed), share/clipboard/window.open stubbed, sms:/mailto:/tel: taps caught. Nothing is sent.
const { chromium } = require('playwright'); const fs = require('fs');
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const PLAN = () => JSON.parse(fs.readFileSync(__dirname + '/plan.json', 'utf8'));
const state = { errs: [], sends: 0, writes: {} };
async function open({ w = 1194, h = 834, theme = 'dark', ev = PLAN(), q = '' } = {}) {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: theme, timezoneId: 'America/New_York', hasTouch: w < 600 }); const p = await ctx.newPage();
  p.on('pageerror', (e) => state.errs.push(`${theme} ${w}: ` + e.message.slice(0, 140)));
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
  return { b, ctx, p };
}
async function section(p, key) { const tab = p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true });
  if (await tab.isVisible().catch(() => false)) { await tab.click(); await p.waitForTimeout(500); await p.locator(`[data-your-plan] [data-yp-section="${key}"]`).first().click({ timeout: 10000 }); }
  else await p.locator(`[data-shell-side] [data-side-section="${key}"]`).first().click({ timeout: 10000 });
  await p.waitForTimeout(1200); }
const build = (p) => p.evaluate(() => (document.querySelector('meta[name="ngw-build"]') || {}).content);
module.exports = { open, section, state, PLAN, build };
