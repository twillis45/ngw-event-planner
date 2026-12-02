// #441 batch 5 (spent counts the shopping list; shared safety risks; QA flake). Signed out, made-up E2E_TEST_ plans, non-GET aborted,
// share/clipboard/open stubbed. Ticking a list row / typing what was paid / seeding a "Deposit paid" vendor are local plan edits only.
// The Record payment form is opened and measured, never submitted.  ?elegant=1&parts=new&shell=new at 390 and 1194 (as the PR's spec).
//  tick    : Food → tick 3 → Your money lead "$<list bought> spent" + "est."; path "spent" step "$X so far".
//  paid    : tick one → inline "What you paid for <name>" (≥44px) → 24 (row shows $24, box keeps 24) → 26 replaces it → opened row:
//            box 26, no Low/High end or Back to the estimate, one "Clear what I paid" → lead "$26 spent", no "est.".
//  soft    : Drinks parts priced with their dish read "with the soft drinks", never $0 / "$0–$0".
//  deposit : DJ vendor (contracted, $50 deposit): More → vendors → booking → "Deposit paid — …" (local) → lead "$50 spent".
//  form    : Log a payment → form labels above fields, one left edge (measured, not sent).
//  shared  : Watch Party (cooler bar) → "A guest who has been drinking drives home" + "Food allergies not collected…" under Safety;
//            Thanksgiving (has its own dietary risk) → the shared allergy row is NOT added (one row per hazard).
//   [CASES=...] node livecheck/batch-441.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = process.argv[2] || 'batch441'; fs.mkdirSync(OUT, { recursive: true });
const ROOT = 'https://events.noguessworksystems.com/hostv2/?noanalytics=1&elegant=1';
const CASES = (process.env.CASES || 'tick,paid,soft,deposit,form,shared').split(',');
const day = (n) => { const d = new Date(Date.now() - 5 * 3600e3); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const quiet = () => { const d = new Date(Date.now() + 30 * 864e5); while (d.getDay() !== 2 || (d.getMonth() === 11 && d.getDate() > 15) || (d.getMonth() === 0 && d.getDate() < 3)) d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); };
const PLAN = { id: 'E2E_TEST_ws441', name: 'E2E_TEST_ Rosa’s 40th', type: 'Birthday Party', createdAt: day(-12), date: quiet(), guestMode: 'count', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, foodChoices: { food_style: 'Cook/grill yourself' } };
const DJ = { id: 'dj', name: 'Sable & Sound', category: 'DJ', status: 'Contracted', cost: 200, depositAmt: 50, email: 'dj@example.com', phone: '(555) 010-2200' };
const WP = { id: 'E2E_TEST_wp441', name: 'E2E_TEST_ Game day', type: 'Watch Party', date: day(12), startTime: '16:00', startTimeSource: 'host', createdAt: day(-5), venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX', guestMode: 'count', guestEstimate: 30, guestCountSource: 'host', guests: [], vendors: [], budget: [], totalBudget: 3000, foodChoices: { potluck: 'Host provides all', alcohol: 'Full cooler bar' }, timeline: [] };
const TG = { id: 'E2E_TEST_tg441', name: 'E2E_TEST_ Thanksgiving at ours', type: 'Thanksgiving Hosting', createdAt: day(-10), date: day(30), startTime: '15:00', startTimeSource: 'host', venueKind: 'home', venue: 'Home', venueCity: 'Springfield, VA', guestMode: 'count', guestEstimate: 14, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [] };
let ok = 0, n = 0; const rows = []; const log = (r) => { n++; if (r.ok) ok++; rows.push(r); console.log((r.ok ? 'ok ' : 'BAD') + ' ' + r.case + ' ' + JSON.stringify(r)); };
const usd = (x) => '$' + x.toLocaleString('en-US', { maximumFractionDigits: 2 });
(async () => { const b = await chromium.launch();
  const page = async (W, H, ev, qs) => { const c = await b.newContext({ viewport: { width: W, height: H } }); const posts = [];
    await c.route('**/*', (rt) => { const m = rt.request().method(); if (['GET', 'HEAD', 'OPTIONS'].includes(m)) return rt.continue(); posts.push(m + ' ' + new URL(rt.request().url()).host); return rt.abort(); });
    await c.addInitScript((e) => { navigator.share = async () => {}; window.open = () => null; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (x) {}
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
    const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120))); await p.goto(ROOT + qs, { waitUntil: 'networkidle', timeout: 45000 }); await p.waitForTimeout(1500); return { c, p, errs, posts }; };
  const door = async (p, re) => { for (const sel of ['[data-shell-row]:visible', '.srail-row:visible']) { const l = p.locator(sel).filter({ hasText: re }); if (await l.count()) { await l.first().click({ timeout: 6000 }); return sel; } }
    const tab = p.locator('[data-shell-tabs] [role=tab], [data-shell-tabs] button').filter({ hasText: /Your plan/ });
    if (await tab.count()) { await tab.first().click(); await p.waitForTimeout(500); const s = p.locator('[data-yp-section]:visible, [data-yp-part]:visible').filter({ hasText: re }); if (await s.count()) { await s.first().click(); return 'tab'; } }
    const all = p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' });
    if (await all.count()) { await all.first().click(); await p.waitForTimeout(500); const d = p.locator('.sheet').last().locator('.sl-row, [data-door]').filter({ hasText: re }); if (await d.count()) { await d.first().click(); return 'all'; } }
    return null; };
  const closeAll = async (p) => { for (let i = 0; i < 4 && await p.locator('.sheet[role="dialog"], [data-parts-kit]').count(); i++) { await p.evaluate(() => { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); }); await p.keyboard.press('Escape'); await p.waitForTimeout(300); } };
  const money = async (p) => { await closeAll(p); await door(p, /^\s*Your money/i); await p.waitForTimeout(900); const kit = p.locator('[data-parts-kit="money"]').first(); await kit.waitFor({ state: 'visible', timeout: 8000 }); return kit; };
  const lead = async (kit) => (await kit.locator('[data-part-lead]').first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
  const foodSheet = async (p, grp) => { await closeAll(p); await door(p, /^\s*(The spread|Food)/i); await p.waitForTimeout(900); await p.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click({ timeout: 8000 }); await p.waitForTimeout(700);
    const sh = p.locator('.sheet[role="dialog"]').last(); const g = sh.getByRole('button', { name: new RegExp('^' + grp + ' \\d+ of \\d+ bought') }); if (await g.count()) { await g.first().click(); await p.waitForTimeout(400); } return sh; };
  const cart = async (p) => (await p.locator('.ftotal-r').first().innerText().catch(() => '')).replace(/\s+/g, ' ');
  const tidy = (r, errs, posts) => ({ ...r, errs, posts: posts.filter((y) => !/sentry|cloudflare/i.test(y)) });
  const QS = '&parts=new&shell=new';
  for (const [W, H] of [[390, 844], [1194, 834]]) {
    if (CASES.includes('tick')) { const { c, p, errs, posts } = await page(W, H, PLAN, QS); const r = { case: 'tick', W };
      try { r.lead0 = await lead(await money(p)); const sh = await foodSheet(p, 'Food'); const marks = sh.locator('button[aria-label^="Mark "][aria-label$=" bought"]');
        for (let i = 0; i < 3; i++) { await marks.first().click(); await p.waitForTimeout(300); } r.bar = await cart(p); const m = r.bar.match(/\$([\d,]+(?:\.\d\d)?)/); r.cart = m ? +m[1].replace(/,/g, '') : 0;
        const kit = await money(p); r.lead = await lead(kit); if (W === 390) await p.screenshot({ path: path.join(OUT, `tick-${W}.jpg`), type: 'jpeg', quality: 55 });
      } catch (e) { r.err = String(e).slice(0, 140); }
      r.ok = !r.err && r.cart > 0 && (r.lead || '').includes(usd(r.cart) + ' spent') && /est\./.test(r.lead || '') && !errs.length; log(tidy(r, errs, posts)); await c.close(); }
    if (CASES.includes('paid')) { const { c, p, errs, posts } = await page(W, H, PLAN, QS); const r = { case: 'paid', W };
      try { const sh = await foodSheet(p, 'Food'); const mk = sh.locator('button[aria-label^="Mark "][aria-label$=" bought"]').first(); r.name = (await mk.getAttribute('aria-label')).replace(/^Mark /, '').replace(/ bought$/, '');
        await mk.click(); await p.waitForTimeout(400); const f = sh.getByLabel('What you paid for ' + r.name, { exact: true }); r.field = await f.count();
        if (r.field) { r.fieldH = Math.round((await f.first().boundingBox()).height); await f.first().fill('24'); await f.first().press('Enter'); await p.waitForTimeout(600);
          r.got24 = await sh.locator('.frow.got').first().innerText().then((t) => /\$24/.test(t)).catch(() => false);
          const again = sh.getByLabel('What you paid for ' + r.name, { exact: true }); r.keeps = await again.count() ? await again.first().inputValue() : null;
          if (r.keeps !== null) { await again.first().fill('26'); await again.first().press('Enter'); await p.waitForTimeout(600); }
          r.openedBefore = await sh.locator('[data-food-open]').count();
          const ob = sh.getByRole('button', { name: 'Open ' + r.name, exact: true }); if (await ob.count()) { await ob.first().click(); await p.waitForTimeout(500); const op = sh.locator('[data-food-open]').first();
            r.openVal = await op.locator('.fo-paid').first().inputValue().catch(() => null); r.low = await op.getByRole('button', { name: /^Low end/ }).count(); r.high = await op.getByRole('button', { name: /^High end/ }).count();
            r.backEst = await op.getByRole('button', { name: /Back to the estimate/ }).count(); r.clear = await op.getByRole('button', { name: 'Clear what I paid' }).count();
            if (W === 390) await p.screenshot({ path: path.join(OUT, `paid-open-${W}.jpg`), type: 'jpeg', quality: 60 });
            await op.getByRole('button', { name: 'Close ' + r.name }).first().click().catch(() => {}); await p.waitForTimeout(300); } }
        const kit = await money(p); r.lead = await lead(kit);
      } catch (e) { r.err = String(e).slice(0, 140); }
      r.ok = !r.err && r.field === 1 && r.fieldH >= 44 && r.got24 && r.keeps === '24' && r.openedBefore === 0 && r.openVal === '26' && r.low === 0 && r.high === 0 && r.backEst === 0 && r.clear === 1 && /\$26 spent/.test(r.lead || '') && !/est\./.test(r.lead || '') && !errs.length; log(tidy(r, errs, posts)); await c.close(); }
    if (CASES.includes('soft')) { const { c, p, errs, posts } = await page(W, H, { ...PLAN, guestEstimate: 12, guestCountSource: 'host' }, QS); const r = { case: 'soft', W };
      try { const sh = await foodSheet(p, 'Drinks'); const t = (await sh.innerText()).replace(/\s+/g, ' '); r.with = (t.match(/[^·$]{0,30}with the soft drinks/g) || []).slice(0, 4); r.zeroRange = /\$0–\$0/.test(t);
        r.prices = await sh.locator('.frow .f-price').allInnerTexts().then((a) => a.map((x) => x.replace(/\s+/g, ' ').trim()).slice(0, 10));
      } catch (e) { r.err = String(e).slice(0, 140); }
      r.ok = !r.err && r.with.length > 0 && !r.zeroRange && !errs.length; log(tidy(r, errs, posts)); await c.close(); }
    if (CASES.includes('deposit')) { const { c, p, errs, posts } = await page(W, H, { ...PLAN, vendors: [DJ] }, QS); const r = { case: 'deposit', W };
      try { const kit = await money(p); r.lead0 = await lead(kit); await kit.getByRole('button', { name: 'More' }).first().click(); await p.waitForTimeout(400);
        await p.locator('[data-more] [data-row="vendors"]').first().click(); await p.waitForTimeout(800); const sh = p.locator('.sheet[role="dialog"]').last();
        await sh.locator('[data-vaction="booking"]').first().click(); await p.waitForTimeout(400); await sh.getByRole('button', { name: /^Deposit paid — / }).first().click(); await p.waitForTimeout(600);
        r.depositPaid = await p.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].vendors[0].depositPaid); r.markChip = await sh.getByRole('button', { name: 'Mark deposit paid' }).count();
        r.lead = await lead(await money(p)); } catch (e) { r.err = String(e).slice(0, 140); }
      r.ok = !r.err && /\$0 spent/.test(r.lead0 || '') && r.depositPaid === true && r.markChip === 0 && /\$50 spent/.test(r.lead || '') && !errs.length; log(tidy(r, errs, posts)); await c.close(); }
    if (CASES.includes('form')) { const { c, p, errs, posts } = await page(W, H, PLAN, QS); const r = { case: 'form', W };
      try { const kit = await money(p); r.action = (await kit.locator('[data-part-action]').first().innerText()).trim(); await kit.locator('[data-part-action]').first().click(); await p.waitForTimeout(800);
        const form = p.locator('.sheet[role="dialog"]').last().locator('form').filter({ has: p.getByLabel('Payment amount') }).first();
        r.geo = await form.evaluate((f) => [...f.querySelectorAll('label')].filter((l) => l.querySelector('input, select')).map((l) => { const c = l.querySelector('input, select'); const cb = c.getBoundingClientRect();
          const rg = document.createRange(); rg.selectNodeContents(l.firstChild); const tb = rg.getBoundingClientRect(); return { text: (l.firstChild.textContent || '').trim().slice(0, 20), textLeft: Math.round(tb.left), textBottom: Math.round(tb.bottom), ctrlLeft: Math.round(cb.left), ctrlTop: Math.round(cb.top) }; }));
        await p.screenshot({ path: path.join(OUT, `form-${W}.jpg`), type: 'jpeg', quality: 55 }); await p.keyboard.press('Escape');
      } catch (e) { r.err = String(e).slice(0, 140); }
      const g = (r.geo || []).filter((x) => x.textBottom !== null); const left = g.length ? g[0].ctrlLeft : 0;
      r.ok = !r.err && g.length >= 2 && g.every((x) => x.textBottom <= x.ctrlTop + 1 && Math.abs(x.textLeft - x.ctrlLeft) <= 1 && Math.abs(x.ctrlLeft - left) <= 1) && !errs.length; log(tidy(r, errs, posts)); await c.close(); }
    if (CASES.includes('shared')) for (const [lbl, ev] of [['watch', WP], ['thanksgiving', TG]]) { const { c, p, errs, posts } = await page(W, H, ev, '&parts=new'); const r = { case: 'shared', W, lbl };
      try { await door(p, /^\s*What could go wrong/i); await p.waitForTimeout(1500); const scope = (await p.locator('[data-parts-kit="risks"]').count()) ? p.locator('[data-parts-kit="risks"]').first() : p.locator('.sheet').last();
        const t = (await scope.innerText()).replace(/\s+/g, ' '); const L = ['Safety — plan this first', 'Worth planning now', 'Keep an eye on it', 'Minor'];
        const under = (nd) => { const i = t.toLowerCase().indexOf(nd.toLowerCase()); if (i < 0) return null; const after = t.slice(i, i + nd.length + 70); const fl = L.map((x) => [x, after.indexOf(x)]).filter((x) => x[1] >= 0).sort((a, b2) => a[1] - b2[1]); if (fl.length) return fl[0][0]; let best = 'none', bi = -1; for (const x of L) { const j = t.lastIndexOf(x, i); if (j > bi) { bi = j; best = x; } } return best; };
        r.drives = under('drinking drives home'); r.allergy = under('Food allergies not collected'); r.foodTemp = under('sits out too long'); r.dietaryOwn = under('dietary need');
      } catch (e) { r.err = String(e).slice(0, 140); }
      const S = 'Safety — plan this first';
      r.ok = !r.err && !errs.length && (lbl === 'watch' ? r.drives === S && (r.allergy === S || r.allergy === null) : r.allergy === null && r.dietaryOwn === S); log(tidy(r, errs, posts)); await c.close(); }
  }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(rows, null, 1)); console.log(`TOTAL ${ok}/${n}`); await b.close(); })();
