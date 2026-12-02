// frame-check.cjs: copy of batch-445.cjs with a 'frame' case (CASES=frame): the invite preview iframe loads and renders (for XFO SAMEORIGIN).
// #445 batch 7 (v2026.12.02.12). Signed out, made-up E2E_TEST_ plans, non-GET aborted, share/clipboard/open stubbed.
// Ticks, typed amounts and the receipt split change only the plan in local storage. The payment form is never submitted.
//  nextbar : Game Night sample moved to today: the pinned Next bar's words equal the hero button's words (elegant=1 and =0);
//            at elegant=0 / 860x430 a bar tap opens a sheet, not The Day.
//  risks   : one shared copy each: headcount once; weather only with an outdoor part; vendor-cancels only once one is booked.
//  invite  : Design this page at 1194x834, 834x1194, 1024x1366 in 3 shells: colors wholly on screen, preview >= 60%,
//            colors <=120px under or <=64px beside; from 1024 wide the preview stays on screen at the page's end.
//  paid    : group header money; a receipt total splits across estimated lines ("from your receipt"); What's spent and
//            Log a payment open "Add what you paid" (Payment amount shown, never submitted).
//  eve     : the day before (plan tomorrow): "Next moment ›" unlit and steps the rehearsal, no "Done — next", zero lit,
//            spine caption not amber. With and without ?parts=new.
//   [CASES=...] node livecheck/batch-445.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = process.argv[2] || 'frame-check'; fs.mkdirSync(OUT, { recursive: true });
const ROOT = 'https://events.noguessworksystems.com/hostv2/?noanalytics=1';
const CASES = (process.env.CASES || 'nextbar,risks,invite,paid,eve').split(',');
const day = (n) => { const d = new Date(Date.now() - 5 * 3600e3); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const quiet = () => { const d = new Date(Date.now() + 30 * 864e5); while (d.getDay() !== 2 || (d.getMonth() === 11 && d.getDate() > 15) || (d.getMonth() === 0 && d.getDate() < 3)) d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); };
const VENUE = { venue: 'The Ironwood Room', venueCity: 'Annapolis, MD' };
const base = { createdAt: day(-15), date: quiet(), startTime: '18:00', startTimeSource: 'host', guestMode: 'count', guestEstimate: 20, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [] };
const RISK = {
  indoor: { ...base, id: 'E2E_TEST_ri445', name: 'E2E_TEST_ Supper indoors', type: 'Dinner Party', venueKind: 'venue', venue: 'Elm Court Hall', venueCity: 'Springfield, VA' },
  outdoor: { ...base, id: 'E2E_TEST_ro445', name: 'E2E_TEST_ Yard cookout', type: 'Backyard BBQ', venueKind: 'home', venue: 'Home', venueCity: 'Springfield, VA' },
  booked: { ...base, id: 'E2E_TEST_rb445', name: 'E2E_TEST_ Supper with a DJ', type: 'Dinner Party', venueKind: 'venue', venue: 'Elm Court Hall', venueCity: 'Springfield, VA',
    vendors: [{ id: 'dj', name: 'Sable & Sound', category: 'DJ', status: 'Contracted', cost: 200, email: 'dj@example.com', phone: '(555) 010-2200' }] },
};
const TXT = { headcount: 'Final headcount still not locked', weather: 'Bad weather with no plan for the outdoor part', vendor: 'A vendor you booked cancels or doesn’t show', ice: 'Ice or drinks run out before the end', late: 'Setup runs late and guests walk into an unfinished room', cleanup: 'Cleanup falls on you at the end of the night' };
const INV = { ...base, id: 'E2E_TEST_iv445', name: 'E2E_TEST_ Supper at ours', type: 'Dinner Party', date: day(20), venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA', guestMode: 'list', guestEstimate: 8,
  rsvpCode: 'e2e-test-iv445-code', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: day(10), hostName: 'Dana Lane', hostContact: '(555) 010-2299', deckLine: 'Come hungry, leave happy', guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com' }] };
const PAID = { ...base, id: 'E2E_TEST_pd445', name: 'E2E_TEST_ Rosa’s 40th', type: 'Birthday Party', guestEstimate: 12, totalBudget: 600, foodChoices: { food_style: 'Cook/grill yourself' } };
const EVE = { ...base, id: 'E2E_TEST_ev445', type: 'Birthday', name: 'E2E_TEST_ Settle', date: day(1), guestCount: 20, rosEdited: true,
  ros: [{ id: 'p1', time: '14:00', segment: 'Set up the tables' }, { id: 'p2', time: '18:00', segment: 'Guests arrive' }, { id: 'p3', time: '19:00', segment: 'Dinner' }, { id: 'p4', time: '20:30', segment: 'Cake' }] };
let ok = 0, n = 0; const log = (r) => { n++; if (r.ok) ok++; console.log((r.ok ? 'ok ' : 'BAD') + ' ' + r.case + ' ' + JSON.stringify(r)); };
const LIT = () => { const pr = document.createElement('div'); pr.style.backgroundImage = 'var(--cta-grad)'; document.body.appendChild(pr); const lit = getComputedStyle(pr).backgroundImage; pr.remove();
  return [...document.querySelectorAll('button, a, [role="button"]')].filter((e) => { if (!e.getClientRects().length || e.closest('.sheet, [inert], [aria-hidden="true"], details:not([open]) > :not(summary)')) return false;
    const cs = getComputedStyle(e); return cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.01 && cs.backgroundImage === lit; }).map((e) => (e.innerText || '').trim()); };
(async () => { const b = await chromium.launch();
  const page = async (W, H, seed, qs) => { const c = await b.newContext({ viewport: { width: W, height: H } }); const posts = [];
    await c.route('**/*', (rt) => { const m = rt.request().method(); if (['GET', 'HEAD', 'OPTIONS'].includes(m)) return rt.continue(); posts.push(m + ' ' + new URL(rt.request().url()).host); return rt.abort(); });
    await c.addInitScript((s) => { navigator.share = async () => {}; window.open = () => null; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (x) {}
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      if (s.custom) { localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([s.custom])); localStorage.setItem('ngw-hostv2-last-event', s.custom.id); }
      else { localStorage.setItem('ngw-hostv2-last-event', s.id); if (s.patch) localStorage.setItem('ngw-hostv2-patch-' + s.id, JSON.stringify(s.patch)); }
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', 'light'); }, seed);
    const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120))); await p.goto(ROOT + qs, { waitUntil: 'networkidle', timeout: 45000 }); await p.waitForTimeout(1500); return { c, p, errs, posts }; };
  const tidy = (r, errs, posts) => ({ ...r, errs, posts: posts.filter((y) => !/sentry|cloudflare/i.test(y)) });
  const door = async (p, re) => { for (const sel of ['[data-shell-row]:visible', '.srail-row:visible']) { const l = p.locator(sel).filter({ hasText: re }); if (await l.count()) { await l.first().click({ timeout: 6000 }); return sel; } }
    const menu = p.locator('[data-shell-menu]'); if (await menu.count() && await menu.first().isVisible()) { await menu.first().click(); await p.waitForTimeout(500); const l = p.locator('[data-shell-row]:visible').filter({ hasText: re }); if (await l.count()) { await l.first().click({ timeout: 6000 }); return 'menu'; } }
    const tab = p.locator('[data-shell-tabs] [role=tab], [data-shell-tabs] button').filter({ hasText: /Your plan/ });
    if (await tab.count()) { await tab.first().click(); await p.waitForTimeout(500); const s = p.locator('[data-yp-section]:visible, [data-yp-part]:visible').filter({ hasText: re }); if (await s.count()) { await s.first().click(); return 'tab'; } }
    const all = p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' });
    if (await all.count()) { await all.first().click(); await p.waitForTimeout(500); const d = p.locator('.sheet').last().locator('.sl-row, [data-door]').filter({ hasText: re }); if (await d.count()) { await d.first().click(); return 'all'; } }
    const any = p.getByRole('button', { name: re }).filter({ visible: true }); if (await any.count()) { await any.first().click(); return 'button'; }
    return null; };
  const closeAll = async (p) => { for (let i = 0; i < 4 && await p.locator('.sheet[role="dialog"], [data-parts-kit]').count(); i++) { await p.evaluate(() => { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); }); await p.keyboard.press('Escape'); await p.waitForTimeout(300); } };
  const toDay = async (p) => { const bar = p.locator('[data-tt-bar]').getByRole('button', { name: 'The Day', exact: true }).filter({ visible: true }); const rs = p.locator('.srail [data-rail-stage]').filter({ hasText: 'The Day', visible: true });
    if (await bar.count()) await bar.first().click(); else if (await rs.count()) await rs.first().click(); else await p.getByRole('button', { name: 'The Day', exact: true }).filter({ visible: true }).first().click(); await p.waitForTimeout(1800); };

  if (CASES.includes('nextbar')) for (const el of ['1', '0']) for (const [W, H] of [[860, 430], [390, 844], [1194, 834]]) for (const qs of ['', '&shell=new']) {
    const { c, p, errs, posts } = await page(W, H, { id: 'test-two-days', patch: { date: day(0), ...VENUE } }, `&elegant=${el}&theme=light` + qs); const r = { case: 'nextbar', el, W, qs: qs || '-' };
    try { r.words = await p.evaluate(() => { const card = document.querySelector('.hero .hero-card') || document.querySelector('.hero .hzone'); if (!card) return null; const c = [...card.querySelectorAll('.cta')].filter((x) => x.getClientRects().length); const a = c.find((x) => !x.matches('.soft, .ghost')) || c[0]; return a ? a.innerText.replace(/\s+/g, ' ').trim() : null; });
      const bar = p.locator('.next-bar'); for (let i = 0; i < 40 && !(await bar.isVisible().catch(() => false)); i++) { await p.evaluate(() => { for (const el of [document.scrollingElement, document.querySelector('.app'), ...document.querySelectorAll('[data-shell-pane], main')]) if (el) el.scrollTop += 80; }); await p.mouse.move(Math.min(200, W / 2), 200); await p.mouse.wheel(0, 120); await p.waitForTimeout(120); }
      r.barUp = await bar.isVisible().catch(() => false); r.title = r.barUp ? (await bar.locator('.nb-title').innerText()).replace(/\s+/g, ' ').trim() : null;
      if (r.barUp && el === '0' && W === 860) { await bar.click(); await p.waitForTimeout(900); r.sheet = await p.locator('.sheet').first().isVisible().catch(() => false); r.darkStage = await p.locator('.app.dark-stage').count(); await p.screenshot({ path: path.join(OUT, `nextbar-tap-${W}${qs ? '-sn' : ''}.jpg`), type: 'jpeg', quality: 55 }); }
    } catch (e) { r.err = String(e).slice(0, 160); }
    r.hero = await p.locator('.hero').count().catch(() => null); r.na = !r.err && !r.words && !r.barUp;
    r.ok = !r.err && (r.na || (!!r.words && (!r.barUp || r.title === r.words) && (el !== '0' || W !== 860 || (r.barUp && r.sheet && r.darkStage === 0)))) && !errs.length; log(tidy(r, errs, posts)); await c.close(); }

  if (CASES.includes('risks')) for (const [lbl, ev] of Object.entries(RISK)) for (const [W, H] of [[390, 844], [1194, 834], [1440, 900]]) for (const qs of ['&elegant=1', '&elegant=1&parts=new']) {
    const { c, p, errs, posts } = await page(W, H, { custom: ev }, qs); const r = { case: 'risks', lbl, W, qs };
    try { r.door = await door(p, /^\s*What could go wrong/i); await p.waitForTimeout(1500);
      const scope = (await p.locator('[data-parts-kit="risks"]').count()) ? p.locator('[data-parts-kit="risks"]').first() : p.locator('.sheet').last();
      for (const s of await scope.locator('[aria-expanded="false"]').all()) { if (/covered|more|show/i.test(await s.innerText().catch(() => ''))) { await s.click().catch(() => {}); await p.waitForTimeout(200); } }
      const t = (await scope.innerText()).replace(/\s+/g, ' '); r.count = Object.fromEntries(Object.entries(TXT).map(([k, v]) => [k, t.split(v).length - 1]));
      r.open = (t.match(/(\d+) open/) || [])[1] || null; if (W === 390) await p.screenshot({ path: path.join(OUT, `risks-${lbl}-${W}${qs.includes('parts') ? '-parts' : ''}.jpg`), type: 'jpeg', quality: 50 });
    } catch (e) { r.err = String(e).slice(0, 160); }
    const k = r.count || {}; r.ok = !r.err && Object.values(k).every((x) => x <= 1) && k.headcount === 1 && (lbl === 'outdoor' ? k.weather === 1 : k.weather === 0) && (lbl === 'booked' ? k.vendor === 1 : k.vendor === 0) && !errs.length;
    log(tidy(r, errs, posts)); await c.close(); }


  if (CASES.includes('frame')) for (const qs of ['&elegant=1', '&elegant=1&parts=new', '&elegant=1&shell=new&parts=new']) for (const [W, H] of [[390, 844], [1194, 834]]) for (const design of [false, true]) {
    const { c, p, errs, posts } = await page(W, H, { custom: INV }, qs); const r = { case: 'frame', W, qs, view: design ? 'design' : 'your-invite' };
    try { r.door = await door(p, /^\s*Guests/i); await p.waitForTimeout(900); await p.locator('[data-guests-kit]').getByText('Your invite', { exact: true }).first().click({ timeout: 8000 }); await p.waitForTimeout(500);
      if (design) await p.locator('[data-guests-kit] [data-open-design]').first().click({ timeout: 8000 });
      const fr = p.locator('iframe[data-invite-preview]').filter({ visible: true }).first(); await fr.scrollIntoViewIfNeeded({ timeout: 10000 }); await p.waitForTimeout(4000);
      const f = await (await fr.elementHandle()).contentFrame(); r.src = (await fr.getAttribute('src') || '').slice(0, 80); r.frameUrl = f ? f.url().slice(0, 90) : null;
      r.text = f ? await f.evaluate(() => (document.body && document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 80)).catch((e) => 'ERR ' + String(e).slice(0, 60)) : null;
      r.len = f ? await f.evaluate(() => (document.body && document.body.innerText || '').length).catch(() => 0) : 0;
      await p.screenshot({ path: path.join(OUT, `frame-${r.view}-${W}${qs.replace(/[&=]/g, '_')}.jpg`), type: 'jpeg', quality: 50 });
    } catch (e) { r.err = String(e).slice(0, 160); }
    r.ok = !r.err && !!r.frameUrl && !/^chrome-error|about:blank/.test(r.frameUrl) && r.len > 40 && !errs.length; log(tidy(r, errs, posts)); await c.close(); }
  if (CASES.includes('invite')) for (const qs of ['&elegant=1', '&elegant=1&parts=new', '&elegant=1&shell=new&parts=new']) for (const [W, H] of [[1194, 834], [834, 1194], [1024, 1366]]) {
    const { c, p, errs, posts } = await page(W, H, { custom: INV }, qs); const r = { case: 'invite', W, H, qs }; const VIEW = '[data-guests-kit] [data-view="invite-design"]';
    try { r.door = await door(p, /^\s*Guests/i); await p.waitForTimeout(900); await p.locator('[data-guests-kit]').getByText('Your invite', { exact: true }).first().click({ timeout: 8000 }); await p.waitForTimeout(500);
      await p.locator('[data-guests-kit] [data-open-design]').first().click({ timeout: 8000 }); await p.locator(VIEW + ' [data-preview-frame]').waitFor({ state: 'visible', timeout: 10000 }); await p.waitForTimeout(800);
      const where = () => p.evaluate((sel) => { const v = document.querySelector(sel); const pr = v.querySelector('[data-preview-frame]').getBoundingClientRect(); const s = v.querySelector('[role="group"][aria-label="Colors"]').getBoundingClientRect();
        const shown = (x) => Math.max(0, Math.min(x.bottom, innerHeight) - Math.max(x.top, 0)) / x.height; const beside = s.top < pr.bottom && s.bottom > pr.top;
        return { preview: +shown(pr).toFixed(2), colors: +shown(s).toFixed(2), beside, gap: Math.round(beside ? Math.max(pr.left - s.right, s.left - pr.right) : s.top - pr.bottom) }; }, VIEW);
      r.at = await where(); await p.screenshot({ path: path.join(OUT, `invite-${W}x${H}${qs.replace(/[&=]/g, '_')}.jpg`), type: 'jpeg', quality: 50 });
      if (W >= 1024) { await p.locator(VIEW).evaluate((v) => v.scrollTo(0, v.scrollHeight)); await p.waitForTimeout(300); r.end = await where(); }
    } catch (e) { r.err = String(e).slice(0, 160); }
    const a = r.at || {}; r.ok = !r.err && a.colors >= 0.99 && a.preview >= 0.6 && (a.beside ? a.gap >= 0 && a.gap <= 64 : a.gap >= 0 && a.gap <= 120) && (W < 1024 || (r.end && r.end.preview >= 0.6)) && !errs.length;
    log(tidy(r, errs, posts)); await c.close(); }

  if (CASES.includes('paid')) for (const [W, H] of [[390, 844], [1194, 834], [1440, 900]]) {
    const openList = async (p) => { await closeAll(p); await door(p, /^\s*(The spread|Food)/i); await p.waitForTimeout(900); await p.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click({ timeout: 8000 }); await p.waitForTimeout(700);
      const sh = p.locator('.sheet[role="dialog"]').last(); const g = sh.locator('button').filter({ hasText: 'Food' }).filter({ hasText: / of \d+ bought/ }).first();
      if (await g.count() && !(await g.evaluate((e) => { const f = e.closest('.fgroup'); return f && f.classList.contains('open'); }))) { await g.click(); await p.waitForTimeout(300); } return sh; };
    const mark = (sh, nm) => sh.getByRole('button', { name: 'Mark ' + nm + ' bought', exact: true }).click();
    const sub = async (sh) => (await sh.locator('.fgroup').filter({ has: sh.page().locator('.fg-label', { hasText: /^Food/ }) }).first().locator('.fg-sub').innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
    // header + receipt
    { const { c, p, errs, posts } = await page(W, H, { custom: PAID }, '&elegant=1&parts=new&shell=new'); const r = { case: 'paid-list', W };
      try { const sh = await openList(p); r.h0 = await sub(sh); await mark(sh, 'Chips'); await p.waitForTimeout(300); r.h1 = await sub(sh); r.box1 = await sh.getByLabel('Receipt total', { exact: true }).count();
        await mark(sh, 'Salad'); await mark(sh, 'Veggie tray'); await p.waitForTimeout(300); const box = sh.getByLabel('Receipt total', { exact: true }); r.box3 = await box.count(); r.splitBtn = await sh.getByRole('button', { name: 'Split across 3 items' }).count();
        await box.fill('50'); await sh.getByRole('button', { name: 'Split across 3 items' }).click(); await p.waitForTimeout(600);
        r.cents = await p.evaluate(() => { const ev = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]; const ids = Object.keys(ev.foodGot || {}).filter((k) => ev.foodGot[k]); return [ids.every((id) => (ev.foodReal || {})[id] === true), Math.round(ids.reduce((t, id) => t + ev.foodLocked[id], 0) * 100)]; });
        r.bar = (await p.locator('.ftotal-r').first().innerText()).replace(/\s+/g, ' ').trim(); const chips = sh.locator('.frow.food-row').filter({ has: p.locator('.f-name', { hasText: 'Chips' }) }).first();
        r.chipsPrice = (await chips.locator('.f-price').innerText()).replace(/\s+/g, ' '); r.h3 = await sub(sh);
        await p.screenshot({ path: path.join(OUT, `paid-list-${W}.jpg`), type: 'jpeg', quality: 55 });
      } catch (e) { r.err = String(e).slice(0, 160); }
      r.ok = !r.err && /^0 of 4 bought · \$\d+–\$\d+ est\.$/.test(r.h0) && /^1 of 4 bought · est\. \$\d+ so far$/.test(r.h1) && r.box1 === 0 && r.box3 === 1 && r.splitBtn === 1 && JSON.stringify(r.cents) === '[true,5000]'
        && /^\$50 paid · \$[\d,]+ still to buy$/.test(r.bar) && /from your receipt/.test(r.chipsPrice) && !errs.length; log(tidy(r, errs, posts)); await c.close(); }
    // entry from What's spent and Log a payment
    for (const via of ['spent', 'log']) { const { c, p, errs, posts } = await page(W, H, { custom: PAID }, '&elegant=1&parts=new&shell=new'); const r = { case: 'paid-entry', via, W };
      try { if (via === 'spent') { const sh = await openList(p); await mark(sh, 'Chips'); await mark(sh, 'Salad'); await p.waitForTimeout(300); await closeAll(p); }
        await door(p, /^\s*Your money/i); await p.waitForTimeout(900); const kit = p.locator('[data-parts-kit="money"]').first(); await kit.waitFor({ state: 'visible', timeout: 8000 });
        if (via === 'spent') { const fold = kit.locator('[data-path-fold] button'); if (await fold.count() && (await fold.first().getAttribute('aria-expanded')) !== 'true') await fold.first().click(); await kit.locator('[data-step="spent"]').first().click(); }
        else { r.action = (await kit.locator('[data-part-action]').first().innerText()).trim(); await kit.locator('[data-part-action]').first().click(); }
        await p.waitForTimeout(800); const entry = p.locator('.sheet[role="dialog"]').last().locator('[data-paid-entry]'); r.entry = await entry.count();
        if (r.entry) { r.head = await entry.getByRole('heading', { name: 'Add what you paid' }).count(); r.chips = await entry.getByLabel('What you paid for Chips', { exact: true }).count(); r.salad = await entry.getByLabel('What you paid for Salad', { exact: true }).count();
          r.else = await entry.getByRole('heading', { name: 'Something else' }).count(); r.amount = await entry.getByLabel('Payment amount').count();
          if (via === 'spent') { await entry.getByLabel('Receipt total', { exact: true }).fill('20'); await entry.getByRole('button', { name: 'Split across 2 items' }).click(); await p.waitForTimeout(500);
            r.saladRow = (await entry.locator('.pe-row', { hasText: 'Salad' }).first().innerText()).replace(/\s+/g, ' '); const ch = entry.getByLabel('What you paid for Chips', { exact: true }); await ch.fill('8'); await ch.press('Enter'); await p.waitForTimeout(500);
            r.chipsRow = (await entry.locator('.pe-row', { hasText: 'Chips' }).first().innerText()).replace(/\s+/g, ' '); }
          await p.screenshot({ path: path.join(OUT, `paid-entry-${via}-${W}.jpg`), type: 'jpeg', quality: 55 }); }
      } catch (e) { r.err = String(e).slice(0, 160); }
      r.ok = !r.err && r.entry === 1 && r.head === 1 && (via === 'log' ? r.action === 'Log a payment' : r.chips === 1 && r.salad === 1) && r.else === 1 && r.amount >= 1 && (via !== 'spent' || (/from your receipt/.test(r.saladRow) && /you paid/.test(r.chipsRow))) && !errs.length;
      log(tidy(r, errs, posts)); await c.close(); } }

  if (CASES.includes('eve')) for (const qs of ['&elegant=1', '&elegant=1&parts=new', '&elegant=1&shell=new', '&elegant=1&shell=new&parts=new']) for (const [W, H] of [[390, 844], [1194, 834], [1440, 900]]) {
    const { c, p, errs, posts } = await page(W, H, { custom: EVE }, qs); const r = { case: 'eve', W, qs };
    try { await toDay(p);
      if (qs.includes('parts=new')) { const keys = await p.locator('[data-dayof-item]').evaluateAll((els) => els.map((e) => e.getAttribute('data-dayof-item'))); r.ticked = keys.length;
        await p.evaluate((ks) => { const all = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events')); all[0].safetyChecked = Object.fromEntries(ks.map((k) => [k, true])); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify(all)); }, keys);
        await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(1500); if (!(await p.locator('[data-day-spine]').count())) await toDay(p); }
      r.doneNext = await p.getByRole('button', { name: /^Done — next$/ }).count(); const step = p.getByRole('button', { name: 'Next moment ›' }); r.step = await step.count();
      r.lit = await p.evaluate(LIT);
      r.caption = await p.locator('[data-day-spine] [data-spine-caption]').first().evaluate((el) => { const pr = document.createElement('span'); pr.style.color = 'var(--warn)'; el.parentElement.appendChild(pr); const w = getComputedStyle(pr).color; pr.remove(); return { text: el.innerText.trim(), color: getComputedStyle(el).color, warn: w }; }).catch(() => null);
      if (W !== 1194) await p.screenshot({ path: path.join(OUT, `eve-${W}${qs.replace(/[&=]/g, '_')}.jpg`), type: 'jpeg', quality: 50 });
      if (r.step) { await step.first().scrollIntoViewIfNeeded(); await step.first().click(); await p.waitForTimeout(500); r.stepped = await p.getByText('Guests arrive.').first().isVisible().catch(() => false); }
    } catch (e) { r.err = String(e).slice(0, 160); }
    r.ok = !r.err && r.doneNext === 0 && r.step >= 1 && r.stepped && (r.lit || []).length === 0 && r.caption && r.caption.color !== r.caption.warn && !errs.length; log(tidy(r, errs, posts)); await c.close(); }
  console.log(`DONE ${ok}/${n}`); await b.close(); })();
