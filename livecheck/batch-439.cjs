// #439 batch 4 (#427 #429 #432 #436). Signed out, made-up E2E_TEST_ plans, non-GET aborted, share/clipboard/open stubbed.
//  safety : Thanksgiving Hosting → What could go wrong: frozen turkey, undercooked bird, dietary need sit under "Safety — plan this first"
//           (nearest preceding severity label in reading order). 390/1194/1440/1920 × default, ?parts=new, ?shell=new&parts=new.
//  ink    : guest invite page (?rsvp=) on cloud-clay and midnight-gold:4 at 390/1194: title one ink (L* left vs right ≤ 2), no text-clip
//           gradient, sheet isolates, ::before/::after z −1 with no 118° sheen, paper spread ≤ 4 L* and top-left lift ≤ 2.5.
//  miy    : ?parts=new Make it yours = part page "What matters most about this one?" with "Who is it for?"; More → All five on one page →
//           the old sheet has the "Invite page message" (photo) row. No flag: old sheet asks "What matters most about this one?".
//  caps   : Watch Party full cooler bar → "Liquor for the bar" amount note has no WHAT THIS NUMBER IS / LIMITATION capitals; Beer recorded.
//   [CASES=...] node livecheck/batch-439.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = process.argv[2] || 'batch439'; fs.mkdirSync(OUT, { recursive: true });
const BASEURL = 'https://twillis45.github.io/ngw-event-planner/hostv2/'; const ROOT = BASEURL + '?noanalytics=1&elegant=1';
const CASES = (process.env.CASES || 'safety,ink,miy,caps').split(',');
const day = (n) => { const d = new Date(Date.now() - 5 * 3600e3); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const TG = { id: 'E2E_TEST_tg439', name: 'E2E_TEST_ Thanksgiving at ours', type: 'Thanksgiving Hosting', createdAt: day(-10), date: day(30), startTime: '15:00', startTimeSource: 'host',
  venueKind: 'home', venue: 'Home', venueCity: 'Springfield, VA', guestMode: 'count', guestEstimate: 14, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [] };
const INK = (style) => ({ id: 'E2E_TEST_ink439', rsvpCode: 'e2etestink439code', name: 'E2E_TEST_ Football Watch Party', type: 'Watch Party', date: day(46), startTime: '16:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueAddress: '12 Example Ln', venueCity: 'Springfield, VA', hostName: 'Sam', inviteStyle: style, guestEstimate: 20, guestMode: 'count', guests: [], vendors: [], budget: [], timeline: [] });
const MIY = { id: 'E2E_TEST_miy439', name: 'E2E_TEST_ Send-off', type: 'Retirement Party', createdAt: day(-10), date: day(40), guestMode: 'count', guestEstimate: 40, guestCountSource: 'host',
  venue: 'The Grange Hall', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', guests: [], vendors: [], budget: [], timeline: [] };
const BAR = { id: 'E2E_TEST_bar439', name: 'E2E_TEST_ Game day', type: 'Watch Party', date: day(12), startTime: '16:00', startTimeSource: 'host', createdAt: day(-5), venue: 'Home', venueKind: 'home',
  venueCity: 'Austin', venueState: 'TX', guestMode: 'count', guestEstimate: 30, guestCountSource: 'host', guests: [], vendors: [], budget: [], totalBudget: 3000, foodChoices: { potluck: 'Host provides all', alcohol: 'Full cooler bar' }, timeline: [] };
let ok = 0, n = 0; const rows = []; const log = (r) => { n++; if (r.ok) ok++; rows.push(r); console.log((r.ok ? 'ok ' : 'BAD') + ' ' + r.case + ' ' + JSON.stringify(r)); };
const LABELS = ['Safety — plan this first', 'Worth planning now', 'Keep an eye on it', 'Minor'];
(async () => { const b = await chromium.launch();
  const page = async (W, H, ev, url) => { const c = await b.newContext({ viewport: { width: W, height: H }, reducedMotion: 'reduce' }); const posts = [];
    await c.route('**/*', (rt) => { const m = rt.request().method(); if (['GET', 'HEAD', 'OPTIONS'].includes(m)) return rt.continue(); posts.push(m + ' ' + new URL(rt.request().url()).host); return rt.abort(); });
    await c.addInitScript((e) => { navigator.share = async () => {}; window.open = () => null; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (x) {}
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
    const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120))); await p.goto(url, { waitUntil: 'networkidle', timeout: 45000 }); await p.waitForTimeout(1500); return { c, p, errs, posts }; };
  const door = async (p, re) => { for (const sel of ['[data-shell-row]:visible', '.srail-row:visible']) { const l = p.locator(sel).filter({ hasText: re }); if (await l.count()) { await l.first().click({ timeout: 6000 }); return sel; } }
    const tab = p.locator('[data-shell-tabs] [role=tab], [data-shell-tabs] button').filter({ hasText: /Your plan/ });
    if (await tab.count()) { await tab.first().click(); await p.waitForTimeout(500); const s = p.locator('[data-yp-section]:visible, [data-yp-part]:visible').filter({ hasText: re }); if (await s.count()) { await s.first().click(); return 'tab'; } }
    const all = p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' });
    if (await all.count()) { await all.first().click(); await p.waitForTimeout(500); const d = p.locator('.sheet').last().locator('.sl-row, [data-door]').filter({ hasText: re }); if (await d.count()) { await d.first().click(); return 'all'; } }
    return null; };
  const tidy = (r, errs, posts) => ({ ...r, errs, posts: posts.filter((y) => !/sentry|cloudflare/i.test(y)) });

  if (CASES.includes('safety')) for (const [W, H] of [[390, 844], [1194, 834], [1440, 900], [1920, 1080]]) for (const qs of ['', '&parts=new', '&shell=new&parts=new']) {
    const { c, p, errs, posts } = await page(W, H, TG, ROOT + qs); const r = { case: 'safety', W, qs };
    try { r.door = await door(p, /^\s*What could go wrong/i); await p.waitForTimeout(1500);
      const scope = (await p.locator('[data-parts-kit="risks"]').count()) ? p.locator('[data-parts-kit="risks"]').first() : p.locator('.sheet').last();
      const t = (await scope.innerText()).replace(/\s+/g, ' ');
      const under = (needle) => { const i = t.toLowerCase().indexOf(needle); if (i < 0) return 'MISSING'; const after = t.slice(i, i + needle.length + 70); const fl = LABELS.map((L) => [L, after.indexOf(L)]).filter((x) => x[1] >= 0).sort((a, b) => a[1] - b[1]); if (fl.length) return fl[0][0]; let best = null, bi = -1; for (const L of LABELS) { const j = t.lastIndexOf(L, i); if (j > bi) { bi = j; best = L; } } return best; };
      r.frozen = under('still frozen'); r.undercooked = under('reads done on the clock'); r.dietary = under('dietary need'); r.labels = LABELS.filter((L) => t.includes(L));
      if (W === 390 || W === 1440) await p.screenshot({ path: path.join(OUT, `safety-${W}${qs.replace(/[&=]/g, '_')}.jpg`), type: 'jpeg', quality: 55 });
    } catch (e) { r.err = String(e).slice(0, 140); }
    r.ok = !r.err && [r.frozen, r.undercooked, r.dietary].every((x) => x === LABELS[0]) && !errs.length; log(tidy(r, errs, posts)); await c.close(); }

  if (CASES.includes('ink')) for (const style of ['cloud-clay', 'midnight-gold:4']) for (const [W, H] of [[390, 844], [1194, 834]]) {
    const ev = INK(style); const { c, p, errs, posts } = await page(W, H, ev, BASEURL + '?noanalytics=1&rsvp=' + ev.rsvpCode); const r = { case: 'ink', style, W };
    const lstarOf = async (buf, region) => p.evaluate(async ([b64, reg]) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
      const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0); const d = cx.getImageData(0, 0, img.width, img.height).data;
      const L = (x, y) => { const i = (y * img.width + x) * 4; const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; const Y = 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]); return Y > 0.008856 ? 116 * Math.cbrt(Y) - 16 : 903.3 * Y; };
      if (reg === 'title') { const third = (k, dark) => { const v = []; for (let y = 0; y < img.height; y++) for (let x = Math.floor(k * img.width / 3); x < Math.floor((k + 1) * img.width / 3); x++) v.push(L(x, y)); v.sort((a, b) => a - b); const nn = Math.max(1, Math.floor(v.length * 0.02)); const ink = dark ? v.slice(-nn) : v.slice(0, nn); return ink.reduce((s, q) => s + q, 0) / ink.length; };
        return { dark: [third(0, true), third(2, true)], light: [third(0, false), third(2, false)] }; }
      const cell = 24, cells = [], x0 = Math.floor(img.width * 0.06), y0 = Math.floor(img.height * 0.06);
      for (let y = y0; y + cell <= img.height - y0; y += cell) for (let x = x0; x + cell <= img.width - x0; x += cell) { let s = 0; for (let j = 0; j < cell; j += 2) for (let i = 0; i < cell; i += 2) s += L(x + i, y + j); cells.push({ x, y, v: s / ((cell / 2) ** 2) }); }
      const vals = cells.map((q) => q.v).sort((a, b) => a - b); const spread = vals[Math.floor(vals.length * 0.97)] - vals[Math.floor(vals.length * 0.03)];
      const mid = cells.filter((q) => Math.abs(q.x - img.width / 2) < img.width / 8 && Math.abs(q.y - img.height / 2) < img.height / 10); const corner = cells.filter((q) => q.x < x0 + img.width / 4 && q.y < y0 + img.height / 6);
      const avg = (a) => a.reduce((s, q) => s + q.v, 0) / a.length; return { spread: +spread.toFixed(2), lift: +(avg(corner) - avg(mid)).toFixed(2) }; }, [buf.toString('base64'), region]);
    try { await p.locator('.inv2-name').waitFor({ state: 'visible', timeout: 20000 }); await p.waitForTimeout(1500);
      const tl = await lstarOf(await p.locator('.inv2-name').screenshot(), 'title'); const pair = style.includes(':4') ? tl.dark : tl.light; r.titleDelta = +Math.abs(pair[0] - pair[1]).toFixed(2);
      r.layers = await p.evaluate(() => { const sheet = document.querySelector('.inv2-sheet'); const clipped = [...sheet.querySelectorAll('*')].filter((el) => { const cs = getComputedStyle(el); return /text/.test(cs.backgroundClip || '') || /text/.test(cs.webkitBackgroundClip || '') || (cs.webkitTextFillColor === 'rgba(0, 0, 0, 0)' && cs.webkitTextFillColor !== cs.color); }).map((el) => String(el.className));
        const bb = getComputedStyle(sheet, '::before'), aa = getComputedStyle(sheet, '::after'); return { clipped, isolation: getComputedStyle(sheet).isolation, beforeZ: bb.zIndex, afterZ: aa.zIndex, sheen: /118deg/.test(aa.backgroundImage), blend: [bb.mixBlendMode, aa.mixBlendMode] }; });
      if (W === 390) await p.screenshot({ path: path.join(OUT, `ink-${style.replace(':', '_')}-${W}.jpg`), type: 'jpeg', quality: 70 });
      await p.addStyleTag({ content: '.inv2-sheet > *{visibility:hidden !important}' }); await p.waitForTimeout(200); const bx = await p.locator('.inv2-sheet').boundingBox();
      r.paper = await lstarOf(await p.screenshot({ clip: { x: bx.x, y: bx.y, width: bx.width, height: Math.min(bx.height, H - bx.y) } }), 'paper');
    } catch (e) { r.err = String(e).slice(0, 140); }
    const L = r.layers || {}; r.ok = !r.err && r.titleDelta <= 2 && L.clipped && !L.clipped.length && L.isolation === 'isolate' && L.beforeZ === '-1' && L.afterZ === '-1' && !L.sheen && (L.blend || []).every((x) => x === 'normal') && r.paper && r.paper.spread <= 4 && r.paper.lift <= 2.5 && !errs.length;
    log(tidy(r, errs, posts)); await c.close(); }

  if (CASES.includes('miy')) for (const [W, H] of [[390, 844], [1194, 834], [1440, 900]]) for (const qs of ['&parts=new', '&shell=new&parts=new', '']) {
    const { c, p, errs, posts } = await page(W, H, MIY, ROOT + qs); const r = { case: 'miy', W, qs };
    try { r.door = await door(p, /^\s*Make it yours/i); await p.waitForTimeout(1200); const kit = p.locator('[data-parts-kit="meaning"]');
      r.kit = await kit.count();
      if (r.kit) { r.hero = (await kit.locator('[data-part-hero] .fig').first().innerText().catch(() => '')).trim(); r.q = (await kit.locator('[data-heart-ask] .gk-q').first().innerText().catch(() => '')).trim();
        await kit.getByRole('button', { name: 'More' }).first().click(); await p.waitForTimeout(500); await p.locator('[data-more] [data-row="all"]').first().click(); await p.waitForTimeout(800); }
      r.sheetTitle = await p.locator('#sheet-title').last().innerText().catch(() => null); const sh = p.locator('.sheet[role="dialog"]').last(); const st = (await sh.innerText().catch(() => '')).replace(/\s+/g, ' ');
      r.what = /What matters most about this one\?/.test(st); r.protecting = /really protecting/.test(st); r.photoRow = await p.getByRole('button', { name: /Invite page message/ }).count();
      if (r.photoRow) { await p.getByRole('button', { name: /Invite page message/ }).first().click(); await p.waitForTimeout(900); r.after = (await p.locator('#sheet-title').last().innerText().catch(() => '')) || null; r.photoBits = /photo/i.test(await p.locator('.sheet, [data-parts-kit]').last().innerText().catch(() => '')); }
      if (W === 390) await p.screenshot({ path: path.join(OUT, `miy-${W}${qs.replace(/[&=]/g, '_')}.jpg`), type: 'jpeg', quality: 55 });
    } catch (e) { r.err = String(e).slice(0, 140); }
    r.ok = !r.err && !errs.length && r.photoRow > 0 && !r.protecting && (qs.includes('parts=new') ? r.kit > 0 && r.hero === 'What matters most about this one?' && r.q === 'Who is it for?' && r.sheetTitle === 'Make it yours' : r.kit === 0 && r.what);
    log(tidy(r, errs, posts)); await c.close(); }

  if (CASES.includes('caps')) for (const [W, H] of [[390, 844], [1194, 834]]) {
    const { c, p, errs, posts } = await page(W, H, BAR, ROOT); const r = { case: 'caps', W };
    try { await door(p, /^\s*Food, drinks/i); await p.waitForTimeout(1200); const sh = p.locator('.sheet').last();
      const g = sh.locator('.fgroup', { has: p.locator('.fg-label', { hasText: /^Drinks/ }) }).first(); if (!(await g.evaluate((x) => x.classList.contains('open')))) await g.locator('.fg-head').click(); await p.waitForTimeout(500);
      for (const nm of ['Liquor for the bar', 'Beer']) try { const row = g.locator('.f-name').filter({ hasText: new RegExp('^' + nm) }).first(); await row.click(); await p.waitForTimeout(700);
        const t = (await sh.innerText()).replace(/\s+/g, ' '); const m = t.match(new RegExp(nm + '[^]{0,700}?(Price|What you paid)')); const s = m ? m[0] : '';
        r[nm === 'Beer' ? 'beer' : 'liquor'] = { caps: [...new Set(s.match(/\b[A-Z]{3,}\b/g) || [])], note: s.replace(/^.*?Amount/, 'Amount').slice(0, 260) };
        if (W === 390 && nm !== 'Beer') await p.screenshot({ path: path.join(OUT, `caps-liquor-${W}.jpg`), type: 'jpeg', quality: 60 }); await row.click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(400); } catch (e) { r[nm === 'Beer' ? 'beerErr' : 'liquorErr'] = String(e).slice(0, 80); }
    } catch (e) { r.err = String(e).slice(0, 140); }
    r.ok = !r.err && !r.liquorErr && !!r.liquor && r.liquor.note.length > 40 && !r.liquor.caps.length && !errs.length; log(tidy(r, errs, posts)); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(rows, null, 1)); console.log(`TOTAL ${ok}/${n}`); await b.close(); })();
