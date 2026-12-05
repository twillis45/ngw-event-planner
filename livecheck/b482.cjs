// #482 (sticky-bar-clearance, v2026.12.04.17) live check, read-only on hostv2 (every non-GET aborted, Sentry / Turnstile
// listed, not counted). On the phone the lit button of a question moves into the bottom bar; its partner button must go
// with it (stacked, full width, >=44px) instead of resting under the bar's top edge. Plans (E2E_TEST_, local only):
//  OVER  the over-budget Friendsgiving: lit "Trim the shopping list" + partner "Change the budget" (the .12 nit)
//  LATE  a game night with a late step: lit button + partner "Mark done"
// At 390x844 (phone bar) and 1194x834 (iPad: in-page, unchanged): for each plan, find the lit button and the partner;
// pass when the partner is fully visible, not covered by the bar (inside the same bar, or wholly above its top edge),
// and >=44px tall. Screenshots for each. E: 0 console / page errors, 0 app sends.
// Usage: node livecheck/b482.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b482';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const OVER = { id: 'e2e-test-bar-over', name: 'E2E_TEST_ Friendsgiving', type: 'Friendsgiving', date: dateIn(24), startTime: '4:00 PM',
  venue: "Vida's", venueKind: 'venue', guestMode: 'count', guestEstimate: 15, guestCountSource: 'host', budget: [], vendors: [], guests: [], timeline: [],
  createdAt: '2026-11-20', totalBudget: 200, dietaryNoted: true,
  foodChoices: { hosting_model: 'Potluck — host makes the main, friends each bring an assigned dish', main_dish: 'Roast turkey', drinks: 'Friends bring a bottle; host covers ice, water, and something alcohol-free' } };
const LATE = { id: 'e2e-test-bar-late', name: 'E2E_TEST_ Game Night', type: 'Game Night', date: dateIn(4), createdAt: new Date(Date.now() - 6 * 864e5).toISOString(),
  venue: 'Home', venueKind: 'home', venueConfirmed: true, venueCity: 'Baltimore', venueState: 'MD', startTime: '19:00',
  guestMode: 'count', guestEstimate: 8, guestCountSource: 'host', vendors: [], guests: [], dietaryNoted: true, totalBudget: 400, budget: [], rainPlan: 'Indoors',
  foodChoices: { game_type: 'Board games', food_model: 'Host provides snacks', drinks: 'Beer/wine/soda only', sourcing: 'cook' },
  foodGot: Object.fromEntries(['p_batch', 'p_beer_wine', 'p_board', 'p_cups_plates', 'p_dessert', 'p_dips', 'p_ice', 'p_napkins', 'p_salsa', 'p_scorepad', 'p_snacks', 'p_soda', 'p_trash'].map((k) => [k, true])),
  timeline: [{ id: 'pbt-e2e-late-t_invite', task: 'Send the invite with date, time, and a one-line "what we are playing"; ask for a rough RSVP to size food/seats', leadDays: -7, week: '1 week out', done: false, owner: '', category: 'Guests' }] };
const PLANS = [['OVER', OVER, /^Change the budget$/], ['LATE', LATE, /^Mark done$/]];
const rows = []; let bad = 0; const allErrs = []; let sends = 0; const writes = {};
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const [w, h, touch] of [[390, 844, true], [1194, 834, false], [1194, 834, true]]) for (const [name, ev, partnerRe] of PLANS) {
    const at = `${name} @${w}${touch ? ' touch' : ' mouse'}`;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York', ...(touch ? { hasTouch: true, isMobile: true, deviceScaleFactor: 1 } : {}) }); const p = await ctx.newPage();
    p.on('pageerror', (e) => allErrs.push(`${at} pageerror: ` + String(e.message).slice(0, 160)));
    await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
      if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
      if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { const k = q.method() + ' ' + u.host; writes[k] = (writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) sends++; return r.abort(); }
      return r.continue(); });
    await p.addInitScript((e) => { try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
    await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
    await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
    await p.waitForTimeout(2500);
    const m = await p.evaluate((src) => {
      const re = new RegExp(src); const H = innerHeight;
      const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
      const fixedOf = (e) => { for (let a = e; a; a = a.parentElement) { const ps = getComputedStyle(a).position; if (ps === 'fixed' || ps === 'sticky') return a; } return null; };
      const partners = [...document.querySelectorAll('button, a[href], [role="button"]')].filter(vis).filter((e) => re.test((e.innerText || '').trim()));
      const lit = [...document.querySelectorAll('.cta, .primary')].filter(vis).filter((e) => !e.disabled);
      const bars = [...new Set(lit.map(fixedOf).filter(Boolean))].map((x) => ({ el: x, r: x.getBoundingClientRect() })).filter((x) => x.r.bottom >= H - 2 && x.r.top > H / 2);
      const bar = bars[0] || null;
      const out = partners.map((e) => { const r = e.getBoundingClientRect(); const inBar = bar ? bar.el.contains(e) : false;
        const covered = bar && !inBar ? r.bottom > bar.r.top + 0.5 && r.top < H : false;
        const atPoint = document.elementFromPoint(Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1), Math.min(Math.max(r.top + r.height / 2, 0), H - 1));
        return { text: e.innerText.trim(), top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height), inBar, covered, onTop: !!atPoint && (atPoint === e || e.contains(atPoint)) }; });
      return { lit: lit.map((e) => e.innerText.trim().slice(0, 40)).slice(0, 3), bar: bar ? { top: Math.round(bar.r.top), bottom: Math.round(bar.r.bottom) } : null, partners: out };
    }, partnerRe.source);
    await p.screenshot({ path: `${OUT}/${name}-${w}${touch ? '-touch' : ''}.jpg`, type: 'jpeg', quality: 70 });
    const pt = m.partners[0];
    // Judged by what is actually on top at the partner's centre (the bar may not be its fixed ancestor). 44px is the phone
    // bar's rule (#482); the iPad's in-page partner keeps its own size, unchanged by #482.
    // 44px wherever there is touch (the phone bar, and the iPad's .mini floor under touch); a mouse iPad keeps its 32px size.
    rec(`partner clear of the bar ${at}`, !!pt && pt.onTop && !pt.covered && (!touch || pt.h >= 44), m);
    await ctx.close();
  }
  rec('E errors + sends', allErrs.length === 0 && sends === 0, { errs: allErrs.slice(0, 8), sends, abortedWrites: writes });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
