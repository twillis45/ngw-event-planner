// #431 (batch 2: #411 #412 #416 #424 #430). Signed out, made-up E2E_TEST_ plans, every non-GET aborted,
// share/clipboard/open stubbed. The photo GET (/api/host-photo?v=) is answered locally with a flat-color PNG
// drawn here (never a person), as the reply-link GET was for #401.
//  photo  : ngw-profile.hostPhoto set → Make it yours → Invite page message (?parts=new) → the framed preview
//           shows img[data-host-avatar] (loaded), no initial (.ini).   [390, 1194]
//  vcard  : 390 ?parts=new (± shell=new): People you're hiring → vendor row → open card's name inside the sheet body.
//  tabs   : 320×640 ?shell=new and ?shell=old: label text boxes keep ≥4px clear, whole, inside the screen.
//  stuck  : 390 ?shell=new Your plan has "Feeling stuck?" right after Ask, ≥44px, and it opens.
//  caps   : day-of dinner: The Day, checklist and shopping text never shows "BEHIND ·", "NEXT ·", "NOW ·",
//           "COMMONLY FORGOTTEN"; records the sentence-case forms seen.
//  forgot : (parent, 12/2) Food → Drinks shows "often forgotten" on the Ice row's amount line; Supplies rows recorded.
//   [CASES=photo,vcard,tabs,stuck,caps,forgot] node livecheck/batch-431.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = process.argv[2] || 'batch431'; fs.mkdirSync(OUT, { recursive: true });
const BASE = 'https://twillis45.github.io/ngw-event-planner/hostv2/?noanalytics=1&elegant=1';
const CASES = (process.env.CASES || 'photo,vcard,tabs,stuck,caps,forgot').split(',');
const day = (n) => { const d = new Date(Date.now() - 5 * 3600e3); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const VER = 'abc123def456';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR4nGOsWuHGQApgIkn1qIahCQBaNwGb7WjHbAAAAABJRU5ErkJggg==', 'base64');
const base = { createdAt: day(-20), guestCountSource: 'host', budget: [], timeline: [], guests: [] };
const P = {
  photo: { ...base, id: 'E2E_TEST_p431', name: 'E2E_TEST_ Supper at ours', type: 'Dinner Party', rsvpCode: 'e2etestp431code01', date: day(20), startTime: '18:00', startTimeSource: 'host',
    venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA', guestMode: 'count', guestEstimate: 8, hostName: 'Dana Lane', hostContact: '(555) 010-2299', deckLine: 'Come hungry, leave happy', vendors: [] },
  vcard: { ...base, id: 'E2E_TEST_v431', name: 'E2E_TEST_ Send-off', type: 'Retirement Party', date: day(40), guestMode: 'list', guestCount: 40, plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: day(25),
    guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com' }], venue: 'The Grange Hall', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', venueConfirmed: true,
    vendors: [{ id: 'a', name: 'Sam’s Sound', category: 'DJ', status: 'Inquired', phone: '(555) 010-2211' }, { id: 'b', name: 'Lena Photo', category: 'Photographer', status: 'Booked', depositAmt: 200, cost: 900, email: 'lena@example.com' }] },
  tabs: { ...base, id: 'E2E_TEST_t431', type: 'Game Night', name: 'E2E_TEST_ Game night', date: day(10), guestMode: 'count', guestEstimate: 10, venueAddress: '12 Sample Rd', venueCity: 'Pasadena', venueState: 'MD', vendors: [] },
  caps: { ...base, id: 'E2E_TEST_c431', type: 'Dinner Party', name: 'E2E_TEST_ Dinner tonight', date: day(0), startTime: '19:00', startTimeSource: 'host', guestMode: 'count', guestEstimate: 10,
    venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA', vendors: [] },
};
P.stuck = P.tabs; P.forgot = { ...P.caps, id: 'E2E_TEST_f431', date: day(5) };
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
async function stage(p, label) { const t = 6000;
  const bar = p.locator('[data-tt-bar]'); if (await bar.count()) { const b = bar.getByRole('button', { name: label, exact: true }).filter({ visible: true }); if (await b.count()) { await b.first().click({ timeout: t }); return 'bar'; } }
  const rs = p.locator('.srail [data-rail-stage]').filter({ hasText: label, visible: true }); if (await rs.count()) { await rs.first().click({ timeout: t }); return 'rail'; }
  const own = p.getByRole('button', { name: label, exact: true }).filter({ visible: true }); if (await own.count()) { await own.first().click({ timeout: t }); return 'shell-button'; }
  const eb = p.locator('.ev-eyebrow'); if (await eb.count()) { await eb.first().click({ timeout: t }); await p.locator('.navseg-b').filter({ hasText: label }).first().click({ timeout: t }); return 'eyebrow'; }
  return null; }
const RUNS = [];
if (CASES.includes('photo')) for (const W of [390, 1194]) RUNS.push({ k: 'photo', W, QS: '&parts=new' });
if (CASES.includes('vcard')) for (const QS of ['&parts=new', '&parts=new&shell=new']) RUNS.push({ k: 'vcard', W: 390, QS });
if (CASES.includes('tabs')) for (const QS of ['&shell=new', '&shell=old']) RUNS.push({ k: 'tabs', W: 320, H: 640, QS });
if (CASES.includes('stuck')) RUNS.push({ k: 'stuck', W: 390, QS: '&shell=new' });
if (CASES.includes('caps')) for (const [W, QS] of [[390, ''], [390, '&shell=new'], [1440, ''], [1440, '&parts=new']]) RUNS.push({ k: 'caps', W, QS });
if (CASES.includes('forgot')) for (const [W, QS] of [[390, ''], [1440, ''], [1440, '&parts=new']]) RUNS.push({ k: 'forgot', W, QS });
(async () => { const b = await chromium.launch(); const res = [];
  for (const R of RUNS) { const r = { ...R }; const posts = [], errs = [], photoGets = []; const ev = P[R.k];
    const c = await b.newContext({ viewport: { width: R.W, height: R.H || { 390: 844, 1194: 834, 1440: 900 }[R.W] }, hasTouch: R.W < 1300, isMobile: R.W <= 390, timezoneId: 'America/New_York' });
    await c.route('**/*', (rt) => { const rq = rt.request(); const m = rq.method(); const u = rq.url();
      if (m === 'GET' && /\/api\/host-photo\?v=/.test(u)) { photoGets.push(new URL(u).host); return rt.fulfill({ status: 200, contentType: 'image/png', body: PNG }); }
      if (['GET', 'HEAD', 'OPTIONS'].includes(m)) return rt.continue(); posts.push(m + ' ' + new URL(u).host); return rt.abort(); });
    await c.addInitScript(([e, photo, ver]) => { navigator.share = async () => {}; window.open = () => null; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (x) {}
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-profile', JSON.stringify(photo ? { name: 'Dana Lane', hostPhoto: ver } : { name: 'Dana Lane' }));
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [ev, R.k === 'photo', VER]);
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
    const shot = (n) => p.screenshot({ path: path.join(OUT, `${R.k}-${R.W}${R.QS.replace(/[&=]/g, '-')}${n ? '-' + n : ''}.png`) });
    try { await p.goto(BASE + R.QS, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(3500);
      if (R.k === 'photo') { r.door = await open(p, 'Make it yours'); await p.waitForTimeout(700);
        await p.getByRole('button', { name: /Invite page message/ }).first().click({ timeout: 6000 });
        await p.locator('[data-guests-kit="invite-design"]').waitFor({ timeout: 10000 });
        const fr = p.frameLocator('[data-invite-preview]').first(); await p.waitForTimeout(4000);
        r.frames = await p.locator('[data-invite-preview]').count();
        r.img = await fr.locator('img[data-host-avatar]').count(); r.ini = await fr.locator('[data-host-avatar].ini').count();
        r.loaded = r.img ? await fr.locator('img[data-host-avatar]').first().evaluate((el) => el.complete && el.naturalWidth > 0) : false;
        r.rowImg = await p.locator('[data-photo-row] img[data-host-avatar]').count();
        r.photoGets = photoGets.length; await shot();
        r.ok = r.frames > 0 && r.img > 0 && r.loaded && r.ini === 0; }
      if (R.k === 'vcard') { r.door = await open(p, 'People you’re hiring'); await p.waitForTimeout(900);
        await p.locator('[data-parts-kit="vendors"] [data-part-rows="vendors"] [data-row="vendor-b"]').click({ timeout: 6000 });
        const card = p.locator('.sheet[role="dialog"] .vcard.open'); await card.first().waitFor({ timeout: 6000 }); await p.waitForTimeout(700);
        r.m = await card.first().evaluate((el) => { const body = el.closest('.sheet-body') || el.closest('.sheet'); const b = body.getBoundingClientRect();
          const n = [...el.querySelectorAll('*')].find((x) => x.childElementCount === 0 && x.textContent.trim() === 'Lena Photo') || el; const q = n.getBoundingClientRect();
          return { nameTop: Math.round(q.top), nameBottom: Math.round(q.bottom), bodyTop: Math.round(b.top), bodyBottom: Math.round(b.bottom), cardH: Math.round(el.getBoundingClientRect().height), vh: innerHeight }; });
        await shot(); r.ok = r.m.nameTop >= r.m.bodyTop && r.m.nameBottom <= r.m.bodyBottom; }
      if (R.k === 'tabs') { const sel = /shell=new/.test(R.QS) ? '[data-shell-tabs] .shell-tab > span' : '[data-tt-bar] .tt-seg-b .nav-l';
        await p.locator(sel).first().waitFor({ timeout: 15000 }); await p.waitForTimeout(1200);
        r.m = await p.evaluate((s) => [...document.querySelectorAll(s)].map((el) => { const g = document.createRange(); g.selectNodeContents(el);
          const bx = [...g.getClientRects()].filter((q) => q.width > 0).map((q) => ({ l: q.left, r: q.right, t: q.top, b: q.bottom })); const btn = el.closest('button');
          return { text: el.textContent.trim(), bx, clipped: el.scrollWidth > el.clientWidth + 1 || btn.scrollWidth > btn.clientWidth + 1, ell: getComputedStyle(el).textOverflow === 'ellipsis' || getComputedStyle(btn).textOverflow === 'ellipsis' }; }), sel);
        let minClear = 99; for (let i = 0; i < r.m.length; i++) for (let j = i + 1; j < r.m.length; j++) for (const a of r.m[i].bx) for (const q of r.m[j].bx) minClear = Math.min(minClear, Math.max(Math.max(q.l - a.r, a.l - q.r), Math.max(q.t - a.b, a.t - q.b)));
        r.minClear = Math.round(minClear * 10) / 10; r.labels = r.m.map((l) => l.text); r.bad = r.m.filter((l) => !l.bx.length || l.clipped || l.ell || l.bx.some((q) => q.l < 0 || q.r > 320)).map((l) => l.text);
        await shot(); r.ok = r.m.length === 4 && r.minClear >= 4 && !r.bad.length; delete r.m; }
      if (R.k === 'stuck') { await p.locator('[data-shell-tabs] [role=tab], [data-shell-tabs] button').filter({ hasText: /Your plan/ }).first().click({ timeout: 6000 }); await p.waitForTimeout(700);
        const yp = p.locator('[data-your-plan]'); r.order = await yp.locator('[data-yp-section]').evaluateAll((rs) => rs.map((x) => x.dataset.ypSection));
        const st = yp.locator('[data-yp-section="help"]'); r.has = await st.count();
        if (r.has) { r.text = (await st.first().innerText()).replace(/\s+/g, ' '); r.h = Math.round((await st.first().boundingBox()).height); await st.first().scrollIntoViewIfNeeded(); await shot();
          await st.first().click({ timeout: 6000 }); await p.waitForTimeout(800); r.title = await p.locator('#sheet-title').first().textContent().catch(() => null); }
        const ai = r.order.indexOf('ask'); r.ok = !!r.has && ai >= 0 && r.order[ai + 1] === 'help' && r.h >= 44 && /Feeling stuck\?/.test(r.title || ''); }
      if (R.k === 'forgot') { r.door = await open(p, 'Food'); await p.waitForTimeout(1500); const seenOF = {};
        for (const [g, re] of [['drinks', /^\s*(Dr\s*)?Drinks/], ['supplies', /^\s*(S\s*)?Supplies/]]) { let hits = []; if (g === 'supplies') { await open(p, 'Food'); await p.waitForTimeout(1500); }
          for (let i = 0; i < 3 && !hits.length; i++) { const l = p.locator('button:visible, summary:visible, [role=button]:visible').filter({ hasText: re }); if (!(await l.count())) break;
            await l.last().click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(1000);
            hits = ((await p.evaluate(() => document.body.innerText)).match(/[^\n]{0,60}often forgotten/gi) || []).filter((x) => g === 'drinks' || !/lb bag/.test(x)); }
          seenOF[g] = hits.slice(0, 4); await shot(g); }
        r.seen = seenOF; r.iceFlag = (seenOF.drinks || []).some((x) => /lb/.test(x)); r.supplyFlags = (seenOF.supplies || []).length; r.ok = r.iceFlag && r.supplyFlags >= 2; }
      if (R.k === 'caps') { const texts = {};
        r.stage = await stage(p, 'The Day'); await p.waitForTimeout(1500); texts.day = await p.evaluate(() => document.body.innerText); await shot('day');
        for (const s of ['Your checklist', 'Shopping list']) { try { const d = await open(p, s); if (d) { await p.waitForTimeout(1200); texts[s] = await p.evaluate(() => document.body.innerText); } } catch (e) { texts[s] = ''; } }
        const all = Object.values(texts).join('\n');
        r.capsHits = [...new Set((all.match(/\b(BEHIND|NEXT|NOW) ·|· NOW ·|COMMONLY FORGOTTEN/g) || []))];
        r.sentence = [...new Set((all.match(/\b(Behind|Next) · [0-9:]+ ?[AP]M|· now · you run this|Commonly forgotten/g) || []))].slice(0, 6);
        r.reached = Object.keys(texts).filter((k) => texts[k]); r.ok = r.capsHits.length === 0; }
    } catch (e) { r.err = String(e).split('\n')[0].slice(0, 200); r.ok = false; await shot('err').catch(() => {}); }
    r.posts = posts.filter((x) => !/sentry|cloudflare/i.test(x)); r.errs = errs; res.push(r);
    console.log(`${r.ok ? 'OK ' : 'BAD'} ${R.k} ${R.W} ${R.QS || 'default'} ${JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k]) => !['k', 'W', 'QS', 'H', 'ok'].includes(k))))}`);
    await c.close(); }
  fs.writeFileSync(path.join(OUT, 'batch431.json'), JSON.stringify(res, null, 1)); console.log(`PASS ${res.filter((x) => x.ok).length}/${res.length}`); await b.close(); })();
