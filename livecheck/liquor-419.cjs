// #419: a full bar buys the liquor. Signed out, made-up E2E_TEST_ Watch Party plans, non-GET aborted, share/clipboard/open stubbed.
//  host   : Host provides all + "Full cooler bar" → Food › Drinks lists "Liquor for the bar" + "Mixers for the bar", no garnish;
//           Your money › Bar / Beverage is above the same plan with "Beer + soda + water".
//  byob   : BYOB → no "Liquor for the bar" anywhere in the Food sheet.
//  guests : Host feeds, guests bring drinks + Full cooler bar → liquor in Bringing, not in Drinks; bar line equals the beer pick's.
//   node livecheck/liquor-419.cjs <out>   (SIZES=390,1194,1440,1920  QSS=",&shell=new")
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = process.argv[2] || 'liquor419'; fs.mkdirSync(OUT, { recursive: true });
const BASE = 'https://twillis45.github.io/ngw-event-planner/hostv2/?noanalytics=1&elegant=1';
const SIZES = (process.env.SIZES || '390,1194,1440,1920').split(',').map(Number); const HT = { 390: 844, 1194: 834, 1440: 900, 1920: 1080 };
const QSS = (process.env.QSS ?? ',&shell=new').split(',');
const day = (n) => { const d = new Date(Date.now() - 5 * 3600e3); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const seed = (id, foodChoices) => ({ id, name: 'E2E_TEST_ Game day', type: 'Watch Party', date: day(12), startTime: '16:00', startTimeSource: 'host', createdAt: day(-5),
  venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX', guestMode: 'count', guestEstimate: 30, guestCountSource: 'host', guests: [], vendors: [], budget: [], totalBudget: 3000, foodChoices, timeline: [] });
async function open(p, name) { const re = new RegExp('^\\s*' + name.replace(/[?]/g, '\\?'), 'i'); const t = 6000;
  if (await p.locator('.sheet').count()) { await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
  for (const sel of ['[data-shell-row]:visible', '.srail-row:visible']) { const l = p.locator(sel).filter({ hasText: re }); if (await l.count()) { await l.first().click({ timeout: t }); return sel; } }
  const tab = p.locator('[data-shell-tabs] [role=tab], [data-shell-tabs] button').filter({ hasText: /Your plan/ });
  if (await tab.count()) { await tab.first().click({ timeout: t }); await p.waitForTimeout(500); const s = p.locator('[data-yp-section]:visible, [data-yp-part]:visible').filter({ hasText: re }); if (await s.count()) { await s.first().click({ timeout: t }); return 'shell-tab'; } }
  const all = p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' });
  if (await all.count()) { await all.first().click({ timeout: t }); await p.waitForTimeout(500); const d = p.locator('.sheet').last().locator('.sl-row, [data-door]').filter({ hasText: re }); if (await d.count()) { await d.first().click({ timeout: t }); return 'all-sections'; } }
  const eb = p.locator('.ev-eyebrow'); if (await eb.count()) { await eb.first().click({ timeout: t }); await p.locator('.sheet').last().getByText('Jump to a section', { exact: false }).first().click({ timeout: t }); await p.waitForTimeout(400);
    await p.locator('.sheet').last().locator('.sl-row, [data-door]').filter({ hasText: re }).first().click({ timeout: t }); return 'eyebrow'; }
  return null; }
const clean = (s) => (s || '').replace(/\s+/g, ' ');
async function food(p) { const how = await open(p, 'Food, drinks'); await p.waitForTimeout(1200); const sh = p.locator('.sheet').last();
  const g = sh.locator('.fgroup', { has: p.locator('.fg-label', { hasText: /^Drinks/ }) }).first(); let drinks = '';
  if (await g.count()) { if (!(await g.evaluate((n) => n.classList.contains('open')))) await g.locator('.fg-head').click(); await p.waitForTimeout(500); drinks = clean(await g.innerText()); }
  const b = sh.locator('[data-food-section="bringing"]').first(); const bringing = (await b.count()) ? clean(await b.innerText()) : '';
  const all = clean(await sh.innerText()); return { how, drinks, bringing, all }; }
async function bar(p) { if (await p.locator('.sheet').count()) { await p.keyboard.press('Escape'); await p.waitForTimeout(400); }
  await open(p, 'Your money'); await p.waitForTimeout(1200); const row = p.locator('.sheet').last().getByRole('button', { name: 'Open Bar / Beverage' });
  if (!(await row.count())) return 0; const m = (await row.first().innerText()).replace(/,/g, '').match(/\$(\d+)/); return m ? +m[1] : 0; }
const lines = (t) => (t.match(/(Liquor|Mixers|Garnish) for the bar[^$]{0,40}(\$[\d,]+(–\$?[\d,]+)?)?/g) || []);
(async () => { const b = await chromium.launch(); let ok = 0, n = 0; const rows = [];
  for (const W of SIZES) for (const qs of QSS) for (const cs of (process.env.CASES || 'host,byob,guests,dinner').split(',')) {
    const fc = cs === 'host' ? { potluck: 'Host provides all', alcohol: 'Full cooler bar' } : cs === 'byob' ? { potluck: 'Host provides all', alcohol: 'BYOB' } : { potluck: 'Host feeds, guests bring drinks', alcohol: 'Full cooler bar' };
    const ev = cs === 'dinner' ? { ...seed('E2E_TEST_l419-dinner', { alcohol: 'Host provides full bar' }), type: 'Dinner Party', name: 'E2E_TEST_ Supper', guestEstimate: 12 } : seed(`E2E_TEST_l419-${cs}`, fc); const c = await b.newContext({ viewport: { width: W, height: HT[W] } }); const posts = [];
    await c.route('**/*', (rt) => { const m = rt.request().method(); if (['GET', 'HEAD', 'OPTIONS'].includes(m)) return rt.continue(); posts.push(m + ' ' + new URL(rt.request().url()).host); return rt.abort(); });
    await c.addInitScript((e) => { navigator.share = async () => {}; window.open = () => null; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (x) {}
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
    const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120))); const r = { W, qs, cs };
    try { await p.goto(BASE + qs, { waitUntil: 'networkidle', timeout: 45000 }); await p.waitForTimeout(1500);
      const f = await food(p); r.how = f.how; r.drinkLines = lines(f.drinks); r.drinksHead = f.drinks.slice(0, 160); r.bringLines = lines(f.bringing); r.anyLiquor = /Liquor for the bar/.test(f.all);
      r.syrupBitters = (f.all.match(/[^.|]{0,50}(syrup|bitters)[^.|]{0,30}/gi) || []).slice(0, 4);
      r.capsInDrinks = [...new Set((f.drinks.match(/\b[A-Z]{4,}\b/g) || []))];
      if (/Liquor for the bar/.test(f.drinks)) { const row = p.locator('.sheet').last().locator('.fgroup.open').getByText(/Liquor for the bar/).first();
        try { await row.click({ timeout: 4000 }); await p.waitForTimeout(800); const t = clean(await p.locator('.sheet').last().innerText()); r.detail = (t.match(/About one 750ml[^]{0,220}/) || [null])[0];
          r.capsInDetail = [...new Set((t.match(/\b[A-Z]{4,}\b/g) || []))]; if (W === 390) await p.screenshot({ path: path.join(OUT, `${cs}-${W}${qs ? '-shellnew' : ''}-liquor.jpg`), type: 'jpeg', quality: 60 });
          await p.keyboard.press('Escape'); await p.waitForTimeout(300); } catch (e) { r.detailErr = String(e).slice(0, 80); } }
      if (W === 390 || W === 1194) await p.screenshot({ path: path.join(OUT, `${cs}-${W}${qs ? '-shellnew' : ''}.jpg`), type: 'jpeg', quality: 60 });
      r.bar = await bar(p);
      if (cs === 'host' || cs === 'guests') { await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events')); l[0].foodChoices.alcohol = 'Beer + soda + water'; localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify(l)); });
        await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(1500); r.barBeer = await bar(p); }
    } catch (e) { r.err = String(e).slice(0, 160); }
    const d = (r.drinkLines || []).join(' | ');
    r.ok = !r.err && !errs.length && (cs === 'host' ? /Liquor for the bar/.test(d) && /Mixers for the bar/.test(d) && !/Garnish/.test(d) && r.barBeer > 0 && r.bar > r.barBeer
      : cs === 'dinner' ? /Liquor for the bar/.test(d) && /Mixers for the bar/.test(d) && /Garnish for the bar/.test(d)
      : cs === 'byob' ? !r.anyLiquor : /Liquor for the bar/.test((r.bringLines || []).join(' ')) && !/Liquor for the bar/.test(d) && r.bar === r.barBeer);
    r.errs = errs; r.posts = posts.filter((x) => !/sentry|cloudflare/i.test(x)); n++; if (r.ok) ok++;
    console.log((r.ok ? 'ok ' : 'BAD'), cs, W, qs || '-', JSON.stringify({ how: r.how, drinks: r.drinkLines, drinksHead: r.drinksHead, bringing: r.bringLines, anyLiquor: r.anyLiquor, bar: r.bar, barBeer: r.barBeer, syrupBitters: r.syrupBitters, capsInDrinks: r.capsInDrinks, capsInDetail: r.capsInDetail, detail: r.detail, detailErr: r.detailErr, errs, err: r.err, posts: r.posts }));
    rows.push(r); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(rows, null, 1)); console.log(`TOTAL ${ok}/${n}`); await b.close(); })();
