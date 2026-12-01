// #397 Seven more sections open with a strong headline ([data-section-headline]): Split the costs, Share with family,
// Co-hosts and Feeling stuck? (sample and a new plan), plus People you're hiring, Who sits where and Your checklist on a
// NEW plan (no vendors, nobody yes, no steps) — "No one hired yet", "No one to seat yet", "No checklist yet".
// Rule (as the app's own spec): biggest visible words are the headline, >= 52px from 1024 (36 at 390; 44 expected),
// weight >= 700 (800 expected), and not the sheet title. Default shell and ?shell=new&parts=new. Signed out, writes aborted.
//   [BASE=...] [WIDTHS=390,1194,1440,1920] [SHELLS=default,flags] node livecheck/headline-397.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const BASE = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + 'hostv2/?noanalytics=1&elegant=1';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-headline397'); fs.mkdirSync(OUT, { recursive: true });
const WIDTHS = (process.env.WIDTHS || '390,1194,1440,1920').split(',').map(Number); const H = { 390: 844, 1194: 834, 1440: 900, 1920: 1080 };
const SHELLS = (process.env.SHELLS || 'default,flags').split(',');
const NEW_PLAN = { id: 'E2E_TEST_h397', name: 'E2E_TEST_ Thanksgiving', type: 'Thanksgiving Hosting', date: new Date(Date.now() + 18 * 864e5).toISOString().slice(0, 10), startTime: '16:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueAddress: '12 Example St, Springfield, VA 22150', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 900,
  guests: [], budget: [], vendors: [], timeline: [], createdAt: new Date(Date.now() - 30 * 864e5).toISOString() };
const FOUR = [['split', 'Split the costs', /Who’s splitting\?|to settle$|Everyone’s even/], ['family', 'Share with family', /Share it with family\?|The link is on/],
  ['cohosts', 'Co-hosts', /Plan it with someone\?|co-host|You’re co-hosting/], ['stuck', 'Feeling stuck?', /Have a specific question\?/]];
const NEWONLY = [['vendors', 'People you’re hiring', /No one hired yet/], ['seating', 'Who sits where', /No one to seat yet/], ['checklist', 'Your checklist', /No checklist yet/]];
const CASES = [...FOUR.map((s) => ['sample', null, ...s]), ...FOUR.map((s) => ['new', NEW_PLAN, ...s]), ...NEWONLY.map((s) => ['new', NEW_PLAN, ...s])];
async function open(p, name) {
  const re = new RegExp('^\\s*' + name.replace(/[?]/g, '\\?'), 'i'); const t = 6000;
  for (const sel of ['[data-shell-row]:visible', '.srail-row:visible']) { const l = p.locator(sel).filter({ hasText: re }); if (await l.count()) { await l.first().click({ timeout: t }); return sel; } }
  const tab = p.locator('[data-shell-tabs] [role=tab], [data-shell-tabs] button').filter({ hasText: /Your plan/ });
  if (await tab.count()) { await tab.first().click({ timeout: t }); await p.waitForTimeout(500); const s = p.locator('[data-yp-section]:visible').filter({ hasText: re }); if (await s.count()) { await s.first().click({ timeout: t }); return 'shell-tab'; } }
  const all = p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' });
  if (await all.count()) { await all.first().click({ timeout: t }); await p.waitForTimeout(500); const d = p.locator('.sheet').last().locator('[data-door]').filter({ hasText: re }); if (await d.count()) { await d.first().click({ timeout: t }); return 'doors'; } }
  const eb = p.locator('.ev-eyebrow'); if (await eb.count()) { await eb.first().click({ timeout: t }); await p.locator('.sheet').last().getByText('Jump to a section', { exact: false }).first().click({ timeout: t }); await p.locator('.sheet').last().getByText(name, { exact: false }).first().click({ timeout: t }); return 'eyebrow'; }
  return null;
}
(async () => { const b = await chromium.launch(); const res = [];
  for (const shell of SHELLS) for (const W of WIDTHS) for (const [plan, ev, key, name, want] of CASES) { const r = { shell, W, plan, key };
    const c = await b.newContext({ viewport: { width: W, height: H[W] || 900 }, hasTouch: W < 1300, isMobile: W === 390, timezoneId: 'America/New_York' });
    await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    await c.addInitScript((e) => { navigator.share = async () => {}; window.open = () => null; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (x) {}
      let ss; try { ss = sessionStorage; } catch (x) { return; } if (ss.getItem('seeded')) return; ss.setItem('seeded', '1');
      if (e) { localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); } else localStorage.setItem('ngw-hostv2-last-event', 'test-day-before-vendors');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
    const p = await c.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 100)));
    try { await p.goto(BASE + (shell === 'flags' ? '&shell=new&parts=new' : ''), { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1600);
      r.how = await open(p, name).catch((e) => 'ERR ' + String(e.message).split('\n')[0].slice(0, 60)); await p.waitForTimeout(1200);
      Object.assign(r, await p.evaluate(() => { const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.top < innerHeight && b.bottom > 0 && e.checkVisibility(); };
        const own = (e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ').trim();
        const roots = [...document.querySelectorAll('.sheet, [role=dialog], [data-part], .partpage, main.view')].filter(vis); const root = roots.pop() || document.body;
        const hd = [...root.querySelectorAll('[data-section-headline]')].filter(vis)[0];
        let big = null; for (const e of root.querySelectorAll('*')) { if (!vis(e) || own(e).length < 2) continue; if (e.closest('.srail, aside, nav, [data-shell-side]')) continue; const cs = getComputedStyle(e); const fs = parseFloat(cs.fontSize); if (!big || fs > big.px) big = { px: Math.round(fs), w: Number(cs.fontWeight), t: own(e).slice(0, 44), title: e.id === 'sheet-title' || e.classList.contains('lt'), inHead: !!e.closest('[data-section-headline]') }; }
        const title = (document.querySelector('#sheet-title, .partpage h1, [data-part] h1') || {}).innerText || null;
        return { root: (root.className || root.tagName).toString().slice(0, 30), title: title && title.trim().slice(0, 40), head: hd ? hd.innerText.replace(/\s+/g, ' ').trim().slice(0, 110) : null, big, side: document.documentElement.scrollWidth > innerWidth + 1 }; }));
      const min = W >= 1024 ? 52 : 36; r.errs = errs;
      r.textOk = !!r.big && want.test(r.big.t);
      r.ok = !!r.how && !/^ERR/.test(r.how) && !!r.big && r.big.px >= min - 0.5 && r.big.w >= 700 && !r.big.title && r.textOk && !r.side && errs.length === 0;
      r.note = r.ok && (r.big.w < 800 || (W < 1024 && r.big.px < 44)) ? 'below 44/800' : undefined;
      await p.screenshot({ path: path.join(OUT, `${shell}-${W}-${plan}-${key}.jpg`), type: 'jpeg', quality: 50 });
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); r.ok = false; r.errs = errs; }
    res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', JSON.stringify({ shell, W, plan, key, how: r.how, root: r.root, title: r.title, head: r.head, big: r.big, note: r.note, side: r.side, errs: r.errs, err: r.error }).slice(0, 560)); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); const bad = res.filter((x) => !x.ok).length; console.log(`DONE ${res.length - bad}/${res.length} ok`); await b.close(); })();
