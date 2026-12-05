// #495 (long name clears the bar + Search in the small title, v2026.12.05.13) live check, read-only on hostv2, signed out
// (every non-GET aborted; Sentry / Turnstile listed, not counted). E2E_TEST_ plans, local only. Probes from the specs
// nothingRestsUnderTheBottomBar (FIT) and thePhoneHasOneSearchButton. At 390x844 (dark, touch):
//  L1 the budget question with a 3-line name opens clear of the bar: lowest answer bottom ≤ bar top, OR (block taller than
//     the room) the page rests unscrolled with the small title hidden; no line straddles the small title
//  L2 the small title is on (44px) and holds Search: in [data-shell-ctitle][data-on], right edge 370, inside the bar, glyph
//     only (transparent fill), its centre hits the button, nothing under it; tapping it opens Search
//  L3 signed out (the sign-in row up): scrolled to the top on each tab, the Search button sits at ONE y on all four tabs
//     (closes the .9 nit: 25 vs 20), and the sign-in row is whole where it shows
// At 1194: L4 0 phone buttons; the sidebar Search row is there.
//  E 0 page errors, 0 app sends
// Usage: node livecheck/b495.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b495';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const LONG = { id: 'e2e-test-bar-budget', name: 'E2E_TEST_ Game Night at Lee’s with the whole extended family and friends', type: 'Game Night', createdAt: '2026-11-01',
  date: dateIn(20), startTime: '19:00', venue: 'Home', venueKind: 'home', guestMode: 'count', guestEstimate: 10, guestCountSource: 'host', budget: [], vendors: [], guests: [], timeline: [] };
const ASK = { ...LONG, id: 'cust-e2e-test-bar-ask', rsvpCode: 'e2e-test-bar-ask-code', createdAt: '2026-10-01T10:00:00.000Z' };
const TABS = ['next', 'plan', 'day', 'after'];
const rows = []; let bad = 0; const allErrs = []; let sends = 0; const writes = {};
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };

const PROBES = () => {
  window.__inPage = (el, sc) => { if (!el.getClientRects().length) return false; const r = el.getBoundingClientRect(); if (r.height <= 0 || r.width <= 0) return false;
    let top = r.top, bottom = r.bottom, left = r.left, right = r.right;
    for (let a = el.parentElement; a && a !== sc; a = a.parentElement) { const cs = getComputedStyle(a); if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
      const c = a.getBoundingClientRect(); top = Math.max(top, c.top); bottom = Math.min(bottom, c.bottom); left = Math.max(left, c.left); right = Math.min(right, c.right);
      if (bottom - top < 1 || right - left < 1) return false; } return true; };
  window.__bars = () => [...document.querySelectorAll('body *')].filter((el) => { if (!el.getClientRects().length) return false; const r = el.getBoundingClientRect();
    if (r.height <= 0 || r.bottom < innerHeight - 2 || r.top < innerHeight / 2 || r.width < innerWidth / 2) return false;
    if (el.matches('[data-shell-cta], [data-shell-tabs]')) return true; const cs = getComputedStyle(el);
    return (cs.position === 'fixed' || cs.position === 'sticky' || cs.position === 'absolute') && cs.bottom !== 'auto'; });
  window.__barTop = (sc) => { const tops = window.__bars().map((b) => b.getBoundingClientRect().top); if (sc) tops.push(sc.getBoundingClientRect().bottom); return Math.round(Math.min(innerHeight, ...tops)); };
};
const FIT = () => { const sc = document.querySelector('.app'); const box = sc.getBoundingClientRect();
  const center = document.querySelector('.hero.elegant .escreen.on > .ecenter'); const ask = center && center.querySelector('.ask');
  const line = ask && ([...center.children].find((el) => el.contains(ask)) || ask); const bars = window.__bars(); const barTop = window.__barTop(sc);
  const cs = center ? [...center.querySelectorAll('button, a[href], input, select, textarea, [role="button"]')].filter((el) => !bars.some((b) => b.contains(el)) && window.__inPage(el, sc)) : [];
  const low = cs.map((el) => ({ text: (el.textContent || '').trim().slice(0, 40), bottom: Math.round(el.getBoundingClientRect().bottom) })).sort((a, b) => b.bottom - a.bottom)[0] || null;
  const ct = document.querySelector('[data-shell-ctitle]'); const shown = !!ct && ct.hasAttribute('data-on'); const ctBottom = shown ? ct.getBoundingClientRect().bottom : box.top;
  const straddle = shown ? [...sc.querySelectorAll('[data-keep-ask], [data-tt-head] > *, [data-pp-prog], .escreen.on > .ecenter > *, .hero.elegant button')]
    .filter((el) => { const r = el.getBoundingClientRect(); return r.height > 0 && r.top < ctBottom - 0.5 && r.bottom > ctBottom + 0.5; }).map((el) => String(el.className || el.tagName).slice(0, 30)) : [];
  return { barTop, low, scrollTop: Math.round(sc.scrollTop), shown, ctH: ct ? Math.round(ct.getBoundingClientRect().height) : null, straddle,
    block: low && line ? Math.round(low.bottom - line.getBoundingClientRect().top) : 0, room: Math.round(barTop - box.top) }; };
const UNDER = () => { const b = document.querySelector('[data-phone-search]'); const r = b.getBoundingClientRect();
  const bar = document.querySelector('[data-shell-ctitle][data-on]'); const bcs = bar && getComputedStyle(bar);
  const opaque = !!bar && bcs.opacity === '1' && !/rgba\(.*,\s*0(\.\d+)?\)$/.test(bcs.backgroundColor) && bcs.backgroundColor !== 'transparent'; const cover = opaque ? bar.getBoundingClientRect() : null;
  const out = [];
  for (const el of document.querySelectorAll('#app *, [data-shell-ctitle][data-on] *')) { if (el === b || b.contains(el) || el.contains(b)) continue; const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || cs.display === 'contents') continue; const q = el.getBoundingClientRect(); if (!q.width || !q.height) continue;
    if (q.x < r.x + r.width && q.x + q.width > r.x && q.y < r.y + r.height && q.y + q.height > r.y) {
      const behind = cover && !bar.contains(el) && Math.max(q.x, r.x) >= cover.left - 0.5 && Math.min(q.right, r.right) <= cover.right + 0.5 && Math.max(q.y, r.y) >= cover.top - 0.5 && Math.min(q.bottom, r.bottom) <= cover.bottom + 0.5;
      if (!behind) out.push(el.tagName.toLowerCase() + '.' + String(el.className).split(' ')[0]); } }
  const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { out: out.slice(0, 6), hitIsButton: !!hit && (hit === b || b.contains(hit)) }; };

async function boot(b, [w, h], ev) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York', hasTouch: w < 600, isMobile: w < 600 }); const p = await ctx.newPage();
  p.on('pageerror', (e) => allErrs.push(`${w} pageerror: ` + String(e.message).slice(0, 160)));
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { const k = q.method() + ' ' + u.host; writes[k] = (writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) sends++; return r.abort(); }
    return r.continue(); });
  await p.addInitScript((e) => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
  await p.addInitScript(PROBES);
  await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(1200);
  await p.waitForFunction(() => { const sc = document.querySelector('.app'); if (!sc) return true; const now = performance.now();
    if (window.__restY !== sc.scrollTop) { window.__restY = sc.scrollTop; window.__restAt = now; return false; } return now - window.__restAt > 400; }, null, { timeout: 8000, polling: 100 }).catch(() => {});
  return { ctx, p };
}
const toTop = async (p) => { await p.evaluate(() => { const a = document.getElementById('app'); if (a) a.scrollTo({ top: 0 }); }); await p.waitForTimeout(500); };

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  { const { ctx, p } = await boot(b, [390, 844], LONG);
    const m = await p.evaluate(FIT); await p.screenshot({ path: `${OUT}/rest-long-390.jpg`, type: 'jpeg', quality: 70 });
    const clear = m.low && m.low.bottom <= m.barTop; const rests = m.block > m.room && m.scrollTop === 0 && !m.shown;
    rec('L1 long name opens clear of the bar @390', !!m.low && (clear || rests) && m.straddle.length === 0, m);
    const g = await p.evaluate(() => { const bt = document.querySelector('[data-phone-search]'); const bar = document.querySelector('[data-shell-ctitle][data-on]'); if (!bt || !bar) return { btn: !!bt, bar: !!bar };
      const r = bt.getBoundingClientRect(); const q = bar.getBoundingClientRect(); return { inBar: bar.contains(bt), left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom), barTop: Math.round(q.top), barBottom: Math.round(q.bottom), barH: Math.round(q.height), bg: getComputedStyle(bt).backgroundColor }; });
    const u = g.inBar ? await p.evaluate(UNDER) : null; let opens = false;
    if (g.inBar) { await p.locator('[data-phone-search]').first().click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(500); opens = await p.getByRole('dialog', { name: 'Search' }).isVisible().catch(() => false); await p.screenshot({ path: `${OUT}/search-open-390.jpg`, type: 'jpeg', quality: 70 }); }
    rec('L2 small title on, Search glyph-only in it, opens Search @390', !!g.inBar && g.barH === 44 && g.right === 370 && g.top >= g.barTop && g.bottom <= g.barBottom && g.bg === 'rgba(0, 0, 0, 0)' && u && u.out.length === 0 && u.hitIsButton && opens, { ...g, under: u, opens });
    await ctx.close(); }
  { const { ctx, p } = await boot(b, [390, 844], ASK); await p.locator('[data-keep-ask]').waitFor({ timeout: 20000 }).catch(() => {}); await p.waitForTimeout(600);
    const ys = {}; const asks = {};
    for (const id of TABS) { await p.locator(`[data-shell-tab="${id}"]`).click({ timeout: 8000 }).catch(() => {}); await p.waitForTimeout(700); await toTop(p);
      const s = await p.evaluate(() => { const bt = document.querySelector('[data-phone-search]'); const a = document.querySelector('[data-keep-ask]');
        const ab = a && a.getClientRects().length ? a.getBoundingClientRect() : null; const t = a && a.querySelector('.keep-ask-t');
        return { y: bt ? Math.round(bt.getBoundingClientRect().top * 10) / 10 : null, ask: ab ? { top: Math.round(ab.top), h: Math.round(ab.height), cut: !!t && t.scrollWidth > t.clientWidth + 1 } : null }; });
      ys[id] = s.y; asks[id] = s.ask; await p.screenshot({ path: `${OUT}/signed-out-${id}-390.jpg`, type: 'jpeg', quality: 70 }); }
    const vals = Object.values(ys); const one = vals.every((y) => y !== null && Math.abs(y - vals[0]) < 1);
    const whole = Object.values(asks).every((a) => !a || (a.top >= 0 && !a.cut));
    rec('L3 signed out: Search at one y on all four tabs; sign-in row whole @390', one && whole, { ys, asks });
    await ctx.close(); }
  { const { ctx, p } = await boot(b, [1194, 834], LONG);
    const phone = await p.locator('[data-phone-search]').count(); const side = await p.locator('[data-shell-side] [data-shell-search]').isVisible().catch(() => false);
    await p.screenshot({ path: `${OUT}/ipad-1194.jpg`, type: 'jpeg', quality: 70 });
    rec('L4 iPad: 0 phone buttons, sidebar Search @1194', phone === 0 && side, { phoneButtons: phone, sidebarSearch: side });
    await ctx.close(); }
  rec('E errors + sends', allErrs.length === 0 && sends === 0, { errs: allErrs.slice(0, 8), sends, abortedWrites: writes });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
