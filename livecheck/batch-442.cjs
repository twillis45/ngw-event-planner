// #442 batch 6 (v2026.12.02.11). Signed out, made-up E2E_TEST_ plans, non-GET aborted, share/clipboard/open stubbed.
// Ticking a list row and "Record it" are local plan edits only; nothing is sent.
//  create : + New plan (empty storage) → type a sentence → "What I heard" rows (8 labels, Birthday, Jun 20 – Jun 24, Budget "Add"),
//           field is a textarea that shows it all, the button spans the field and sits on screen; from 1280 the panel sits right of the field.
//           Unreadable sentence → "Which occasion is it?", no button. Past date → button off, the reason right above it.
//           Both shells (default, ?shell=new). No ?parts flag needed: visible for everyone.
//  list   : Food list (?parts=new&shell=new): bar "nothing bought yet" → tick 1 → "$X bought (est.) · $Y still to buy";
//           the bought row reads muted "est. $N" + "bought"; "essential" never on every line of a group of 2+ (Supplies none; Drinks: Soft drinks yes, Beer / wine no).
//  spine  : own timed rows on The Day → [data-day-spine] phases setup/doors/program, with and without ?parts=new.
//  after  : past plan: ?parts=new → After is a path ("How it landed.", one button "Write the thank-yous", 4 steps);
//           no flag → the old stage ([data-gift-log]), no [data-part="after"]; empty "Record it" → "Add a count", nothing recorded.
//   [CASES=...] node livecheck/batch-442.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = process.argv[2] || 'batch442'; fs.mkdirSync(OUT, { recursive: true });
const ROOT = 'https://events.noguessworksystems.com/hostv2/?noanalytics=1&elegant=1';
const CASES = (process.env.CASES || 'create,list,spine,after').split(',');
const day = (n) => { const d = new Date(Date.now() - 5 * 3600e3); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const quiet = () => { const d = new Date(Date.now() + 30 * 864e5); while (d.getDay() !== 2 || (d.getMonth() === 11 && d.getDate() > 15) || (d.getMonth() === 0 && d.getDate() < 3)) d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); };
const SENT = "Mom's 80th birthday in Santa Fe, NM, 30 people, June 20 to June 24, sit-down lunch, she uses a walker, and a mariachi band";
const LIST = { id: 'E2E_TEST_l442', name: 'E2E_TEST_ Rosa’s 40th', type: 'Birthday Party', createdAt: day(-12), date: quiet(), guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, foodChoices: { food_style: 'Cook/grill yourself' } };
const SPINE = { id: 'E2E_TEST_s442', type: 'Birthday', name: 'E2E_TEST_ Spine', createdAt: day(-5), date: day(10), startTime: '18:00', startTimeSource: 'host', guestMode: 'count', guestCount: 20, guests: [], vendors: [], budget: [], timeline: [], rosEdited: true,
  ros: [{ id: 'p1', time: '14:00', segment: 'Set up the tables' }, { id: 'p2', time: '18:00', segment: 'Guests arrive' }, { id: 'p3', time: '19:00', segment: 'Dinner' }, { id: 'p4', time: '20:30', segment: 'Cake' }] };
const PAST = { id: 'E2E_TEST_a442', name: 'E2E_TEST_ Harvest Dinner', type: 'Dinner Party', createdAt: day(-40), date: day(-2), startTime: '18:00', startTimeSource: 'host', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150',
  guestMode: 'list', guestEstimate: 3, guestCountSource: 'host', totalBudget: 1200,
  guests: [{ id: 'g1', name: 'Jordan Hale', rsvp: 'Yes', email: 'jordan@example.com', phone: '555-0101' }, { id: 'g2', name: 'Dee Park', rsvp: 'Yes', email: 'dee@example.com', phone: '555-0102' }, { id: 'g3', name: 'Sam Ortiz', rsvp: 'No', email: 'sam@example.com' }],
  vendors: [], budget: [{ id: 'b1', category: 'Food', amount: 300, paid: true }], timeline: [] };
const SIZES = [[390, 844], [1194, 834], [1440, 900], [1920, 1080]];
let ok = 0, n = 0; const log = (r) => { n++; if (r.ok) ok++; console.log((r.ok ? 'ok ' : 'BAD') + ' ' + r.case + ' ' + JSON.stringify(r)); };
(async () => { const b = await chromium.launch();
  const page = async (W, H, ev, qs) => { const c = await b.newContext({ viewport: { width: W, height: H } }); const posts = [];
    await c.route('**/*', (rt) => { const m = rt.request().method(); if (['GET', 'HEAD', 'OPTIONS'].includes(m)) return rt.continue(); posts.push(m + ' ' + new URL(rt.request().url()).host); return rt.abort(); });
    await c.addInitScript((e) => { navigator.share = async () => {}; window.open = () => null; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (x) {}
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); try { localStorage.clear(); } catch (x) {}
      if (e) { localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); } }, ev || null);
    const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120))); await p.goto(ROOT + qs, { waitUntil: 'networkidle', timeout: 45000 }); await p.waitForTimeout(1500); return { c, p, errs, posts }; };
  const tidy = (r, errs, posts) => ({ ...r, errs, posts: posts.filter((y) => !/sentry|cloudflare/i.test(y)) });
  const door = async (p, re) => { for (const sel of ['[data-shell-row]:visible', '.srail-row:visible']) { const l = p.locator(sel).filter({ hasText: re }); if (await l.count()) { await l.first().click({ timeout: 6000 }); return sel; } }
    const tab = p.locator('[data-shell-tabs] [role=tab], [data-shell-tabs] button').filter({ hasText: /Your plan/ });
    if (await tab.count()) { await tab.first().click(); await p.waitForTimeout(500); const s = p.locator('[data-yp-section]:visible, [data-yp-part]:visible').filter({ hasText: re }); if (await s.count()) { await s.first().click(); return 'tab'; } }
    const all = p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' });
    if (await all.count()) { await all.first().click(); await p.waitForTimeout(500); const d = p.locator('.sheet').last().locator('.sl-row, [data-door]').filter({ hasText: re }); if (await d.count()) { await d.first().click(); return 'all'; } }
    return null; };
  const toDay = async (p) => { const bar = p.locator('[data-tt-bar]').getByRole('button', { name: 'The Day', exact: true }).filter({ visible: true }); const rs = p.locator('.srail [data-rail-stage]').filter({ hasText: 'The Day', visible: true });
    if (await bar.count()) await bar.first().click(); else if (await rs.count()) await rs.first().click(); else await p.getByRole('button', { name: 'The Day', exact: true }).filter({ visible: true }).first().click(); await p.waitForTimeout(1800); };
  const startCreate = async (p) => { await p.getByRole('button', { name: 'Start my event' }).first().click({ timeout: 10000 }); await p.getByRole('heading', { name: 'What are we planning?' }).waitFor({ timeout: 20000 }); await p.waitForTimeout(600); };
  const type = async (p, t) => { await p.fill('#smart-text-input', t); await p.waitForTimeout(900); };

  if (CASES.includes('create')) for (const shell of ['', '&shell=new']) for (const [W, H] of SIZES) {
    const { c, p, errs, posts } = await page(W, H, null, shell); const r = { case: 'create', W, shell: shell || 'default' };
    try { await startCreate(p); r.stageNoNewEvent = !(await p.locator('.create-stage').innerText()).includes('New event');
      await type(p, SENT); r.heard = await p.getByRole('heading', { name: 'What I heard' }).count();
      r.labels = await p.locator('[data-heard-row] .heard-t').allTextContents(); r.type = (await p.locator('[data-heard-row="type"]').innerText().catch(() => '')).replace(/\s+/g, ' ');
      r.date = (await p.locator('[data-heard-row="date"]').innerText().catch(() => '')).replace(/\s+/g, ' '); r.budget = (await p.locator('[data-heard-row="budget"]').innerText().catch(() => '')).replace(/\s+/g, ' ');
      r.geo = await p.evaluate(() => { const el = document.getElementById('smart-text-input'); const b = document.querySelector('button.cta.big'); const pn = document.querySelector('.heard-panel'); const f = el.getBoundingClientRect(); const bb = b ? b.getBoundingClientRect() : null; const pb = pn ? pn.getBoundingClientRect() : null;
        return { tag: el.tagName, ovY: el.scrollHeight - el.clientHeight, ovX: el.scrollWidth - el.clientWidth, fw: Math.round(f.width), fr: Math.round(f.right), ft: Math.round(f.top), bw: bb && Math.round(bb.width), bl: bb && Math.round(bb.left), br: bb && Math.round(bb.right), bb: bb && Math.round(bb.bottom), vh: innerHeight, pl: pb && Math.round(pb.left), pr: pb && Math.round(pb.right), pt: pb && Math.round(pb.top), btn: b && b.innerText.trim() }; });
      await p.screenshot({ path: path.join(OUT, `create-${W}${shell ? '-sn' : ''}.jpg`), type: 'jpeg', quality: 55 });
      const g = r.geo; const wide = W >= 1280;
      r.geoOk = g.tag === 'TEXTAREA' && g.ovY <= 2 && g.ovX <= 2 && g.bw != null && (wide ? (g.pl >= g.fr && g.pt <= g.ft && g.bl >= g.pl - 1 && g.br <= g.pr + 1) : (g.bw >= g.fw - 2 && g.bb <= g.vh));
      if (W === 390) { await type(p, 'something nice for my sister'); r.which = await p.getByRole('heading', { name: 'Which occasion is it?' }).count(); r.noBtn = (await p.locator('button.cta.big').count()) === 0;
        await type(p, 'birthday dinner for 12 on March 3, 2025'); const cta = p.locator('button.cta.big'); r.pastOff = await cta.isDisabled().catch(() => null); const why = p.locator('.create-submitbar [role="alert"]');
        r.why = (await why.innerText().catch(() => '')).replace(/\s+/g, ' '); const [w, cb] = [await why.boundingBox().catch(() => null), await cta.boundingBox().catch(() => null)]; r.whyAbove = !!(w && cb && w.y + w.height <= cb.y + 1);
        await p.screenshot({ path: path.join(OUT, `create-past-${W}${shell ? '-sn' : ''}.jpg`), type: 'jpeg', quality: 55 }); }
    } catch (e) { r.err = String(e).slice(0, 160); }
    const want = ['Occasion', 'Guests', 'Dates', 'Who it’s for', 'Town', 'Budget', 'Travel', 'Staying over'];
    r.ok = !r.err && r.heard === 1 && JSON.stringify(r.labels) === JSON.stringify(want) && /Birthday/.test(r.type) && /Jun 20 – Jun 24/.test(r.date) && /Add/.test(r.budget) && r.geoOk && r.stageNoNewEvent
      && (W !== 390 || (r.which === 1 && r.noBtn && r.pastOff === true && /pick a future date/.test(r.why) && r.whyAbove)) && !errs.length;
    log(tidy(r, errs, posts)); await c.close(); }

  if (CASES.includes('list')) for (const [W, H] of [[390, 844], [1194, 834], [1440, 900]]) {
    const { c, p, errs, posts } = await page(W, H, LIST, '&parts=new&shell=new'); const r = { case: 'list', W };
    try { r.door = await door(p, /^\s*(The spread|Food)/i); await p.waitForTimeout(900); await p.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click({ timeout: 8000 }); await p.waitForTimeout(800);
      const sh = p.locator('.sheet[role="dialog"]').last(); const bar = async () => (await p.locator('.ftotal-r').first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
      r.bar0 = await bar();
      // essential tags across every group
      const grp = (g) => sh.locator('button').filter({ hasText: g }).filter({ hasText: / of \d+ bought/ }).first();
      const tagged = () => sh.locator('.frow').evaluateAll((els) => els.map((e) => ({ n: e.innerText.split('\n')[0].replace(/\s*essential\s*$/, '').trim().slice(0, 24), t: !!e.querySelector('.tag.essential') })));
      r.groups = {}; for (const g of ['Supplies', 'Dessert', 'Drinks', 'Food']) { const gb = grp(g); if (!(await gb.count())) continue; await gb.click(); await p.waitForTimeout(450); const rows = await tagged();
        r.groups[g] = { rows: rows.length, tagged: rows.filter((x) => x.t).map((x) => x.n) }; if (g !== 'Food') { await gb.click(); await p.waitForTimeout(350); } }
      r.essentialAll = await sh.locator('.tag.essential').count();
      const mk = sh.locator('button[aria-label^="Mark "][aria-label$=" bought"]').first(); r.name = (await mk.getAttribute('aria-label')).replace(/^Mark /, '').replace(/ bought$/, ''); await mk.click(); await p.waitForTimeout(600);
      r.bar1 = await bar(); const got = sh.locator('.frow.got').first(); r.gotPrice = (await got.locator('.f-price').first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
      r.estCls = await got.locator('.f-price .amt.amt-est').count(); r.estColor = await got.locator('.f-price .amt').first().evaluate((e) => { const pr = document.createElement('span'); pr.style.color = 'var(--muted)'; e.parentNode.appendChild(pr); const m = getComputedStyle(pr).color; pr.remove(); return { got: getComputedStyle(e).color, muted: m }; }).catch(() => null);
      r.note = await sh.locator('.fo-note').allInnerTexts().catch(() => []); r.cartWords = /in the cart/.test((await sh.innerText()).replace(/\s+/g, ' '));
      await p.screenshot({ path: path.join(OUT, `list-${W}.jpg`), type: 'jpeg', quality: 55 });
    } catch (e) { r.err = String(e).slice(0, 160); }
    const G = r.groups || {}; const dr = (G.Drinks || { tagged: [] }).tagged;
    // The commit's rule (540c3739): the tag stays only where it tells a group's lines apart; never on every line of a group of 2+.
    const softOnly = !!G.Supplies && G.Supplies.rows > 0 && G.Supplies.tagged.length === 0 && Object.values(G).every((g) => g.rows < 2 || g.tagged.length < g.rows)
      && dr.some((x) => /^Soft drinks/.test(x)) && !dr.some((x) => /^Beer/.test(x)); r.singleTagged = Object.entries(G).filter(([, g]) => g.rows === 1 && g.tagged.length === 1).map(([k]) => k);
    r.ok = !r.err && /nothing bought yet/.test(r.bar0 || '') && /^\$[\d,.]+ bought \(est\.\) · \$[\d,.]+ still to buy/.test(r.bar1 || '') && /est\. \$\d/.test(r.gotPrice || '') && /bought/.test(r.gotPrice || '')
      && r.estCls === 1 && r.estColor && r.estColor.got === r.estColor.muted && softOnly && !r.cartWords && !errs.length;
    log(tidy(r, errs, posts)); await c.close(); }

  if (CASES.includes('spine')) for (const qs of ['', '&parts=new', '&shell=new', '&shell=new&parts=new']) for (const [W, H] of SIZES) {
    const { c, p, errs, posts } = await page(W, H, SPINE, qs); const r = { case: 'spine', W, qs: qs || 'none' };
    try { await toDay(p); const sp = p.locator('[data-day-spine]'); r.spines = await sp.count(); r.phases = r.spines ? await sp.first().locator('[data-phase]').evaluateAll((els) => els.map((e) => e.getAttribute('data-phase'))) : [];
      r.text = r.spines ? (await sp.first().innerText()).replace(/\s+/g, ' ').slice(0, 120) : null; r.visible = r.spines ? await sp.first().isVisible() : false;
      if (W === 390 || W === 1440) await p.screenshot({ path: path.join(OUT, `spine-${W}${qs.replace(/[&=]/g, '_')}.jpg`), type: 'jpeg', quality: 50 });
    } catch (e) { r.err = String(e).slice(0, 160); }
    r.ok = !r.err && r.spines === 1 && JSON.stringify(r.phases) === '["setup","doors","program"]' && !errs.length; log(tidy(r, errs, posts)); await c.close(); }

  if (CASES.includes('after')) for (const qs of ['&parts=new', '', '&shell=new&parts=new', '&shell=new']) for (const [W, H] of SIZES) {
    const { c, p, errs, posts } = await page(W, H, PAST, qs); const r = { case: 'after', W, qs: qs || 'none' }; const flag = /parts=new/.test(qs);
    try { const aft = p.locator('[data-part="after"]'); if (flag) await aft.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {}); else await p.locator('[data-gift-log]').first().waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
      r.part = await aft.count(); r.giftLog = await p.locator('[data-gift-log]').count();
      if (flag) { r.landed = r.part ? /How it landed\./.test(await aft.first().innerText()) : false; const btn = p.locator('[data-after-page] [data-part-action]'); r.btns = await btn.count(); r.btn = r.btns ? (await btn.first().innerText()).trim() : null;
        r.money = await aft.locator('[data-part-rows="money"]').count(); r.cta = await aft.locator('.cta').count();
        const fold = aft.locator('[data-path-fold] button'); if (await fold.count() && (await fold.first().getAttribute('aria-expanded')) !== 'true') { await fold.first().click(); await p.waitForTimeout(300); }
        r.steps = await aft.locator('[data-path] [data-step]').evaluateAll((els) => els.map((e) => e.getAttribute('data-step') + ':' + e.getAttribute('data-state')));
        if (r.btns) { const bb = await btn.first().boundingBox(); r.btnOnScreen = bb && bb.y + bb.height <= H + 1; } }
      else { const field = p.locator('#v2-actual-attendance'); r.field = await field.count(); if (r.field) { r.fieldVal = await field.first().inputValue(); await field.first().scrollIntoViewIfNeeded(); await p.getByRole('button', { name: 'Record it', exact: true }).first().click(); await p.waitForTimeout(500);
          r.toast = (await p.locator('.toast').first().innerText().catch(() => '')).trim(); r.recorded = await p.evaluate((id) => { try { const pr = JSON.parse(localStorage.getItem('ngw-profile') || '{}'); return !!(pr.hostIntelligence && pr.hostIntelligence.reconciled && pr.hostIntelligence.reconciled[id]); } catch (e) { return false; } }, PAST.id); } }
      if (W === 390 || W === 1440) await p.screenshot({ path: path.join(OUT, `after-${W}${qs.replace(/[&=]/g, '_')}.jpg`), type: 'jpeg', quality: 50 });
    } catch (e) { r.err = String(e).slice(0, 160); }
    r.ok = !r.err && (flag ? (r.part === 1 && r.landed && r.btns === 1 && r.btn === 'Write the thank-yous' && r.money >= 1 && r.cta === 0 && JSON.stringify(r.steps) === '["thanks:now","recap:later","turnout:later","lesson:later"]' && r.btnOnScreen)
      : (r.part === 0 && r.giftLog >= 1 && r.field >= 1 && r.fieldVal === '' && /Add a count/.test(r.toast) && r.recorded === false)) && !errs.length;
    log(tidy(r, errs, posts)); await c.close(); }
  console.log(`DONE ${ok}/${n}`); await b.close(); })();
