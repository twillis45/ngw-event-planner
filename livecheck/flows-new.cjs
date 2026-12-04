// New-shell standard flows (after the #417 default flip; parent 12/4/2026 "port the 10 most-used flows first").
// Default path, hostv2, read-only: every non-GET aborted, analytics answered here, share / clipboard / window.open
// stubbed, sms:/mailto:/tel: stopped. Plans: the app's own "Explore a sample first", or an E2E_TEST_ seed for invite.
// Sign-in only OPENS the sign-in sheet: nothing is typed, nothing is submitted, Turnstile is never touched.
// Each flow records a fingerprint (headings, visible controls, kit / sheet markers, sideways scroll, errors) and a
// screenshot; flowscmp-new.cjs diffs two runs. Flows: create, guests, invite, food, money, the-day, after, search,
// settings, sign-in, at 390 (tab bar) and 1194 (sidebar).
// Usage: node livecheck/flows-new.cjs <outdir>   (ONLY=<regex> to pick flows)
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-flows-new';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const SIZES = (process.env.SIZES || '390,1194').split(',').map(Number);
const H = { 390: 844, 820: 1180, 1194: 834, 1440: 900 };
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const READY = { id: 'e2e-test-flows', name: 'E2E_TEST_ Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20', rsvpCode: 'e2etestflows00000001',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 2, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(10),
  hostName: 'Dana Test', vendors: [], budget: [], timeline: [], guests: [{ id: 'g1', name: 'Casey Test', phone: '(555) 010-0133' }] };
const all = {}; let bad = 0;

async function open(browser, w, { fresh = true, seed } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: H[w] || 900 }, colorScheme: 'light', timezoneId: 'America/New_York' }); const p = await ctx.newPage();
  const net = { aborted: [] }; const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (u.host === 'ngw-events-api.onrender.com' && u.pathname.startsWith('/api/public/invite/') && seed) return r.fulfill({ status: 200, json: { ok: true, event: { id: seed.id, name: seed.name, type: seed.type, date: seed.date, rsvpCode: seed.rsvpCode, goingCount: 0 } } });
    if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { net.aborted.push(q.method() + ' ' + u.host + u.pathname); return r.abort(); }
    return r.continue(); });
  await p.addInitScript(([e, fr]) => {
    window.addEventListener('click', (x) => { const a = x.target && x.target.closest && x.target.closest('a[href^="sms:"], a[href^="mailto:"], a[href^="tel:"]'); if (a) x.preventDefault(); }, true);
    navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    if (fr || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    if (e) { localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); }
    localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [seed || null, fresh && !seed]);
  return { ctx, p, net, errs };
}
const settle = async (p) => { await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(1500); };
const sample = async (p) => { await p.goto(BASE + '?noanalytics=1&theme=light', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await p.getByRole('button', { name: /explore a sample/i }).first().click({ timeout: 15000 }); await settle(p); };
const part = async (p, key) => { const tab = p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true });
  if (await tab.isVisible().catch(() => false)) { await tab.click(); await p.waitForTimeout(500); await p.locator(`[data-your-plan] [data-yp-section="${key}"]`).first().click({ timeout: 10000 }); }
  else await p.locator(`[data-shell-side] [data-side-section="${key}"]`).first().click({ timeout: 10000 });
  await p.waitForTimeout(1200); };
const stage = async (p, name) => { const tab = p.locator('[data-shell-tabs]').getByRole('button', { name, exact: true });
  if (await tab.isVisible().catch(() => false)) await tab.click(); else await p.locator('[data-shell-side]').getByRole('button', { name, exact: true }).first().click({ timeout: 10000 });
  await p.waitForTimeout(1200); };
const fp = (p) => p.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && r.bottom > 0 && r.top < innerHeight * 2; };
  const t = (e) => (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().replace(/\d+/g, '#').slice(0, 60);
  const heads = [...document.querySelectorAll('h1, h2, h3, #sheet-title, [role=dialog] h2')].filter(vis).map(t).filter(Boolean).slice(0, 30);
  const ctrls = [...document.querySelectorAll('button, a[href], [role=tab], [role=button], input, textarea, select')].filter(vis).map((e) => (e.tagName === 'INPUT' || e.tagName === 'TEXTAREA' ? e.tagName.toLowerCase() + ':' + (e.getAttribute('aria-label') || e.placeholder || e.name || '') : t(e))).filter(Boolean).slice(0, 90);
  const kit = (document.querySelector('[data-parts-kit]') || {}).getAttribute ? document.querySelector('[data-parts-kit]').getAttribute('data-parts-kit') : null;
  const gk = (document.querySelector('[data-guests-kit]') || {}).getAttribute ? document.querySelector('[data-guests-kit]').getAttribute('data-guests-kit') : null;
  const sheet = (document.querySelector('#sheet-title') || {}).innerText || null; const dialogs = [...document.querySelectorAll('[role=dialog]')].filter(vis).map((d) => d.getAttribute('aria-label') || (d.querySelector('h2') || {}).innerText || '').filter(Boolean);
  return { heads, ctrls, kit, gk, sheet, dialogs, side: document.documentElement.scrollWidth > innerWidth };
});

const FLOWS = {
  create: async (p) => { await p.goto(BASE + '?noanalytics=1&theme=light', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await p.getByRole('button', { name: /start my event/i }).first().click({ timeout: 15000 }); await p.waitForTimeout(1500); return 'first create screen'; },
  guests: async (p) => { await sample(p); await part(p, 'guests'); return 'sample → guests'; },
  invite: async (p) => { await p.goto(BASE + '?noanalytics=1&open=invite', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await settle(p); await p.locator('[data-guests-kit="invite"]').waitFor({ timeout: 15000 }); return 'seeded → ?open=invite'; },
  food: async (p) => { await sample(p); await part(p, 'food'); return 'sample → food'; },
  money: async (p) => { await sample(p); await part(p, 'budget'); return 'sample → money'; },
  'the-day': async (p) => { await sample(p); await stage(p, 'The Day'); return 'sample → The Day'; },
  after: async (p) => { await sample(p); await stage(p, 'After'); return 'sample → After'; },
  search: async (p) => { await sample(p); const tab = p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }); if (await tab.isVisible().catch(() => false)) { await tab.click(); await p.waitForTimeout(500); }
    const b = p.getByRole('button', { name: /^(Search|Search your plan|Find anything in your plan|Search ⌘K)$/ }).filter({ visible: true }).first(); await b.click({ timeout: 10000 });
    const d = p.getByRole('dialog', { name: 'Search' }); await d.waitFor({ timeout: 8000 }); await d.locator('input').fill('venue'); await p.waitForTimeout(1200); return 'sample → Search "venue"'; },
  settings: async (p) => { await sample(p); await part(p, 'settings'); return 'sample → You & settings'; },
  // Sign-in is NOT clicked (no email typed, no link requested, Turnstile untouched): the sign-in block in You & settings is
  // scrolled into view and recorded as it stands.
  'sign-in': async (p) => { await sample(p); await part(p, 'settings'); const s = p.getByRole('button', { name: 'Email me a sign-in link' }).first(); await s.scrollIntoViewIfNeeded({ timeout: 10000 }); await p.waitForTimeout(600); return 'settings → sign-in block (not clicked)'; },
};

(async () => {
  const browser = await chromium.launch(); fs.mkdirSync(`${OUT}/shots`, { recursive: true });
  for (const [name, go] of Object.entries(FLOWS)) { if (process.env.ONLY && !new RegExp(process.env.ONLY).test(name)) continue;
    for (const w of SIZES) { const { ctx, p, net, errs } = await open(browser, w, name === 'invite' ? { seed: READY, fresh: false } : {}); let rec;
      try { const how = await go(p); rec = { how, ...(await fp(p)) }; await p.screenshot({ path: `${OUT}/shots/${name}-${w}.jpg`, type: 'jpeg', quality: 60 }); }
      catch (e) { rec = { err: String(e.message).split('\n')[0].slice(0, 200) }; bad++; await p.screenshot({ path: `${OUT}/shots/${name}-${w}-ERR.jpg`, type: 'jpeg', quality: 60 }).catch(() => {}); }
      rec.errs = errs; rec.sent = net.aborted.filter((x) => !/sentry/i.test(x)).length; if (errs.length || (rec.side)) bad += rec.err ? 0 : 1;
      all[`${name}@${w}`] = rec; console.log(`${rec.err ? 'ERR ' : (errs.length || rec.side ? 'BAD ' : 'ok  ')} ${name}@${w} ${rec.err || `heads ${rec.heads.length} ctrls ${rec.ctrls.length} kit ${rec.kit} gk ${rec.gk} sheet ${rec.sheet} dialogs ${JSON.stringify(rec.dialogs)} side ${rec.side} errs ${errs.length}`}`);
      await ctx.close(); } }
  await browser.close(); fs.writeFileSync(`${OUT}/flows.json`, JSON.stringify(all, null, 1)); console.log(bad ? `ISSUES ${bad}` : 'DONE clean');
})();
