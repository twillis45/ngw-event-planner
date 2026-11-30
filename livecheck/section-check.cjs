// Generic section check — any section, either shell, live site or a local pre-merge build.
//   SECTION="Guests" [SHELL_APP=hostv4] [BASE=http://localhost:4173/] [SIZES=390,834,1194,1440] [MAXOPEN=8] node livecheck/section-check.cjs <outdir>
// SECTION is a regex matched against the hostv2 rail row / section door, and the hostv4 [data-plan-row] key or its text.
// Per size x scheme: page floors (unnamed controls, targets <44px except inline links, text <12px, AA contrast on solid
// backgrounds, sideways scroll). Then opens up to MAXOPEN controls that produce a NEW dialog/sheet (skipping anything that
// sends, removes, signs in or pays) and per sheet: floors, focus moved in, Tab stays in (of 10), Escape closes only the
// sheet, Back closes only the sheet. Signed out, made-up E2E_TEST_ plan, every write aborted, share/clipboard/open/sms stubbed.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const SHELL = process.env.SHELL_APP === 'hostv4' ? 'hostv4' : 'hostv2';
const BASE = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/').replace(/\/?$/, '/');
const U = BASE + SHELL + '/?noanalytics=1';
const SECTION = new RegExp(process.env.SECTION || 'Guests', 'i');
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-section'); fs.mkdirSync(OUT, { recursive: true });
const SIZES = (process.env.SIZES || '390,834,1194,1440').split(',').map(Number).map((w) => ({ 390: [390, 844], 834: [834, 1194], 1024: [1024, 1366], 1194: [1194, 834], 1440: [1440, 900], 1920: [1920, 1080] }[w]));
const SCHEMES = SHELL === 'hostv4' ? ['dark'] : (process.env.SCHEMES || 'dark,light').split(',');
const MAXOPEN = +(process.env.MAXOPEN || 8); const MAXPRESS = +(process.env.MAXPRESS || 40);
// Owner, 11/29: press everything, including sends, removes, sign-ins and pays. Only controls that just close or leave the
// section are skipped. Safety stays at the network: every write and sms:/mailto:/tel: is aborted and recorded per press.
const SKIP = new RegExp(process.env.SKIP || '^done$|^close$|^cancel$|^back|your plan$|^‹', 'i');
const RISKY = /send|remove|delete|sign|pay|post|text|email|call|share|nudge|invite|copy|download|log out|reset|clear|undo|lock|book|buy|order|checkout|upgrade|bring them in|save|mark/i;
const T = '2026-11-20T15:00:00.000Z'; const G = (id, name, x = {}) => ({ id, name, rsvp: 'pending', invitedAt: T, ...x });
const EV = { id: 'E2E_TEST_sc', name: 'E2E_TEST_ Dinner', type: 'Dinner Party', createdAt: '2026-11-20', date: '2026-12-19', startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venue: 'Our place', venueAddress: '123 Example St, Springfield, VA 22150',
  guestMode: 'list', guestCount: 9, guestEstimate: 9, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: '2026-12-09', invitesSentAt: T, budgetTotal: 1500,
  vendors: [{ id: 'v1', name: 'E2E_TEST_ Caterer', category: 'Catering', status: 'considering', phone: '(202) 555-0110', email: 'caterer@example.com' }],
  budget: [{ id: 'b1', label: 'Food', amount: 600 }], timeline: [],
  guests: [G('g1', 'Ada Pine', { group: 'Family', plusOne: 'Sam Pine', email: 'ada.pine@example.com', phone: '(202) 555-0101', rsvp: 'Yes' }), G('g2', 'Bo Reed', { group: 'Family', kids: 2, email: 'bo.reed@example.com' }), G('g3', 'Cy Lark', { group: 'Work', allergens: ['Peanut'], phone: '(202) 555-0102' }), G('g4', 'Di Moss'), G('g5', 'Eli Moss'), G('g6', 'Fay Hart'), G('g7', 'Gus Bay'), G('g8', 'Hal Fir'), G('g9', 'Ivy Oak')] };
const EVJ = process.env.EVENT_JSON ? JSON.parse(fs.readFileSync(process.env.EVENT_JSON, 'utf8')) : EV;

// In-page helpers, installed once per page.
const HELPERS = () => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && r.bottom > 0 && r.top < innerHeight * 3; };
  const cx = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); cx.canvas.width = cx.canvas.height = 1;
  const rgb = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (t, u) => [0, 1, 2].map((i) => t[i] * t[3] + u[i] * (1 - t[3])).concat(1);
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bgOf = (e) => { const L = []; for (let n = e; n; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.backgroundImage !== 'none') return null; const c = rgb(cs.backgroundColor); if (c[3] > 0) L.push(c); if (c[3] >= 0.99) break; } let a = L.length && L[L.length - 1][3] >= 0.99 ? L.pop() : rgb(getComputedStyle(document.body).backgroundColor); while (L.length) a = over(L.pop(), a); return a; };
  const name = (e) => (e.getAttribute('aria-label') || e.innerText || e.value || e.placeholder || e.title || (e.labels && e.labels[0] && e.labels[0].innerText) || '').trim();
  const dialogs = () => [...document.querySelectorAll('[role=dialog], [aria-modal=true], .gk-sheet, .sheet')].filter(vis);
  window.__sc = {
    vis, name, dialogs,
    floors(root) {
      root = root || document.body; const ctrls = [...root.querySelectorAll('button, a[href], [role=button], input, select, textarea, [role=switch]')].filter(vis).filter((e) => e.type !== 'hidden' && e.type !== 'file');
      const inline = (e) => (e.tagName === 'A' || e.classList.contains('link')) && e.parentElement && e.parentElement.innerText.trim().length > e.innerText.trim().length + 3;
      const small = ctrls.filter((e) => !inline(e)).filter((e) => { const r = e.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).map((e) => name(e).slice(0, 28) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height));
      const texts = [...root.querySelectorAll('*')].filter((e) => vis(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && !e.closest('[aria-hidden=true],[inert]'));
      const tiny = texts.filter((e) => parseFloat(getComputedStyle(e).fontSize) < 12).map((e) => e.innerText.trim().slice(0, 25) + ' ' + getComputedStyle(e).fontSize);
      const lowC = texts.map((e) => { const cs = getComputedStyle(e); if (parseFloat(cs.opacity) < 1) return null; const bg = bgOf(e); if (!bg) return null; let fg = rgb(cs.color); if (fg[3] < 1) fg = over(fg, bg); const a = lum(fg), b = lum(bg); const r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); const big = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && +cs.fontWeight >= 700); return r < (big ? 3 : 4.5) ? e.innerText.trim().slice(0, 25) + ' ' + r.toFixed(2) : null; }).filter(Boolean);
      return { controls: ctrls.length, unnamed: ctrls.filter((e) => !name(e)).map((e) => e.outerHTML.slice(0, 80)), small, tiny, lowC, sideways: document.documentElement.scrollWidth - innerWidth };
    },
    focus() { const e = document.activeElement; const top = dialogs().pop(); return { name: e && e !== document.body ? name(e).slice(0, 30) : '(body)', inTop: !!(top && e && top.contains(e) && top !== e.closest('.gk') ) || !!(top && e && top.contains(e) && !top.classList.contains('gk')) }; },
    mark() { dialogs().forEach((d) => d.setAttribute('data-sc-seen', '1')); },
    newDialog() { return dialogs().filter((d) => !d.hasAttribute('data-sc-seen') && !d.hasAttribute('data-sc-root') && !d.contains(document.querySelector('[data-sc-root]'))).pop() || null; },
    setRoot() { const gk = document.querySelector('.gk'); const d = dialogs().pop(); const root = gk && vis(gk) ? gk : d || document.querySelector('main') || document.body; root.setAttribute('data-sc-root', '1'); return (root.getAttribute('aria-label') || (root.querySelector('h1,h2') || {}).innerText || root.className || root.tagName).toString().trim().slice(0, 40); },
    rootStays() { const r = document.querySelector('[data-sc-root]'); return !!r && vis(r); },
    root() { return document.querySelector('[data-sc-root]') || document.body; },
    heading() { const h = [...document.querySelectorAll('main h1, main h2, h1, h2, .gk h2')].filter(vis)[0]; return h ? h.innerText.trim().slice(0, 40) : null; },
  };
};

(async () => { const b = await chromium.launch(); const res = [];
  for (const [w, h] of SIZES) for (const scheme of SCHEMES) {
    const vp = w + 'x' + h + '-' + scheme; const r = { vp, shell: SHELL, section: String(SECTION), base: BASE, page: null, sheets: [], presses: [], blocked: [], errs: [] };
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 1300, isMobile: w < 700, timezoneId: 'America/New_York' });
    await c.addInitScript(() => { navigator.share = async () => {}; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {}, write: async () => {}, readText: async () => '' }, configurable: true }); } catch (e) {} window.open = () => null; });
    await c.route('**/*', (rt) => { const q = rt.request(); if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(q.method()) || /^(sms|mailto|tel):/.test(q.url())) { r.blocked.push(q.method() + ' ' + q.url().replace(/^https?:\/\//, '').slice(0, 60)); return rt.abort(); } return rt.continue(); });
    const p = await c.newPage(); p.setDefaultTimeout(7000); p.on('pageerror', (e) => r.errs.push(String(e.message).slice(0, 140)));
    const open = async () => {
      await p.goto(U); await p.evaluate(([e, s]) => { localStorage.clear(); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', s); }, [EVJ, scheme]);
      await p.goto(U + (SHELL === 'hostv2' ? '&elegant=1&theme=' + scheme + (process.env.EXTRA_QS || '') : (process.env.EXTRA_QS || '')), { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1800);
      if (SHELL === 'hostv4') { const tab = p.getByRole('tab', { name: 'Your plan' }); if ((await tab.count()) && (await tab.first().isVisible())) await tab.first().click(); else { const show = p.getByRole('button', { name: 'Show places' }); if (await show.isVisible().catch(() => false)) { await show.click(); await p.waitForTimeout(400); } await p.locator('aside[aria-label="Places"] button', { hasText: 'Your plan' }).first().click(); }
        await p.waitForTimeout(500); const rows = p.locator('[data-plan-row]'); const n = await rows.count(); let hit = null; for (let i = 0; i < n; i++) { const k = await rows.nth(i).getAttribute('data-plan-row'); const t = await rows.nth(i).innerText(); if (SECTION.test(k) || SECTION.test(t)) { hit = rows.nth(i); break; } } if (!hit) throw new Error('no plan row matches ' + SECTION); await hit.click(); }
      else { const rail = p.locator('.srail-row').filter({ hasText: SECTION }); if (await rail.count()) await rail.first().click(); else { await p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).click(); await p.waitForTimeout(400); await p.locator('[data-door]').filter({ hasText: SECTION }).first().click(); } }
      await p.waitForTimeout(1300); await p.evaluate(HELPERS); const rt = await p.evaluate(() => __sc.setRoot()); await p.evaluate(() => [...__sc.root().querySelectorAll('button, [role=button]')].filter(__sc.vis).forEach((e, i) => e.setAttribute('data-sc-i', String(i)))); return rt;
    };
    try { r.root = await open(); const home = null;
      r.page = await p.evaluate(() => __sc.floors(__sc.root())); await p.screenshot({ path: path.join(OUT, vp + '-page.jpg'), type: 'jpeg', quality: 50 });
      // Candidate openers: visible buttons in the section that don't look like they send, remove, sign in or pay.
      const cands = await p.evaluate((skip) => { const re = new RegExp(skip, 'i'); const root = __sc.root(); const seen = new Set();
        return [...root.querySelectorAll('[data-sc-i]')].map((e) => ({ i: +e.getAttribute('data-sc-i'), n: __sc.name(e).replace(/\s+/g, ' ').slice(0, 40) })).filter((x) => x.n && !re.test(x.n) && !seen.has(x.n) && seen.add(x.n)); }, SKIP.source);
      r.candidates = cands.length; let opened = 0;
      for (const cand of cands) { if (opened >= MAXOPEN || r.presses.length + opened >= MAXPRESS) break;
        const s = { opener: cand.n, risky: RISKY.test(cand.n) }; const b0 = r.blocked.length; const e0 = r.errs.length;
        try { await p.evaluate(() => __sc.mark()); const el = p.locator('[data-sc-i="' + cand.i + '"]'); if (!(await el.count())) continue; await el.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(700);
          const isNew = await p.evaluate(() => !!__sc.newDialog());
          if (!isNew) { s.noSheet = true; await p.waitForTimeout(600); s.tried = r.blocked.slice(b0); s.pageErrs = r.errs.slice(e0); s.after = await p.evaluate(() => { const t = [...document.querySelectorAll('[role=status],[role=alert],.toast,[aria-live]')].map((e) => e.innerText.trim()).filter(Boolean); return t.join(' | ').slice(0, 160); }).catch(() => null); r.presses.push(s); await open(); continue; } opened++;
          s.title = await p.evaluate(() => { const d = __sc.newDialog(); return (d.getAttribute('aria-label') || (d.querySelector('h1,h2,h3') || {}).innerText || '').trim().slice(0, 40); });
          s.floors = await p.evaluate(() => __sc.floors(__sc.newDialog())); s.focusIn = await p.evaluate(() => { const d = __sc.newDialog(); return !!(d && d.contains(document.activeElement)); });
          let out = 0; for (let k = 0; k < 10; k++) { await p.keyboard.press('Tab'); if (!(await p.evaluate(() => { const d = __sc.newDialog(); return !!(d && d.contains(document.activeElement)); }))) out++; } s.tabOut = out;
          await p.screenshot({ path: path.join(OUT, vp + '-sheet-' + opened + '.jpg'), type: 'jpeg', quality: 50 });
          await p.keyboard.press('Escape'); await p.waitForTimeout(600); s.escape = await p.evaluate(() => ({ sheetGone: !__sc.newDialog(), sectionStays: __sc.rootStays() }));
          if (s.escape.sheetGone) s.focusBack = await p.evaluate(() => __sc.focus().name);
          await open(); await p.evaluate(() => __sc.mark()); const el2 = p.locator('[data-sc-i]').filter({ hasText: cand.n.slice(0, 20) }); const el3 = (await el2.count()) ? el2.first() : p.getByRole('button', { name: cand.n, exact: true }).first();
          await el3.click().catch(() => {}); await p.waitForTimeout(700);
          if (await p.evaluate(() => !!__sc.newDialog())) { await p.goBack().catch(() => {}); await p.waitForTimeout(900); await p.evaluate(HELPERS).catch(() => {}); s.back = await p.evaluate(() => ({ sheetGone: !__sc.newDialog(), sectionStays: __sc.rootStays() })).catch((e) => ({ error: String(e.message).slice(0, 60) })); }
          // Press the sheet's own risky actions (Send, Remove, Sign in, Pay...) and record what they tried to do.
          await open(); await p.evaluate(() => __sc.mark()); const el4 = p.locator('[data-sc-i="' + cand.i + '"]'); if (await el4.count()) { await el4.click().catch(() => {}); await p.waitForTimeout(700);
            const acts = await p.evaluate((src) => { const re = new RegExp(src, 'i'); const d = __sc.newDialog(); if (!d) return []; return [...d.querySelectorAll('button, a[href]')].filter(__sc.vis).map((e, i) => { e.setAttribute('data-sc-a', String(i)); return { i, n: __sc.name(e).replace(/\s+/g, ' ').slice(0, 40), dis: e.disabled || e.getAttribute('aria-disabled') === 'true' }; }).filter((x) => re.test(x.n)); }, RISKY.source);
            s.actions = []; for (const a of acts.slice(0, 4)) { const bb = r.blocked.length, ee = r.errs.length; if (!a.dis) await p.locator('[data-sc-a="' + a.i + '"]').click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(900);
              s.actions.push({ n: a.n, disabled: a.dis, tried: r.blocked.slice(bb), pageErrs: r.errs.slice(ee), said: await p.evaluate(() => [...document.querySelectorAll('[role=status],[role=alert],.toast,[aria-live]')].map((e) => e.innerText.trim()).filter(Boolean).join(' | ').slice(0, 140)).catch(() => null) }); } }
          s.tried = r.blocked.slice(b0); s.pageErrs = r.errs.slice(e0);
          s.ok = s.focusIn && s.tabOut === 0 && s.escape.sheetGone && s.escape.sectionStays && s.back && s.back.sheetGone && s.back.sectionStays && !s.floors.unnamed.length && !s.floors.small.length && !s.floors.tiny.length && !s.floors.lowC.length && s.floors.sideways <= 0;
        } catch (e) { s.error = String(e.message).split('\n')[0].slice(0, 120); }
        r.sheets.push(s); await open(); }
    } catch (e) { r.fatal = String(e.message).split('\n')[0].slice(0, 160); }
    r.blockedAll = [...new Set(r.blocked)]; res.push(r); await c.close();
    const pg = r.page || {}; console.log(vp, SHELL, r.fatal ? 'FATAL ' + r.fatal : `page: unnamed ${pg.unnamed.length} small ${pg.small.length} tiny ${pg.tiny.length} lowC ${pg.lowC.length} side ${pg.sideways} | sheets ${r.sheets.length}/${r.candidates} ok ${r.sheets.filter((s) => s.ok).length} | presses ${r.presses.length} | writes stopped ${r.blocked.length} | errs ${r.errs.length}`);
    for (const q of r.presses) if (q.tried.length || q.pageErrs.length || q.risky) console.log('   press', JSON.stringify({ o: q.opener, tried: q.tried, errs: q.pageErrs, said: q.after }));
    for (const s of r.sheets) if (s.actions && s.actions.length) console.log('   in', JSON.stringify(s.title || s.opener), JSON.stringify(s.actions.map((a) => ({ n: a.n, off: a.disabled, tried: a.tried, errs: a.pageErrs, said: a.said }))));
    for (const s of r.sheets) if (!s.ok) console.log('   sheet', JSON.stringify({ o: s.opener, t: s.title, focusIn: s.focusIn, tabOut: s.tabOut, esc: s.escape, back: s.back, f: s.floors && { u: s.floors.unnamed.length, s: s.floors.small.slice(0, 3), t: s.floors.tiny.length, c: s.floors.lowC.slice(0, 3), side: s.floors.sideways }, err: s.error }));
  }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
