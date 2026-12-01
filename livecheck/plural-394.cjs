// #394 start-time hints spell the event type plural ("Most dinner parties are…", never "partys"). Made-up plans with no
// start time, so the time is the rule-of-thumb suggestion; reads the reason on home and in Date & time. Signed out, writes aborted.
//   [BASE=...] [WIDTHS=390,1440] node livecheck/plural-394.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const B = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + 'hostv2/?noanalytics=1&elegant=1' + (process.env.QS ?? '&shell=new');
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-plural'); fs.mkdirSync(OUT, { recursive: true });
const WIDTHS = (process.env.WIDTHS || '1440,1920').split(',').map(Number); const H = { 390: 844, 1194: 834, 1440: 900, 1920: 1080 };
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const TYPES = ['Dinner Party', 'Brunch', 'Bridal Shower', 'Birthday'];
(async () => { const b = await chromium.launch(); const res = [];
  for (const W of WIDTHS) for (const type of TYPES) { const r = { W, type };
    const ev = { id: 'E2E_TEST_pl', name: 'E2E_TEST_ ' + type, type, createdAt: day(-3), date: day(30), guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [] };
    const c = await b.newContext({ viewport: { width: W, height: H[W] || 900 }, hasTouch: W < 1000, isMobile: W === 390, timezoneId: 'America/New_York' });
    await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    await c.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
    const p = await c.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 100)));
    try { await p.goto(B, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1500);
      const grab = async () => (await p.locator('body').innerText()).replace(/\s+/g, ' ');
      let t = await grab(); const re = /Date & time|Date and time|When/i;
      // Default shell: the header's "Date & time" chip (wide) or the header date itself (phone) opens the time editor.
      if ((process.env.QS ?? '&shell=new') === '') { const chip = p.locator('[aria-label^="Date & time"]:visible'); const dt = p.getByText(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*,? [A-Z][a-z]+ \d{1,2}/).first();
        r.via = (await chip.count()) ? 'chip' : (await dt.count()) ? 'date' : null; if (r.via === 'chip') await chip.first().click(); else if (r.via === 'date') await dt.click(); await p.waitForTimeout(1200); t += ' ' + await grab();
        if (!/Most [a-z ]+ are/i.test(t)) { const wc = p.getByRole('button', { name: /What.s counted/ }); if (await wc.count()) { await wc.first().click(); await p.waitForTimeout(600); const row = p.locator('button:visible, [role=button]:visible').filter({ hasText: /^Date & time|Date & time/ }); if (await row.count()) { await row.first().click(); r.via += '+counted'; await p.waitForTimeout(1200); t += ' ' + await grab(); } } } }
      else {
      const l = p.locator('[data-shell-row]:visible, .srail-row:visible').filter({ hasText: re }); const tab = p.locator('[data-shell-tabs] [role=tab], [data-shell-tabs] button').filter({ hasText: /Your plan/ });
      if (await l.count()) await l.first().click(); else if (await tab.count()) { await tab.first().click(); await p.waitForTimeout(500); const s = p.locator('[data-yp-section]:visible, [data-plan-row]:visible, button:visible').filter({ hasText: re }); if (await s.count()) await s.first().click(); } else { const a = p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }); if (await a.count()) { await a.first().click(); await p.waitForTimeout(500); const d = p.locator('.sheet').last().locator('[data-door]').filter({ hasText: re }); if (await d.count()) await d.first().click(); } }
      } await p.waitForTimeout(1200); for (const s of await p.locator('details:not([open]) > summary:visible').all()) await s.click().catch(() => {}); await p.waitForTimeout(300); t += ' ' + await grab();
      r.most = [...new Set((t.match(/Most [a-z ]+ are [a-z-]+/gi) || []))].slice(0, 4); r.bad = [...new Set(t.match(/\b[a-z]+(ys|chs|shs)\b/gi) || [])].filter((w) => /partys|brunchs|showers?s/i.test(w));
      r.errs = errs; r.ok = r.most.length > 0 && r.bad.length === 0 && errs.length === 0;
      await p.screenshot({ path: path.join(OUT, `${W}-${type.replace(/\W+/g, '_')}.jpg`), type: 'jpeg', quality: 50 });
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); r.ok = false; r.errs = errs; }
    res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', JSON.stringify({ W, type, via: r.via, most: r.most, bad: r.bad, errs: r.errs, err: r.error })); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
