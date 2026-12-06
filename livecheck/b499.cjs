// #499 (the whole invite shows while you design it; v2026.12.06.5) live check, read-only on hostv2, signed out (every
// non-GET aborted; Sentry / Turnstile listed, not counted). Mirrors hostv2/e2e/theWholeInviteShowsWhileYouDesign with a
// made-up local plan ("E2E_TEST_ Supper", example contacts only). Opens Your invite via ?open=invite, then its Design row.
//  W1 at 390x844, 375x667, 1194x834, 834x1194 in light and dark: the guest's card (.inv2-sheet in the preview frame) is
//     ≥99% on screen and inside the window as the page opens; the page's h1 reads "Design your invite"
//  W2 (light, each size) Next look ×2: card still whole, page not scrolled, "Use this look" on screen, card ≥150px wide
//     (iPad portrait: full height ≥ 2× width); then Layout → At a glance: card still whole, inside the window
//  E 0 page errors, 0 app sends
// Usage: node livecheck/b499.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b499';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const EV = { id: 'e2e-test-whole-invite', name: 'E2E_TEST_ Supper', type: 'Dinner Party', createdAt: '2026-11-20', date: dateIn(20), startTime: '18:00', startTimeSource: 'host',
  venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA', guestMode: 'list', guestEstimate: 8, guestCountSource: 'host',
  rsvpCode: 'e2e-test-whole-invite-0001', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(10),
  hostName: 'Dana Example', hostContact: '(555) 010-2299', deckLine: 'Come hungry, leave happy', vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Sam Example', email: 'sam@example.com' }] };
const SIZES = [[390, 844], [375, 667], [1194, 834], [834, 1194]];
const VIEW = '[data-guests-kit] [data-view="invite-design"]';
const rows = []; let bad = 0; const allErrs = []; let sends = 0; const writes = {};
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };

async function boot(b, [w, h], theme) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: theme, timezoneId: 'America/New_York' }); const p = await ctx.newPage();
  p.on('pageerror', (e) => allErrs.push(`${w} ${theme} pageerror: ` + String(e.message).slice(0, 160)));
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { const k = q.method() + ' ' + u.host; writes[k] = (writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) sends++; return r.abort(); }
    return r.continue(); });
  await p.addInitScript(([e, th]) => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', th);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [EV, theme]);
  await p.goto(BASE + '?noanalytics=1&elegant=1&open=invite', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(1500);
  await p.locator('[data-guests-kit="invite"] [data-open-design]').click({ timeout: 10000 });
  await p.locator(VIEW + ' [data-preview-frame]').waitFor({ timeout: 10000 });
  return { ctx, p };
}
const card = (p) => p.evaluate((sel) => {
  const v = document.querySelector(sel); const ifr = v && v.querySelector('.lk-card iframe[data-invite-preview]');
  const d = ifr && ifr.contentDocument; const c = d && d.querySelector('.inv2-sheet'); if (!c) return null;
  const fr = ifr.getBoundingClientRect(); const s = fr.height / ifr.offsetHeight; const cr = c.getBoundingClientRect();
  const top = fr.top + cr.top * s, bottom = fr.top + cr.bottom * s; const vr = v.getBoundingClientRect();
  const lo = Math.max(fr.top, vr.top, 0), hi = Math.min(fr.bottom, vr.bottom, innerHeight);
  const shown = Math.max(0, Math.min(bottom, hi) - Math.max(top, lo)); const u = (v.querySelector('[data-use-look]') || { getBoundingClientRect: () => null }).getBoundingClientRect();
  return { share: +(shown / (bottom - top)).toFixed(3), full: Math.round(bottom - top), width: Math.round(fr.width), top: Math.round(top), bottom: Math.round(bottom),
    scrollTop: v.scrollTop, useOnScreen: u ? u.top >= 0 && u.bottom <= innerHeight : null, look: ifr.title };
}, VIEW);
const settledCard = async (p) => { let last = null; for (let i = 0; i < 40; i++) { const c = await card(p); if (c && last && JSON.stringify(c) === JSON.stringify(last)) return c; last = c; await p.waitForTimeout(250); } return last; };

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const vp of SIZES) for (const theme of ['light', 'dark']) {
    const key = `${vp[0]}x${vp[1]} ${theme}`; let err = null, c = null, h1 = null;
    const { ctx, p } = await boot(b, vp, theme).catch((e) => { err = String(e.message).split('\n')[0].slice(0, 160); return {}; });
    if (p) { try { c = await settledCard(p); h1 = await p.locator(VIEW + ' h1').first().innerText({ timeout: 5000 }).catch(() => null);
      await p.screenshot({ path: `${OUT}/W1-${vp[0]}x${vp[1]}-${theme}.png` }); } catch (e) { err = String(e.message).split('\n')[0].slice(0, 160); } }
    rec(`W1 whole invite on screen as it opens ${key}`, !err && !!c && c.share >= 0.99 && c.top >= 0 && c.bottom <= vp[1] && h1 === 'Design your invite', { err, h1, ...c });
    if (ctx) await ctx.close();
  }
  for (const vp of SIZES) {
    const key = `${vp[0]}x${vp[1]}`; let err = null, c1 = null, c2 = null;
    const { ctx, p } = await boot(b, vp, 'light').catch((e) => { err = String(e.message).split('\n')[0].slice(0, 160); return {}; });
    if (p) { try { await settledCard(p); const next = p.locator(VIEW + ' [aria-label="Next look"]'); await next.click({ timeout: 5000 }); await next.click({ timeout: 5000 });
      await p.locator(VIEW + ' [data-use-look]').waitFor({ timeout: 5000 }); c1 = await settledCard(p); await p.screenshot({ path: `${OUT}/W2-look-${key}.png` });
      await p.locator(VIEW + ' [data-layout-menu]').click({ timeout: 5000 }); await p.getByRole('menuitemradio', { name: /At a glance/ }).click({ timeout: 5000 });
      await p.waitForTimeout(400); c2 = await settledCard(p); await p.screenshot({ path: `${OUT}/W2-glance-${key}.png` });
    } catch (e) { err = String(e.message).split('\n')[0].slice(0, 160); } }
    const ok1 = !!c1 && c1.share >= 0.99 && c1.scrollTop === 0 && c1.useOnScreen === true && c1.width >= 150 && (vp[0] !== 834 || c1.full >= c1.width * 2);
    const ok2 = !!c2 && c2.share >= 0.99 && c2.top >= 0 && c2.bottom <= vp[1];
    rec(`W2 look tried + At a glance stay whole ${key}`, !err && ok1 && ok2, { err, look: c1, glance: c2 });
    if (ctx) await ctx.close();
  }
  rec('E errors + sends', allErrs.length === 0 && sends === 0, { errs: allErrs.slice(0, 8), sends, abortedWrites: writes });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
