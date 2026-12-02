// #428: the pinned Next bar (.next-bar) waits for the hero's button to leave, and says/does what it does.
// Signed out, every non-GET aborted, share/clipboard/open stubbed. Plans: bundled sample test-day-before-vendors
// ("Dinner T-1, vendors") and a made-up E2E_TEST_ plan with no budget (hero = money ask).
//  walk : scroll every board scroller top→bottom; at each stop record echoed (bar AND hero ask both on screen)
//         and misnamed (bar title ≠ hero button words; "Run the day"/"All quiet" exempt). Both must be [].
//  tap  : 860x430 (and 390) on Dinner T-1: scroll till the bar shows, title == "Go with …", tap → toast, button gone.
//   node livecheck/nextbar-428.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = process.argv[2] || 'nextbar428'; fs.mkdirSync(OUT, { recursive: true });
const ROOT = 'https://twillis45.github.io/ngw-event-planner/hostv2/?noanalytics=1';
const day = (n) => { const d = new Date(Date.now() - 5 * 3600e3); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const NOBUDGET = { id: 'E2E_TEST_nb428', name: 'E2E_TEST_ Supper club', type: 'Dinner Party', createdAt: day(-10), date: day(30), guestMode: 'list', guestEstimate: 14, guestCountSource: 'host',
  venue: 'The Ironwood Room', venueCity: 'Annapolis, MD', guests: [{ id: 'g1', name: 'Jordan Avery', rsvp: 'Yes' }], vendors: [], budget: [], timeline: [{ id: 't1', task: 'Confirm headcount', week: 'This week' }] };
const STATES = [{ label: 'dinner-t1', id: 'test-day-before-vendors' }, { label: 'nobudget', custom: NOBUDGET }, { label: 'gamenight-t2', id: 'test-two-days' }];
const SIZES = [[860, 430], [390, 844], [1194, 834], [1440, 900], [1920, 1080]];
const QSS = ['', '&shell=new'];
const echoState = () => {
  const visibleIn = (e) => { if (!e || !e.getClientRects().length) return false; const b = e.getBoundingClientRect();
    let top = 0, bottom = innerHeight, left = 0, right = innerWidth;
    for (let a = e.parentElement; a && a !== document.documentElement; a = a.parentElement) { if (!/(auto|scroll|hidden|clip)/.test(getComputedStyle(a).overflowY)) continue;
      const r = a.getBoundingClientRect(); top = Math.max(top, r.top); bottom = Math.min(bottom, r.bottom); left = Math.max(left, r.left); right = Math.min(right, r.right); }
    const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || +cs.opacity < 0.01) return false;
    return b.bottom > top && b.top < bottom && b.right > left && b.left < right; };
  const card = document.querySelector('.hero .hero-card');
  const ctas = card ? [...card.querySelectorAll('.cta')].filter((c) => c.getClientRects().length) : [];
  const ask = ctas.find((c) => !c.matches('.soft, .ghost')) || ctas[0];
  const bar = document.querySelector('.next-bar'); const tx = (e) => e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null;
  return { ask: tx(ask), askOn: visibleIn(ask), barOn: visibleIn(bar), barTitle: bar ? tx(bar.querySelector('.nb-title')) : null }; };
(async () => {
  const b = await chromium.launch(); const rows = []; let ok = 0, n = 0;
  const ctx = async (W, H, theme, st) => { const c = await b.newContext({ viewport: { width: W, height: H } }); const posts = [];
    await c.route('**/*', (rt) => { const m = rt.request().method(); if (['GET', 'HEAD', 'OPTIONS'].includes(m)) return rt.continue(); posts.push(m + ' ' + new URL(rt.request().url()).host); return rt.abort(); });
    await c.addInitScript(([s, th]) => { navigator.share = async () => {}; window.open = () => null; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (x) {}
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      if (s.custom) { localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([s.custom])); localStorage.setItem('ngw-hostv2-last-event', s.custom.id); }
      else localStorage.setItem('ngw-hostv2-last-event', s.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th); }, [st, theme]);
    return { c, posts }; };
  for (const st of STATES) for (const [W, H] of SIZES) for (const qs of QSS) for (const theme of ['light', 'dark']) {
    if (theme === 'dark' && !(W === 860 || W === 390)) continue;
    const { c, posts } = await ctx(W, H, theme, st); const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
    const r = { case: 'walk', st: st.label, W, H, qs, theme, echoed: [], misnamed: [], barSeen: false, stops: 0, ask0: null };
    try { await p.goto(ROOT + '&elegant=1&theme=' + theme + qs, { waitUntil: 'networkidle', timeout: 45000 }); await p.waitForTimeout(1500);
      const take = async () => { const e = await p.evaluate(echoState); r.stops++; if (!r.ask0) r.ask0 = e.ask; if (e.barOn) r.barSeen = true;
        if (e.askOn && e.barOn) r.echoed.push(e.ask + ' + ' + e.barTitle);
        if (e.barOn && e.ask && e.barTitle !== 'Run the day' && !/^All quiet/.test(e.barTitle || '') && e.barTitle !== e.ask) r.misnamed.push(`bar "${e.barTitle}" / button "${e.ask}"`); };
      await take();
      for (let i = 0; i < 40; i++) { const moved = await p.evaluate(() => { let any = false;
          const sc = [document.scrollingElement, ...document.querySelectorAll('*')].filter((el) => { if (!el || el.closest('.sheet')) return false;
            const cs = el === document.scrollingElement ? null : getComputedStyle(el); if (cs && !/(auto|scroll)/.test(cs.overflowY)) return false; return el.scrollHeight - el.clientHeight > 4; });
          for (const el of sc) { const bf = el.scrollTop; el.scrollTop = Math.min(el.scrollHeight, bf + Math.max(200, el.clientHeight * 0.8)); if (el.scrollTop !== bf) any = true; } return any; });
        await p.waitForTimeout(160); await take(); if (!moved) break; }
    } catch (e) { r.err = String(e).slice(0, 160); }
    r.echoed = [...new Set(r.echoed)]; r.misnamed = [...new Set(r.misnamed)]; r.errs = errs; r.posts = posts.filter((x) => !/sentry|cloudflare/i.test(x));
    r.ok = !r.err && !r.echoed.length && !r.misnamed.length && !errs.length; n++; if (r.ok) ok++;
    console.log((r.ok ? 'ok ' : 'BAD') + ' walk', st.label, `${W}x${H}`, qs || '-', theme, JSON.stringify({ ask: r.ask0, barSeen: r.barSeen, stops: r.stops, echoed: r.echoed, misnamed: r.misnamed, errs, err: r.err }));
    rows.push(r); await c.close(); }
  for (const [W, H] of [[860, 430], [390, 844]]) for (const qs of QSS) {
    const { c, posts } = await ctx(W, H, 'light', STATES[0]); const p = await c.newPage(); const r = { case: 'tap', W, H, qs };
    try { await p.goto(ROOT + '&elegant=1&theme=light' + qs, { waitUntil: 'networkidle', timeout: 45000 }); await p.waitForTimeout(1500);
      const go = p.locator('.hero [data-pick-go]'); r.words = (await go.first().innerText()).trim(); const bar = p.locator('.next-bar');
      for (let i = 0; i < 30 && !(await bar.isVisible()); i++) { await p.mouse.move(Math.min(200, W / 2), 200); await p.mouse.wheel(0, 150); await p.waitForTimeout(150); }
      r.barUp = await bar.isVisible(); r.title = r.barUp ? (await bar.locator('.nb-title').innerText()).trim() : null;
      r.askOnAtBar = (await p.evaluate(echoState)).askOn;
      if (r.barUp) { await bar.click(); await p.waitForTimeout(900);
        r.toast = await p.locator('.toast, [role="status"]').filter({ hasText: /Decided|Undo|planned|set/i }).first().innerText().catch(() => null);
        r.goLeft = await p.locator('.hero [data-pick-go]').filter({ hasText: r.words }).count();
        r.heroTop = await p.evaluate(() => { const h = document.querySelector('.hero'); return h ? Math.round(h.getBoundingClientRect().top) : null; }); }
      if (W === 860) await p.screenshot({ path: path.join(OUT, `tap-${W}${qs ? '-shellnew' : ''}.png`) });
    } catch (e) { r.err = String(e).slice(0, 160); }
    r.posts = posts.filter((x) => !/sentry|cloudflare/i.test(x));
    r.ok = !r.err && /^Go with /.test(r.words || '') && r.barUp && r.title === r.words && !r.askOnAtBar && !!r.toast && r.goLeft === 0; n++; if (r.ok) ok++;
    console.log((r.ok ? 'ok ' : 'BAD') + ' tap', `${W}x${H}`, qs || '-', JSON.stringify(r)); rows.push(r); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(rows, null, 1)); console.log(`TOTAL ${ok}/${n}`); await b.close();
})();
