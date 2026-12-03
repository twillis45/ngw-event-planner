// #450 (.14) What could go wrong: every risk's "Plan for this" opens its page; fixes ≤ 2 sentences / 250 chars.
// Signed out, E2E_TEST_ plan, non-GET aborted, share/clipboard/open stubbed. Clicking "Plan for this" only navigates.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = path.resolve(process.argv[2] || 'risk450'); fs.mkdirSync(OUT, { recursive: true });
const MODE = process.env.MODE || 'explore';
const day = (n) => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const EV = { id: 'E2E_TEST_rr450', name: 'E2E_TEST_ Rosa turns 40', type: 'Birthday Party', date: day(24), startTime: '19:00', startTimeSource: 'host', venueKind: 'home', venue: 'Home', venueCity: 'Springfield, VA',
  guestMode: 'count', guestEstimate: 25, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [], foodChoices: { food_style: 'Cook/grill yourself', alcohol: 'Beer & wine' } };
(async () => { const b = await chromium.launch();
  const page = async (W, H, qs) => { const c = await b.newContext({ viewport: { width: W, height: H } }); await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    await c.addInitScript((e) => { navigator.share = async () => {}; window.open = () => null; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (x) {}
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', 'light'); }, EV);
    const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
    await p.goto('https://events.noguessworksystems.com/hostv2/?noanalytics=1&elegant=1' + qs, { waitUntil: 'networkidle', timeout: 45000 }); await p.waitForTimeout(1500); return { c, p, errs }; };
  const openRisks = async (p) => { for (const sel of ['.srail-row:visible', '[data-shell-row]:visible']) { const l = p.locator(sel).filter({ hasText: /What could go wrong/ }); if (await l.count()) { await l.first().click(); return sel; } }
    const all = p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }); if (await all.count()) { await all.first().click(); await p.waitForTimeout(500); await p.locator('.sheet').last().locator('.sl-row, [data-door]').filter({ hasText: /What could go wrong/ }).first().click(); return 'all'; }
    return null; };
  if (MODE === 'explore') { const { c, p } = await page(1194, 834, ''); console.log('how', await openRisks(p)); await p.waitForTimeout(1500);
    const sh = p.locator('.sheet[role="dialog"]').last(); console.log('title', await p.locator('#sheet-title').innerText().catch(() => null));
    console.log((await sh.innerHTML()).replace(/\s+/g, ' ').slice(0, 5000)); await c.close(); }

  if (MODE === 'route') for (const [W, H] of [[1194, 834], [390, 844]]) {
    const { c, p, errs } = await page(W, H, ''); await openRisks(p); await p.waitForTimeout(1500);
    const sh = () => p.locator('.sheet[role="dialog"]').last();
    const expand = async () => { await sh().locator('details.risk-g:not([open]) > summary').evaluateAll((ss) => ss.forEach((s) => s.click())); await p.waitForTimeout(300); };
    await expand();
    const rows = await sh().locator('[data-risk-row]').evaluateAll((els) => els.map((e) => ({ name: e.querySelector('.f-name').childNodes[0].textContent.trim(), fix: (e.querySelector('.grounding') || {}).innerText || '', acts: [...e.querySelectorAll('.actions-row button')].map((x) => x.innerText.trim()) })));
    await p.screenshot({ path: path.join(OUT, `risks-${W}.jpg`), type: 'jpeg', quality: 50 }); await c.close();
    for (const r of rows) { r.sentences = (r.fix.match(/[.!?](\s|$)/g) || []).length; r.chars = r.fix.length; r.W = W;
      if (r.acts.some((a) => /^Plan for this/.test(a))) { const { c, p, errs: e2 } = await page(W, H, ''); await openRisks(p); await p.waitForTimeout(1300);
        await p.locator('.sheet[role="dialog"]').last().locator('details.risk-g:not([open]) > summary').evaluateAll((ss) => ss.forEach((s) => s.click())); await p.waitForTimeout(300);
        const row = p.locator('.sheet[role="dialog"]').last().locator('[data-risk-row]').filter({ hasText: r.name }).first();
        await row.getByRole('button', { name: /Plan for this/ }).click(); await p.waitForTimeout(1500);
        r.landTitle = await p.locator('#sheet-title').last().innerText().catch(() => null); r.landKit = await p.locator('[data-parts-kit]').evaluateAll((k) => k.map((x) => x.getAttribute('data-parts-kit'))).catch(() => []);
        r.landHead = await p.evaluate(() => { const s = [...document.querySelectorAll('.sheet[role="dialog"]')].pop(); const h = s && s.querySelector('h2, h3, [role=heading]'); return h ? h.innerText.slice(0, 50) : null; });
        r.url = p.url().replace(/^.*\?/, '?'); r.body = (await p.evaluate(() => { const s = [...document.querySelectorAll('.sheet[role="dialog"]')].pop(); return (s || document.querySelector('main') || document.body).innerText; })).replace(/\s+/g, ' ').slice(0, 220);
        await p.screenshot({ path: path.join(OUT, `land-${W}-${r.name.slice(0, 20).replace(/\W+/g, '_')}.jpg`), type: 'jpeg', quality: 50 }); r.errs = e2; await c.close(); }
      console.log(JSON.stringify(r)); }
  }
  await b.close(); })();
