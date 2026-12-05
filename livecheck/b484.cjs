// #484 (ipad-touch-targets, v2026.12.04.19) live check, read-only on hostv2 (every non-GET aborted, Sentry / Turnstile
// listed, not counted). The touch floor now keys on (any-pointer: coarse), so an iPad with a trackpad / Magic Keyboard
// (fine primary pointer, touchscreen still there) keeps 44px targets. Three browsers, as the spec emulates them:
//  mouse    plain desktop context                         → the .mini partners stay compact (32px, unchanged)
//  touch    isMobile + hasTouch                           → 46px (unchanged)
//  trackpad Blink pointer settings: fine primary, coarse  → 46px (was 32px before #484)
//           available, hover primary
// At 1194x834 and 1024x768, plans (E2E_TEST_, local only): the over-budget Friendsgiving ("Change the budget",
// [data-bop-change]) and a game night with a late step ("Mark done", [data-mark-step-done]). Each pass checks the media
// premise, then the control's own box height. E: 0 console / page errors, 0 app sends.
// Usage: node livecheck/b484.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b484';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const OVER = { id: 'e2e-test-tap-over', name: 'E2E_TEST_ Friendsgiving', type: 'Friendsgiving', date: dateIn(24), startTime: '4:00 PM',
  venue: "Vida's", venueKind: 'venue', guestMode: 'count', guestEstimate: 15, guestCountSource: 'host', budget: [], vendors: [], guests: [], timeline: [],
  createdAt: '2026-11-20', totalBudget: 200, dietaryNoted: true,
  foodChoices: { hosting_model: 'Potluck — host makes the main, friends each bring an assigned dish', main_dish: 'Roast turkey', drinks: 'Friends bring a bottle; host covers ice, water, and something alcohol-free' } };
const LATE = { id: 'e2e-test-tap-late', name: 'E2E_TEST_ Game Night', type: 'Game Night', date: dateIn(4), createdAt: new Date(Date.now() - 6 * 864e5).toISOString(),
  venue: 'Home', venueKind: 'home', venueConfirmed: true, venueCity: 'Baltimore', venueState: 'MD', startTime: '19:00',
  guestMode: 'count', guestEstimate: 8, guestCountSource: 'host', vendors: [], guests: [], dietaryNoted: true, totalBudget: 400, budget: [], rainPlan: 'Indoors',
  foodChoices: { game_type: 'Board games', food_model: 'Host provides snacks', drinks: 'Beer/wine/soda only', sourcing: 'cook' },
  timeline: [{ id: 'e2e-test-late-t_invite', task: 'Send the invite with date, time, and a one-line "what we are playing"', leadDays: -7, week: '1 week out', done: false, owner: '', category: 'planning', phase: 'guest' }] };
const PLANS = [['over budget', OVER, '[data-bop-change]'], ['late step', LATE, '[data-mark-step-done]']];
const IPAD_TRACKPAD = '--blink-settings=primaryPointerType=4,availablePointerTypes=6,primaryHoverType=2,availableHoverTypes=3';
const POINTERS = {
  mouse: { args: [], ctx: {}, media: '(pointer: fine) and (hover: hover)', want: (h) => h <= 34 },
  touch: { args: [], ctx: { isMobile: true, hasTouch: true }, media: '(pointer: coarse)', want: (h) => h >= 44 },
  trackpad: { args: [IPAD_TRACKPAD], ctx: { hasTouch: false }, media: '(pointer: fine) and (hover: hover) and (any-pointer: coarse)', want: (h) => h >= 44 },
};
const rows = []; let bad = 0; const allErrs = []; let sends = 0; const writes = {};
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const [pointer, how] of Object.entries(POINTERS)) {
    const b = await chromium.launch({ args: how.args });
    for (const [w, h] of [[1194, 834], [1024, 768]]) for (const [label, ev, sel] of PLANS) {
      const at = `${pointer} ${label} @${w}x${h}`;
      const ctx = await b.newContext({ ...how.ctx, viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York' }); const p = await ctx.newPage();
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
      await p.waitForTimeout(2000);
      const premise = await p.evaluate((m) => matchMedia(m).matches, how.media);
      const el = p.locator(sel).first(); const vis = await el.isVisible().catch(() => false);
      const box = vis ? await el.evaluate((e) => { const r = e.getBoundingClientRect(); return { h: Math.round(r.height), w: Math.round(r.width), t: e.innerText.trim().slice(0, 30) }; }) : null;
      await p.screenshot({ path: `${OUT}/${pointer}-${label.replace(' ', '-')}-${w}.jpg`, type: 'jpeg', quality: 60 });
      rec(at, premise && vis && how.want(box.h), { mediaPremise: premise, shown: vis, box });
      await ctx.close();
    }
    await b.close();
  }
  rec('E errors + sends', allErrs.length === 0 && sends === 0, { errs: allErrs.slice(0, 8), sends, abortedWrites: writes });
  fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
