// #375 "Pay via" shows once: a booked vendor with a balance and a Venmo handle shows exactly one "Pay via Venmo" link
// on its card (it rendered twice). Counts the links and reads their href; never clicks them (no payment page opens).
// Made-up plan, signed out, writes aborted.   [BASE=...] [WIDTHS=390,1194,1440,1920] [QSS='|&shell=new&parts=new'] node livecheck/payonce-375.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const B = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + 'hostv2/?noanalytics=1&elegant=1';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-payonce'); fs.mkdirSync(OUT, { recursive: true });
const WIDTHS = (process.env.WIDTHS || '390,1194,1440,1920').split(',').map(Number); const QSS = (process.env.QSS ?? '|&shell=new&parts=new').split('|');
const H = { 390: 844, 1194: 834, 1440: 900, 1920: 1080 };
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const EV = { id: 'E2E_TEST_payonce', name: 'E2E_TEST_ Pay once wedding', type: 'Wedding', date: day(21), createdAt: day(-9), guestMode: 'count', guestCount: 80, totalBudget: 40000,
  budget: [], guests: [], timeline: [], vendors: [{ id: 'v1', name: 'E2E_TEST_ Fired Up', category: 'Catering', status: 'Deposit Paid', cost: 9000, depositAmt: 2000,
    contact: 'chef@example.com', contractSigned: true, depositPaid: true, balancePaid: false, venmo: 'example-test' }] };
(async () => { const b = await chromium.launch(); const res = [];
  for (const QS of QSS) for (const W of WIDTHS) { const r = { QS, W };
    const c = await b.newContext({ viewport: { width: W, height: H[W] || 900 }, hasTouch: W < 1000, isMobile: W === 390 });
    await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    await c.addInitScript((e) => { navigator.share = async () => {}; window.open = () => null; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (x) {}
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
    const p = await c.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 100)));
    try { await p.goto(B + QS, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1500);
      const re = /Vendors|People you/i; let how = null;
      for (const sel of ['[data-shell-row]:visible', '.srail-row:visible']) { const l = p.locator(sel).filter({ hasText: re }); if (!how && await l.count()) { await l.first().click(); how = sel; } }
      if (!how) { const t = p.locator('[data-shell-tabs] [role=tab], [data-shell-tabs] button').filter({ hasText: /Your plan/ });
        if (await t.count()) { await t.first().click(); await p.waitForTimeout(500); const s = p.locator('[data-yp-section]:visible').filter({ hasText: re }); if (await s.count()) { await s.first().click(); how = 'shell-tab'; } } }
      if (!how) { const a = p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }); if (await a.count()) { await a.first().click(); await p.waitForTimeout(500); const d = p.locator('.sheet').last().locator('[data-door]').filter({ hasText: re }); if (await d.count()) { await d.first().click(); how = 'doors'; } } }
      r.how = how; await p.waitForTimeout(1200);
      // With ?parts=new People you're hiring is a part page (#374/#379): the vendor's row opens its card.
      if (!(await p.locator('.vcard', { hasText: 'Fired Up' }).count())) { const row = p.locator('[data-part] [data-row], [data-part] button').filter({ hasText: /Fired Up/ }).filter({ hasText: /Catering|Deposit/ }); if (await row.count()) { await row.first().click(); r.viaRow = true; await p.waitForTimeout(1000); } }
      const card = p.locator('.vcard', { hasText: 'Fired Up' }).first(); r.card = await card.count();
      if (r.card) { await card.click().catch(() => {}); await p.waitForTimeout(800);
        r.inCard = await card.evaluate((e) => [...e.querySelectorAll('a')].filter((a) => /^Pay via /.test(a.innerText.trim())).map((a) => a.innerText.trim() + ' ' + (a.getAttribute('href') || '').replace(/^(https?:\/\/[^/]+).*$/, '$1')));
        await card.screenshot({ path: path.join(OUT, `${QS.replace(/\W+/g, '_') || 'plain'}-${W}-card.jpg`), type: 'jpeg', quality: 60 }).catch(() => {}); }
      r.onPage = await p.evaluate(() => [...document.querySelectorAll('a')].filter((a) => a.getBoundingClientRect().height > 0 && /^Pay via /.test(a.innerText.trim())).length);
      r.errs = errs; r.ok = !!r.card && r.inCard.length === 1 && /Venmo/.test(r.inCard[0]) && errs.length === 0;
      await p.screenshot({ path: path.join(OUT, `${QS.replace(/\W+/g, '_') || 'plain'}-${W}.jpg`), type: 'jpeg', quality: 55 });
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); r.ok = false; r.errs = errs; }
    res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', JSON.stringify({ QS: r.QS, W, how: r.how, viaRow: r.viaRow, card: r.card, inCard: r.inCard, onPage: r.onPage, errs: r.errs, err: r.error })); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
