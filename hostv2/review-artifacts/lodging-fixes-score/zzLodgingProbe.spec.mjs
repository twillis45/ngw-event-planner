// INDEPENDENT SCORER probes for neu-lodging-fixes (2026-12-15). Read-only against product code.
// Seeds are the two events the audit's own walk produced through the UI (sentence -> create -> paste -> pick -> save),
// saved by the first scoring run (PR_SEEDS). Made-up plans only. Nothing is sent, bought or charged.
import { test, expect, settled } from './fixtures.mjs';
import fs from 'node:fs';

const OUT = process.env.PR_OUT; const SEEDS = JSON.parse(fs.readFileSync(process.env.PR_SEEDS, 'utf8'));
const clone = (o) => JSON.parse(JSON.stringify(o));
const save = (k, v) => fs.writeFileSync(`${OUT}/probe-${k}.json`, JSON.stringify(v, null, 1));
const NOW = new Date('2026-12-14T12:00:00');
const COCKPIT = './?demo=lodging&neu=1';

const seedInit = async (page, ev, tag = 's') => {
  await page.addInitScript(([e, t]) => {
    if (sessionStorage.getItem('pr-seeded-' + t)) return; sessionStorage.setItem('pr-seeded-' + t, '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-welcomed', '1');
    sessionStorage.setItem('ngw-neu-calm-seen', '1');
  }, [ev, tag]);
  await page.clock.setFixedTime(NOW);
};
const cockpit = async (page, ev, url = COCKPIT) => {
  await seedInit(page, ev);
  await page.goto(url);
  await page.locator('.lc-wrap').waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForTimeout(400);
};
const stored = (page, id) => page.evaluate((id) => (JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').find((e) => e.id === id)), id);
const txt = (page, sel) => page.locator(sel).first().innerText().then((t) => t.replace(/\s+/g, ' ')).catch(() => null);
const body = (page) => page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
const setField = async (page, sel, v, blur = true) => { const f = page.locator(sel).first(); await f.scrollIntoViewIfNeeded(); await f.fill(v); if (blur) await f.blur(); await page.waitForTimeout(250); };
const withCount = (ev, n) => { const e = clone(ev); e.guestMode = 'count'; e.guests = []; e.guestEstimate = n; e.guestCount = n; e.guestCountSource = 'host'; return e; };
const noteOf = (page) => page.locator('.lc-draft').filter({ hasNotText: /celebrating/ }).first().innerText().then((t) => t.replace(/\s+/g, ' ')).catch(() => null);

test.describe.configure({ mode: 'parallel' });
test.beforeEach(async ({}, info) => info.setTimeout(240000));

test('T1 share math: guests 0, 1, 7, 8 and a blank total / blank rate', async ({ page }) => {
  const res = {};
  for (const n of [0, 1, 7, 8]) {
    const p = await page.context().newPage();
    await cockpit(p, withCount(SEEDS.group, n));
    res['n' + n] = { each: await txt(p, '[data-stay-each]'), total: await txt(p, '[data-stay-total]'), night: await txt(p, '[data-stay-night]'), note: await noteOf(p), anyNaN: /NaN|Infinity|undefined/.test(await body(p)) };
    await p.close();
  }
  { const p = await page.context().newPage(); const e = clone(SEEDS.group); e.lodging.totalCost = ''; e.budget = [];
    await cockpit(p, e); res.noTotal = { panel: await p.locator('[data-stay-total]').count(), note: await noteOf(p), anyNaN: /NaN|Infinity|undefined/.test(await body(p)) }; await p.close(); }
  { const p = await page.context().newPage(); const e = clone(SEEDS.couple); e.lodging.rate = ''; delete e.lodging.deadline;
    await cockpit(p, e); res.blankRate = { total: await txt(p, '[data-stay-total]'), each: await txt(p, '[data-stay-each]'), anyNaN: /NaN|Infinity|undefined/.test(await body(p)) }; await p.close(); }
  save('T1', res);
});

test('T2 deposit and pay-by: bigger than the share, in the past, junk', async ({ page }) => {
  const res = {}; await cockpit(page, SEEDS.group);
  for (const [k, v] of [['big', '900'], ['junk', 'abc'], ['neg', '-5'], ['dollar', '$1,000.50'], ['exp', '1e3'], ['zero', '0']]) {
    await setField(page, '#lc-dep-each', v);
    res[k] = { typed: v, shown: await txt(page, '[data-stay-deposit]'), field: await page.locator('#lc-dep-each').inputValue(), saved: (await stored(page, SEEDS.group.id)).lodging.depositEach, note: await noteOf(page) };
  }
  await setField(page, '#lc-dep-each', '100');
  await page.locator('#lc-pay-by').fill('2026-12-01'); await page.waitForTimeout(300);
  res.pastDate = { shown: await txt(page, '[data-stay-deposit]'), note: await noteOf(page), warns: /past|passed|already|overdue|late/i.test(await txt(page, '[data-stay-deposit]') || '') };
  await page.locator('#lc-pay-by').fill('2027-13-45').catch(() => {}); await page.waitForTimeout(200);
  res.junkDate = { value: await page.locator('#lc-pay-by').inputValue(), shown: await txt(page, '[data-stay-deposit]') };
  save('T2', res);
});

test('T3 occasion request: apostrophe, emoji, very long, markup', async ({ page }) => {
  const res = {}; await cockpit(page, SEEDS.couple);
  await page.locator('[data-occasion] summary').click().catch(() => {});
  for (const [k, v] of [['apos', 'Mom\'s 70th birthday'], ['emoji', 'our 10th anniversary 🎉💍'], ['markup', '<b>hi</b> & "quotes" <script>window.__x=1</script>'], ['long', 'an extremely long occasion '.repeat(40)]]) {
    await setField(page, '#lc-occasion', v, false);
    const el = page.locator('[data-occasion-text]').first();
    res[k] = { text: (await el.innerText()).slice(0, 220), len: (await el.innerText()).length, caveat: await txt(page, '[data-occasion-caveat]'),
      overflowX: await el.evaluate((n) => n.scrollWidth > n.clientWidth + 1), xss: await page.evaluate(() => window.__x || null),
      htmlHasB: await el.evaluate((n) => !!n.querySelector('b,script')) };
  }
  await setField(page, '#lc-occasion', '', false);
  res.blank = { textBlocks: await page.locator('[data-occasion-text]').count() };
  // copy sends nothing: record any network request the Copy button makes
  const reqs = []; page.on('request', (r) => { if (!/^data:|^blob:/.test(r.url())) reqs.push(r.url()); });
  await setField(page, '#lc-occasion', 'our anniversary', false);
  await page.getByRole('button', { name: /Copy the wording/ }).click(); await page.waitForTimeout(500);
  res.copy = { msg: await txt(page, '[data-occasion] .lc-note:last-of-type'), requests: reqs.filter((u) => !/localhost|127\.0\.0\.1/.test(u)) };
  save('T3', res);
});

test('T4 unusual characters in the address and arrival notes reach hero, note and invite safely', async ({ page }) => {
  const res = {}; const PAY = '12 Elm <script>window.__xss=1</script> "Q" \'a\' & <img src=x onerror="window.__xss=2"> 🏠';
  const ev = clone(SEEDS.group); delete ev.venueAddress; ev.venue = '';
  await cockpit(page, ev);
  await setField(page, '#lc-stay-address', PAY);
  await setField(page, '#lc-arrival-notes', 'Gate 1234 <b>bold</b> "ok"');
  const s = await stored(page, ev.id);
  res.saved = { addr: s.lodging.address, venueAddress: s.venueAddress, addressWrote: s.lodging.addressWrote };
  res.summary = await txt(page, '[data-arrival-summary]'); res.note = await noteOf(page);
  res.cockpitDom = await page.evaluate(() => ({ scripts: [...document.querySelectorAll('script')].filter((s) => /__xss/.test(s.textContent)).length, imgs: document.querySelectorAll('img[src="x"]').length, xss: window.__xss || null }));
  res.bannerAfter = /venue address isn.t set/i.test(await body(page));
  // hero / shell
  await page.goto('./?elegant=1&neu=1'); await settled(page); await page.waitForTimeout(800);
  res.shellDom = await page.evaluate(() => ({ scripts: [...document.querySelectorAll('script')].filter((s) => /__xss/.test(s.textContent)).length, imgs: document.querySelectorAll('img[src="x"]').length, xss: window.__xss || null }));
  res.shellShowsAddr = /12 Elm/.test(await body(page));
  // guest invite
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 404, json: { detail: 'nf' } }));
  await page.goto('./?rsvp=' + ev.rsvpCode); await page.waitForTimeout(2500);
  res.invite = await page.evaluate(() => ({ text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 1600), scripts: [...document.querySelectorAll('script')].filter((s) => /__xss/.test(s.textContent)).length, imgs: document.querySelectorAll('img[src="x"]').length, xss: window.__xss || null }));
  res.inviteShowsAddr = /12 Elm/.test(res.invite.text);
  save('T4', res);
});

test('T5 leaks: host-only values in the guest invite and the guest note', async ({ page }) => {
  const res = {}; const TOK = { code: 'CONF-12345', rate727: /\$?727\b/, deposit: /\$?100\b|\$?150\b/, phone: '555-0142', host: 'hostSecret' };
  const mk = (base, mut) => { const e = clone(base); e.lodging.contact = { name: 'Desk', phone: '555-0142', email: '', url: '' }; e.lodging.depositEach = 150; e.lodging.payBy = '2027-01-10'; e.hostContact = '(703) 555-0142'; mut && mut(e); return e; };
  const variants = {
    groupRental: mk(SEEDS.group),
    coupleHotel: mk(SEEDS.couple),
    groupBlock: mk(SEEDS.group, (e) => { e.lodging.url = ''; e.lodging.from = 'the hotel gave us'; e.lodgingOptions = []; e.foodChoices = { dest_lodging: 'block' }; e.lodging.hotelName = 'Hotel Magnolia'; }),
  };
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 404, json: { detail: 'nf' } }));
  for (const [k, ev] of Object.entries(variants)) {
    const p = await page.context().newPage(); await p.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 404, json: { detail: 'nf' } }));
    await seedInit(p, ev, k);
    await p.goto('./?rsvp=' + ev.rsvpCode); await p.waitForTimeout(2500);
    const inv = await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
    const stayIdx = inv.search(/Stay\b/);
    res[k] = { inviteStay: stayIdx >= 0 ? inv.slice(stayIdx, stayIdx + 200) : '(no Stay row)', inviteLeaks: { code: inv.includes(TOK.code), rate727: TOK.rate727.test(inv), phone: inv.includes(TOK.phone), deposit: TOK.deposit.test(inv) } };
    await p.goto(COCKPIT); await p.locator('.lc-wrap').waitFor({ timeout: 20000 }); await p.waitForTimeout(400);
    const note = await noteOf(p);
    res[k].note = note; res[k].noteLeaks = note ? { code: note.includes(TOK.code), rate727: TOK.rate727.test(note), phone: note.includes(TOK.phone) } : 'no note';
    await p.close();
  }
  save('T5', res);
});

test('T6 destination question: asked once, yes/no/yes, no orphans', async ({ page }) => {
  const res = {}; const base = { id: 'pr-bach', name: 'Bachelor Weekend', type: 'Bachelor Party', date: '2027-03-06', endDate: '2027-03-09', guestMode: 'count', guestEstimate: 8, guestCount: 8, vendors: [], guests: [], timeline: [], budget: [], createdAt: '2026-12-14', hostName: 'Pat Example', rsvpCode: 'prbachcode0000000001' };
  const q = async () => ({ h1: await txt(page, '.lc-h1'), travelQ: await page.locator('[data-travel-question]').count(), btns: await page.locator('.lc-ctas button').allInnerTexts() });
  await cockpit(page, base);
  res.start = await q(); res.ev0 = (await stored(page, base.id)).isDestination ?? null;
  await page.getByRole('button', { name: /Yes, people are traveling in/ }).click(); await page.waitForTimeout(700);
  res.afterYes = { h1: await txt(page, '.lc-h1'), travelQ: await page.locator('[data-travel-question]').count(), isDest: (await stored(page, base.id)).isDestination };
  // go back to the question: there is no control in the cockpit to say "no" after yes; record what exists
  res.afterYesControls = (await page.locator('button, a').allInnerTexts()).map((t) => t.trim()).filter((t) => /travel|local|destination|trip|no\b/i.test(t)).slice(0, 12);
  // force the no through the question page by re-seeding isDestination false
  const p2 = await page.context().newPage(); const e2 = { ...base, isDestination: false }; await cockpit(p2, e2);
  res.answeredNo = { h1: await txt(p2, '.lc-h1'), btns: await p2.locator('.lc-ctas button').allInnerTexts() };
  await p2.getByRole('button', { name: /Someone is traveling in/ }).click(); await p2.waitForTimeout(700);
  res.noThenYes = { h1: await txt(p2, '.lc-h1'), isDest: (await stored(p2, base.id)).isDestination };
  // click No from the first state, and see the in-place return
  const p3 = await page.context().newPage(); await cockpit(p3, { ...base, id: 'pr-bach3' });
  await p3.evaluate(() => { window.__marker = 'alive'; });
  await p3.getByRole('button', { name: /No, it stays local/ }).click(); await p3.waitForTimeout(1500);
  res.clickNo = { marker: await p3.evaluate(() => window.__marker || null), url: p3.url().replace(/^.*\?/, '?'), isDest: (await stored(p3, 'pr-bach3')).isDestination, keys: Object.keys((await stored(p3, 'pr-bach3')).lodging || {}) };
  // reunion and bachelorette with a typed town: is the question skipped?
  for (const [t, c] of [['Reunion', 'Asheville'], ['Bachelorette Party', 'Austin'], ['Bachelor Party', 'Nashville']]) {
    const p = await page.context().newPage(); const e = { ...base, id: 'pr-t-' + t[0], type: t, venueCity: c, venueState: '' };
    await cockpit(p, e); res['town_' + t] = { h1: await txt(p, '.lc-h1'), travelQ: await p.locator('[data-travel-question]').count() }; await p.close();
  }
  save('T6', res);
});

test('T6b create page: Travel row for the three types, with and without a town', async ({ page }) => {
  const res = {};
  for (const [k, text] of [['bachNoTown', 'Bachelor weekend March 6-9 for 8'], ['bachTown', 'Bachelor weekend in Nashville March 6-9 for 8'], ['reunionNoTown', 'Family reunion Aug 3 to Aug 7 for 12'], ['bacheloretteNoTown', 'Bachelorette weekend April 2-4 for 9'], ['coupleMaui', 'Honeymoon in Maui June 10-17 for 2'], ['couplesTripMaui', 'Couples trip to Maui June 10-17 for 2']]) {
    const p = await page.context().newPage(); await p.clock.setFixedTime(NOW);
    try {
      await p.goto('./?elegant=1&neu=1'); await p.getByRole('button', { name: 'Start my event' }).first().click();
      await p.getByPlaceholder(/crab feast/i).first().fill(text);
      await p.getByRole('button', { name: /^Put my plan together$/ }).click();
      await expect(p.getByRole('button', { name: /^Open your plan$/ })).toBeVisible({ timeout: 25000 });
      const rows = await p.locator('body').innerText();
      const m = rows.match(/Travel[^\n]*\n?[^\n]*/); res[k] = { travelRow: m ? m[0].replace(/\s+/g, ' ') : null };
      const ev = await p.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1));
      res[k].event = ev && { type: ev.type, isDestination: ev.isDestination, venueCity: ev.venueCity, venue: ev.venue, name: ev.name };
      await p.goto(COCKPIT); await p.waitForTimeout(1500);
      res[k].cockpit = (await p.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 160);
    } catch (e) { res[k] = { error: String(e.message).split('\n')[0].slice(0, 200) }; }
    await p.close();
  }
  save('T6b', res);
});

test('T7 payment controls and service names, rendered', async ({ page }) => {
  const res = {}; const BAD = /\b(pay|payment|payments|charge|charged|collect|send|request|invoice|checkout)\b/i; const SVC = /venmo|paypal|cash ?app|zelle|apple pay|stripe|splitwise|square|google pay|splitwise/i;
  for (const [k, ev] of [['group', SEEDS.group], ['couple', SEEDS.couple]]) for (const look of ['neu', 'plain']) {
    const p = await page.context().newPage(); await cockpit(p, { ...ev, lodging: { ...ev.lodging, depositEach: 100, payBy: '2027-01-10' } }, look === 'neu' ? COCKPIT : './?demo=lodging');
    const ctl = await p.evaluate(() => [...document.querySelectorAll('button,a[href],[role=button],input[type=submit]')].map((e) => ({ t: (e.getAttribute('aria-label') || e.innerText || e.value || '').replace(/\s+/g, ' ').trim(), h: e.getAttribute('href') || '' })));
    const b = await body(p);
    res[k + '-' + look] = { controlsBad: ctl.filter((c) => BAD.test(c.t)).map((c) => c.t), hrefSvc: ctl.filter((c) => SVC.test(c.h)).map((c) => c.h), bodyService: (b.match(SVC) || []), bodyPayWords: [...b.matchAll(/[^.|]{0,60}\b(pay|payment|payments|charge|collect|send)\b[^.|]{0,60}/gi)].map((m) => m[0].trim()).slice(0, 20) };
    await p.close();
  }
  save('T7', res);
});

test('T8 rotation on the new fields (iPad touch)', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true }); const page = await ctx.newPage();
  const res = []; const ev = clone(SEEDS.group); delete ev.venueAddress;
  await cockpit(page, ev);
  const snap = (label, sel) => page.evaluate(([label, sel]) => { const ae = document.activeElement; const f = document.querySelector(sel); const r = f && f.getBoundingClientRect(); const sc = document.scrollingElement;
    return { label, iw: innerWidth, ih: innerHeight, val: f ? f.value : null, focusIsField: ae === f, focusId: ae && ae.id || ae && ae.tagName, inView: r ? (r.top >= 0 && r.bottom <= innerHeight) : null, rectRight: r ? Math.round(r.right) : null, scrollW: sc.scrollWidth, scrollH: sc.scrollHeight, clippedByVh: [...document.querySelectorAll('.lc-wrap,.lc-main,main')].filter((e) => { const cs = getComputedStyle(e); return (cs.overflowY === 'hidden' && e.scrollHeight > e.clientHeight + 2); }).length }; }, [label, sel]);
  for (const [sel, v] of [['#lc-dep-each', '250'], ['#lc-occasion', 'our anniversary'], ['#lc-stay-address', '9 Rotation Rd'], ['#lc-arrival-notes', 'park at the back'], ['#lc-pay-by', '2027-01-12']]) {
    const f = page.locator(sel).first(); await f.scrollIntoViewIfNeeded();
    if (sel === '#lc-occasion') await page.locator('[data-occasion] summary').click().catch(() => {});
    await f.fill(v); await f.focus();
    const a = await snap(sel + ' land1', sel);
    await page.setViewportSize({ width: 820, height: 1180 }); await page.waitForTimeout(700);
    const b = await snap(sel + ' port', sel);
    await page.setViewportSize({ width: 1180, height: 820 }); await page.waitForTimeout(700);
    const c = await snap(sel + ' land2', sel);
    res.push(a, b, c);
    await page.screenshot({ path: `${OUT}/rot-${sel.replace(/\W/g, '')}.png` });
  }
  save('T8', res); await ctx.close();
});

test('T9 looks: light/dark x neu/plain x 4 sizes: overflow, tap targets, text contrast in the new panels', async ({ browser }) => {
  const res = [];
  const SIZES = [[1440, 900, false], [390, 844, true], [820, 1180, true], [1180, 820, true]];
  for (const [w, h, touch] of SIZES) for (const scheme of ['light', 'dark']) for (const look of ['neu', 'plain']) for (const [k, ev] of [['group', SEEDS.group], ['couple', SEEDS.couple]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: w === 390, colorScheme: scheme, deviceScaleFactor: 1 }); const p = await ctx.newPage();
    await cockpit(p, { ...ev, lodging: { ...ev.lodging, depositEach: 100, payBy: '2027-01-10', occasion: 'our anniversary', address: '12 Elm St', arrivalNotes: 'Gate 1234' } }, look === 'neu' ? COCKPIT : './?demo=lodging');
    const m = await p.evaluate(() => {
      const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const parse = (s) => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { c: p.slice(0, 3), a: p.length > 3 ? p[3] : 1 }; };
      const bgOf = (el) => { let n = el; while (n) { const c = parse(getComputedStyle(n).backgroundColor); if (c && c.a > 0.5) return c.c; n = n.parentElement; } return [255, 255, 255]; };
      const panels = [...document.querySelectorAll('.lc-panel, [data-stay-total], [data-occasion], [data-arrival-summary]')];
      const sel = '[data-stay-total],[data-stay-each],[data-stay-night],[data-stay-deposit],[data-stay-collect],[data-arrival-summary],label.lc-field-label,[data-occasion] summary,[data-occasion-caveat]';
      const els = [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length);
      const lows = els.map((e) => { const fg = parse(getComputedStyle(e).color); if (!fg) return null; const bg = bgOf(e); const L1 = lum(fg.c), L2 = lum(bg); const cr = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05); const fs = parseFloat(getComputedStyle(e).fontSize); return { t: e.innerText.slice(0, 40), cr: Math.round(cr * 100) / 100, fs }; }).filter((x) => x && x.cr < 4.5);
      const fields = [...document.querySelectorAll('#lc-dep-each,#lc-pay-by,#lc-occasion,#lc-stay-address,#lc-arrival-notes,#lc-checkin,#lc-checkout')].filter((e) => e.getClientRects().length);
      const small = fields.map((e) => { const r = e.getBoundingClientRect(); return { id: e.id, w: Math.round(r.width), h: Math.round(r.height) }; }).filter((x) => x.h < 44 || x.w < 44);
      const sc = document.scrollingElement;
      return { overflowX: sc.scrollWidth > innerWidth + 1, scrollW: sc.scrollWidth, iw: innerWidth, lowContrast: lows, smallTargets: small, fieldsFound: fields.length };
    });
    res.push({ w, h, scheme, look, seed: k, ...m });
    if ((w === 390 || w === 1440) && look === 'neu') { const s = p.locator('[data-stay-total]').first(); await s.scrollIntoViewIfNeeded().catch(() => {}); await p.screenshot({ path: `${OUT}/look-${k}-${w}-${scheme}-${look}.png` }); }
    await ctx.close();
  }
  save('T9', res);
});

test('T10 phone: where the stay row sits against the tab bar at 390x844', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); const page = await ctx.newPage();
  const ev = clone(SEEDS.group); ev.lodging = undefined; ev.lodgingOptions = []; ev.budget = []; delete ev.moneyDates;
  await seedInit(page, ev); await page.goto('./?elegant=1&neu=1'); await settled(page); await page.waitForTimeout(1500);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) { await go.first().click().catch(() => {}); await page.waitForTimeout(800); }
  const m = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('*')].filter((e) => e.children.length < 4 && /where everyone stays|where you are staying/i.test(e.innerText || '') && e.getClientRects().length);
    const r = rows.map((e) => { const b = e.getBoundingClientRect(); return { tag: e.tagName, cls: String(e.className).slice(0, 40), y: Math.round(b.top), h: Math.round(b.height) }; });
    const tabs = document.querySelector('[data-shell-tabs]'); const tb = tabs && tabs.getBoundingClientRect();
    const first = rows[0]; let hit = null; if (first) { const b = first.getBoundingClientRect(); const pt = document.elementFromPoint(b.left + b.width / 2, Math.min(b.top + b.height / 2, innerHeight - 1)); hit = pt ? (pt.tagName + '.' + String(pt.className).slice(0, 30)) : null; }
    return { ih: innerHeight, rows: r.slice(0, 5), tabsTop: tb ? Math.round(tb.top) : null, hit, scrollY: Math.round(scrollY) };
  });
  m.text = (await body(page)).slice(0, 500);
  await page.screenshot({ path: `${OUT}/phone-hero.png` });
  save('T10', m); await ctx.close();
});

test('T12 finder exits: stay in the session (marker survives)', async ({ page }) => {
  const res = {}; const ev = clone(SEEDS.group); ev.lodging = undefined; ev.lodgingOptions = []; ev.budget = []; delete ev.moneyDates; ev.venueCity = 'Nashville'; ev.venue = '';
  await cockpit(page, ev);
  await page.evaluate(() => { window.__marker = 'alive'; });
  res.before = (await body(page)).slice(0, 200);
  const add = page.getByRole('button', { name: /Add the venue address/i }).first();
  res.addButton = await add.count();
  if (res.addButton) { await add.click(); await page.waitForTimeout(800); res.afterAdd = { marker: await page.evaluate(() => window.__marker || null), url: page.url().replace(/^.*\?/, '?'), field: await page.locator('[data-venue-field]').count(), focused: await page.evaluate(() => document.activeElement && document.activeElement.id) };
    await page.locator('[data-venue-field]').fill('42 Elm Ct <b>x</b>'); await page.getByRole('button', { name: /Save the venue/ }).click(); await page.waitForTimeout(600);
    const s = await stored(page, ev.id); res.afterSave = { venue: s.venue, venueAddress: s.venueAddress, bannerGone: !/venue address isn.t set/i.test(await body(page)) }; }
  const back = page.getByRole('button', { name: /rest of the plan|Back to the (rest|plan)/i }).first();
  res.backButton = await back.count();
  if (res.backButton) { await back.click(); await page.waitForTimeout(1500); res.afterBack = { marker: await page.evaluate(() => window.__marker || null), url: page.url().replace(/^.*\?/, '?'), splash: await page.locator('[data-splash], .splash').count(), text: (await body(page)).slice(0, 160) }; }
  save('T12', res);
});

test('T13 guest note (group rental + block) full text', async ({ page }) => {
  const res = {};
  await cockpit(page, { ...SEEDS.group, lodging: { ...SEEDS.group.lodging, depositEach: 100, payBy: '2027-01-10', address: '12 Elm St', checkInTime: '15:00', checkOutTime: '11:00', arrivalNotes: 'Gate code 1234' } });
  res.rental = await noteOf(page);
  const e = clone(SEEDS.group); e.lodging.url = ''; e.lodging.from = 'the hotel gave us'; e.lodgingOptions = []; e.lodging.hotelName = 'Hotel Magnolia'; e.foodChoices = { dest_lodging: 'block' };
  const p = await page.context().newPage(); await cockpit(p, e); res.block = await noteOf(p);
  save('T13', res);
});
