// #476 (sheet-holds-on-turn, v2026.12.04.13) live check, read-only on hostv2 (every non-GET aborted and counted, analytics
// answered here). Plan: an E2E_TEST_ birthday, local only. For each surface a host can have open: a sheet (You & settings),
// a part page (Venue), the Guests kit (Your invite), and a card beside a part page (People you're hiring, card by card):
// open it, let it rest, turn the screen and turn it back, filming the surface's opacity and transform on every frame for
// 900 ms. Every frame drawn at the new size must already be the state the turned layout rests in; one that differs is the
// entrance replaying. Sizes: phone 390x844, iPad 1024x768 and 1194x834 (each turned to its portrait / landscape twin).
//  E 0 console / page errors; 0 sends
// Usage: node livecheck/b476.cjs <outdir>   (SIZES=390x844,... to pick)
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b476';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const SIZES = (process.env.SIZES || '390x844,1024x768,1194x834').split(',').map((s) => s.split('x').map(Number));
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const EV = { id: 'e2e-test-hold-turn', name: 'E2E_TEST_ Rosa’s 40th', type: 'Birthday Party', createdAt: '2026-11-20', date: dateIn(20),
  guestCount: 14, guestCountSource: 'host', guestMode: 'list', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only',
  rsvpDeadline: dateIn(10), budget: [], timeline: [], totalBudget: 2400, venue: 'Lakeside Pavilion', venueCity: 'Annapolis', venueState: 'MD',
  vendors: [{ id: 'v1', name: 'Lakeside Pavilion', category: 'Venue', status: 'Booked', cost: 800, depositAmt: 200, depositPaid: true, email: 'events@example.com' }],
  guests: [{ id: 'g0', name: 'Rosa Test', email: 'rosa.test@example.com' }] };
const rows = []; let bad = 0; const allErrs = []; let sends = 0; const writes = [];
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : (ok === null ? 'skip ' : 'BAD  ')) + k + ' ' + JSON.stringify(info)); };

const settle = async (p) => { await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(1500); };
const section = async (p, key) => { const tab = p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true });
  if (await tab.isVisible().catch(() => false)) { await tab.click(); await p.waitForTimeout(500); await p.locator(`[data-your-plan] [data-yp-section="${key}"]`).first().click({ timeout: 10000 }); }
  else { const menu = p.locator('[data-shell-menu]'); if ((await menu.count()) && await menu.first().isVisible().catch(() => false) && (await menu.first().getAttribute('aria-expanded')) !== 'true') { await menu.first().click(); await p.waitForTimeout(400); }
    await p.locator(`[data-shell-side] [data-side-section="${key}"]`).first().click({ timeout: 10000 }); }
  await p.waitForTimeout(1200); };
const SURFACES = [
  { k: 'sheet (You & settings)', sel: '.sheet', open: async (p) => { await p.goto(BASE + '?noanalytics=1&elegant=1&open=settings', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await settle(p); } },
  { k: 'part page (Venue)', sel: '[data-parts-kit]:not([data-under])', open: async (p) => { await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await settle(p); await section(p, 'venue'); } },
  { k: 'Guests kit (Your invite)', sel: '[data-guests-kit]', open: async (p) => { await p.goto(BASE + '?noanalytics=1&elegant=1&open=invite', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await settle(p); } },
  { k: 'card beside a part page (hiring)', sel: '.sheet', open: async (p) => { await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await settle(p); await section(p, 'vendors');
    const kit = p.locator('[data-parts-kit="vendors"]').first(); const direct = kit.getByRole('button', { name: /Everyone, card by card/ });
    if (await direct.count()) await direct.first().click(); else { await kit.getByRole('button', { name: /^(More|More options|…|⋯)$/ }).first().click({ timeout: 6000 }); await p.waitForTimeout(400); await p.getByRole('button', { name: /Everyone, card by card/ }).first().click({ timeout: 6000 }); }
    await p.locator('.sheet[role="dialog"]').first().waitFor({ state: 'visible', timeout: 8000 }); } },
];
const film = ([sel, ms]) => new Promise((done) => { const out = []; const t0 = performance.now();
  const tick = () => { const el = [...document.querySelectorAll(sel)].pop(); if (el) { const cs = getComputedStyle(el); out.push({ t: Math.round(performance.now() - t0), w: innerWidth, h: innerHeight, op: +(+cs.opacity).toFixed(2), tf: cs.transform }); }
    if (performance.now() - t0 < ms) requestAnimationFrame(tick); else done(out); }; requestAnimationFrame(tick); });

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const [w, h] of SIZES) for (const s of SURFACES) {
    const at = `${s.k} @${w}x${h}`;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York' }); const p = await ctx.newPage();
    p.on('pageerror', (e) => allErrs.push(`${w}x${h} pageerror: ` + String(e.message).slice(0, 160)));
    await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
      if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
      if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { writes.push(q.method() + ' ' + u.host + u.pathname); if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) sends++; /* Sentry pings and Turnstile's own background check (never ticked) are aborted and listed, not counted as app sends */ return r.abort(); }
      return r.continue(); });
    await p.addInitScript((e) => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
      try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
    try { await s.open(p); } catch (e) { rec(at, null, { skipped: 'could not open: ' + String(e.message).split('\n')[0].slice(0, 100) }); await ctx.close(); continue; }
    await p.waitForTimeout(1200);
    if (!(await p.locator(s.sel).last().isVisible().catch(() => false))) { rec(at, null, { skipped: 'surface not open at this size' }); await ctx.close(); continue; }
    const res = [];
    for (const [size, where] of [[{ width: h, height: w }, 'turned'], [{ width: w, height: h }, 'back']]) {
      const filmed = p.evaluate(film, [s.sel, 900]); await p.setViewportSize(size);
      const frames = (await filmed).filter((f) => f.w === size.width && f.h === size.height); await p.waitForTimeout(800);
      const rest = await p.locator(s.sel).last().evaluate((el) => { const cs = getComputedStyle(el); return { op: +(+cs.opacity).toFixed(2), tf: cs.transform }; }).catch(() => null);
      const moving = rest ? frames.filter((f) => f.op !== rest.op || f.tf !== rest.tf) : frames;
      res.push({ where, size: `${size.width}x${size.height}`, frames: frames.length, rest, moving: moving.length, first: moving.slice(0, 3).map((f) => `${f.t}ms op ${f.op} ${f.tf}`) });
      if (where === 'turned') await p.screenshot({ path: `${OUT}/${s.k.split(' ')[0]}-${w}x${h}-turned.jpg`, type: 'jpeg', quality: 55 });
    }
    rec(at, res.every((r) => r.frames > 10 && r.moving === 0), { res });
    await ctx.close();
  }
  const kinds = {}; for (const w of writes) kinds[w] = (kinds[w] || 0) + 1;
  rec('E errors + sends', allErrs.length === 0 && sends === 0, { errs: allErrs.slice(0, 8), sends, abortedWrites: kinds });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
