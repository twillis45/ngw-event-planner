// #362 Shell S1 (?shell=new): the phone bar's four places, every section row under "Your plan", and the phone's Back.
// Floors per tab: sideways scroll, unnamed controls, targets under 44px. Made-up plan, signed out, writes aborted.
//   [BASE=...] node livecheck/shell-362.cjs <outdir>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const B = process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-shell'); fs.mkdirSync(OUT, { recursive: true });
const EV = { id: 'cust-E2E_TEST_shell', name: 'E2E_TEST_ Thanksgiving at ours', type: 'Thanksgiving', createdAt: '2026-11-20', date: '2026-12-17',
  startTime: '15:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 14, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only',
  rsvpDeadline: '2026-12-07', totalBudget: 900, vendors: [], budget: [], timeline: [], guests: [{ id: 'g0', name: 'Ada Pine', rsvp: 'Yes' }, { id: 'g1', name: 'Bo Reed' }] };
const floors = (p) => p.evaluate(() => { const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && r.bottom > 0 && r.top < innerHeight; };
  const ctl = [...document.querySelectorAll('button, a[href], [role=button], [role=tab], input, select, textarea')].filter(vis);
  const name = (e) => (e.getAttribute('aria-label') || e.innerText || e.value || e.title || '').trim();
  return { sideways: document.documentElement.scrollWidth > innerWidth + 1, controls: ctl.length,
    unnamed: ctl.filter((e) => !name(e) && e.type !== 'hidden').map((e) => e.outerHTML.slice(0, 80)).slice(0, 4),
    small: ctl.filter((e) => { const r = e.getBoundingClientRect(); return (r.height < 44 && r.width < 44) || r.height < 24; }).map((e) => name(e).slice(0, 30) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)).slice(0, 6) }; });
(async () => { const b = await chromium.launch(); const res = [];
  for (const [W, H] of [[390, 844], [834, 1194], [1194, 834]]) { const r = { vp: W + 'x' + H, tabs: {}, sections: [] };
    const c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: W < 1100, isMobile: W === 390 });
    await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    await c.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
    const p = await c.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 120)));
    try { await p.goto(B + 'hostv2/?noanalytics=1&elegant=1&shell=new', { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(2500);
      const bar = p.locator('[data-shell-tabs]'); r.bar = await bar.count() ? await bar.getByRole('button').allInnerTexts() : null; r.oldBar = await p.locator('[data-tt-bar]').count(); r.rail = await p.locator('.srail-row').count();
      if (r.bar) for (const t of r.bar) { await bar.getByRole('button', { name: t, exact: true }).click(); await p.waitForTimeout(900);
        r.tabs[t] = { current: await bar.getByRole('button', { name: t, exact: true }).getAttribute('aria-current'), ...(await floors(p)) };
        await p.screenshot({ path: path.join(OUT, `${W}-tab-${t.replace(/\W+/g, '-')}.jpg`), type: 'jpeg', quality: 50 }); }
      // Your plan: every section row opens something, and Back returns to Your plan.
      if (r.bar) { await bar.getByRole('button', { name: 'Your plan', exact: true }).click(); await p.waitForTimeout(800);
        const rows = p.locator('[data-your-plan] [data-yp-section]'); const n = await rows.count(); r.sectionRows = n;
        for (let i = 0; i < n; i++) { const row = rows.nth(i); const label = (await row.innerText()).split('\n')[0].trim(); const s = { label };
          try { await row.scrollIntoViewIfNeeded(); await row.click(); await p.waitForTimeout(1000);
            s.opened = await p.evaluate(() => [...document.querySelectorAll('#sheet-title, .gk h1, [data-guests-kit] h1, h1, h2')].filter((e) => e.getBoundingClientRect().height).map((e) => e.innerText.trim()).slice(0, 2));
            s.sideways = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
            await p.goBack(); await p.waitForTimeout(900);
            s.backToYourPlan = await p.locator('[data-your-plan]').isVisible().catch(() => false);
            s.tab = await bar.locator('[aria-current="page"]').innerText().catch(() => null);
            if (!s.backToYourPlan) { await bar.getByRole('button', { name: 'Your plan', exact: true }).click().catch(() => {}); await p.waitForTimeout(700); }
          } catch (e) { s.error = String(e.message).split('\n')[0].slice(0, 100); }
          r.sections.push(s); } }
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 150); }
    r.pageErrors = errs; res.push(r);
    const badTabs = Object.entries(r.tabs).filter(([, v]) => v.current !== 'page' || v.sideways || v.unnamed.length).map(([k]) => k);
    const badRows = r.sections.filter((s) => s.error || !s.backToYourPlan || s.sideways).map((s) => s.label + (s.error ? ' ERR' : !s.backToYourPlan ? ' (Back left Your plan)' : ' sideways'));
    console.log(r.vp, 'bar', JSON.stringify(r.bar), 'old', r.oldBar, 'rail', r.rail, '| bad tabs', JSON.stringify(badTabs), '| rows', r.sectionRows, 'bad', JSON.stringify(badRows), '| errs', errs.length, r.error || '');
    for (const [k, v] of Object.entries(r.tabs)) console.log('   tab', k, JSON.stringify({ cur: v.current, ctl: v.controls, side: v.sideways, unnamed: v.unnamed.length, small: v.small }));
    await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
