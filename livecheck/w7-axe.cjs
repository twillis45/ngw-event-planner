// Stage 9 W7: stage 4 instruments on the live build. axe-core (WCAG 2.0/2.1 A+AA) plus measure-dont-look
// (text contrast from computed colors, page overflow, tap targets under 44px) in light AND dark, at 390 and 1440.
// Screens: board, each plan part, guest list, invite, settings, public RSVP page, legal/security pages.
// Signed out, made-up E2E_TEST_ plan (example.com, 555), non-GET aborted, share/clipboard/open stubbed.
//   [ONLY=board,food,...] [THEMES=light,dark] [WIDTHS=390,1440] node livecheck/w7-axe.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const AXE = fs.readFileSync(process.env.AXE || '/tmp/claude-0/-home-user-ngw-event-planner/9b16df4a-0e09-5877-b2be-59563b3f6747/scratchpad/prwt/node_modules/axe-core/axe.min.js', 'utf8');
const BASE = process.env.BASE || 'https://events.noguessworksystems.com/'; const HV2 = BASE + 'hostv2/'; const ROOT = HV2 + '?noanalytics=1&elegant=1';
const OUT = path.resolve(process.argv[2] || 'w7'); fs.mkdirSync(OUT, { recursive: true });
const day = (n) => { const d = new Date(Date.now() - 5 * 3600e3); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const EV = { id: 'E2E_TEST_w7', rsvpCode: 'e2etestw7code', name: 'E2E_TEST_ Birthday dinner', type: 'Dinner Party', createdAt: day(-6), date: day(30), startTime: '18:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueAddress: '12 Example Ln', venueCity: 'Springfield, VA', hostName: 'Sam', guestMode: 'list', guestCountSource: 'host', totalBudget: 1200,
  guests: [{ id: 'g1', name: 'Jordan Hale', rsvp: 'Yes', email: 'jordan@example.com', phone: '555-0101' }, { id: 'g2', name: 'Dee Park', rsvp: 'Yes', email: 'dee@example.com', phone: '555-0102' },
    { id: 'g3', name: 'Sam Ortiz', rsvp: 'No', email: 'sam@example.com' }, { id: 'g4', name: 'Rosa Lane', email: 'rosa@example.com' }, { id: 'g5', name: 'Kai Moreno', rsvp: 'Maybe', email: 'kai@example.com' }],
  vendors: [], budget: [], timeline: [] };
const PARTS = [['food', /Food, drinks & supplies|Food & drinks|spread/i], ['venue', /^Venue|Where/i], ['money', /Your money|Money|Budget/i], ['checklist', /Your checklist|Checklist/i],
  ['date', /^Date & time/i], ['space', /Space, seats & helpers/i], ['seating', /Who sits where/i], ['vendors', /People you.re hiring|Vendors/i], ['calls', /Calls to make/i], ['guests', /Guest list|^Guests|Guests & invite/i]];
const SCREENS = [{ key: 'board', url: ROOT }, ...PARTS.map(([key, re]) => ({ key, url: ROOT, part: re })), { key: 'invite', url: ROOT + '&open=invite' }, { key: 'settings', url: ROOT + '&open=settings' },
  { key: 'rsvp', url: HV2 + '?noanalytics=1&rsvp=' + EV.rsvpCode }, ...['privacy', 'terms', 'refunds', 'security'].map((k) => ({ key: 'legal-' + k, url: HV2 + 'legal/' + k + '.html', bare: true }))]
  .filter((s) => !process.env.ONLY || process.env.ONLY.split(',').includes(s.key));
async function openPart(p, re) {
  const tries = [
    async () => { const r = p.locator('[data-plan-row]:visible, [data-shell-row]:visible, [data-shell-place]:visible').filter({ hasText: re }); if (await r.count()) { await r.first().click(); return 'row'; } },
    async () => { const r = p.locator('.srail-row:visible').filter({ hasText: re }); if (await r.count()) { await r.first().click(); return 'rail'; } },
    async () => { const a = p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }); if (await a.count()) { await a.first().click(); await p.waitForTimeout(500);
      const d = p.locator('.sheet').last().locator('[data-door]').filter({ hasText: re }); if (await d.count()) { await d.first().click(); return 'doors'; } } },
    async () => { if (await p.locator('.sheet:visible').count()) { await p.keyboard.press('Escape'); await p.waitForTimeout(400); } const b = p.locator('button[aria-label]:visible'); const n = await b.count(); for (let i = 0; i < n; i++) { const l = await b.nth(i).getAttribute('aria-label'); if (re.test(l || '')) { await b.nth(i).click(); return 'aria'; } } },
    async () => { const b = p.getByRole('button', { name: re }); if (await b.count()) { await b.first().click(); return 'role'; } },
  ];
  for (const t of tries) { const how = await t().catch(() => null); if (how) return how; } return null;
}
// measure-dont-look: computed text color vs the nearest opaque ancestor background (alpha-composited), page overflow, tap targets.
const MEASURE = () => {
  const vis = (e) => { const b = e.getBoundingClientRect(); const s = getComputedStyle(e); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && parseFloat(s.opacity) > 0.05; };
  const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; };
  const lum = ({ r, g, b }) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const mix = (top, bot) => ({ r: top.r * top.a + bot.r * (1 - top.a), g: top.g * top.a + bot.g * (1 - top.a), b: top.b * top.a + bot.b * (1 - top.a), a: 1 });
  const sel = (e) => { let s = e.tagName.toLowerCase(); if (e.id) return s + '#' + e.id; const d = [...e.attributes].find((a) => a.name.startsWith('data-')); if (d) s += '[' + d.name + (d.value && d.value.length < 24 ? '="' + d.value + '"' : '') + ']'; else if (e.classList.length) s += '.' + [...e.classList].slice(0, 2).join('.'); const par = e.parentElement; if (par && !e.id) { const pd = [...par.attributes].find((a) => a.name.startsWith('data-')) ; if (pd) s = '[' + pd.name + '] > ' + s; else if (par.classList.length) s = '.' + par.classList[0] + ' > ' + s; } return s; };
  const bgOf = (e) => { const stack = []; let unknown = false; for (let n = e; n; n = n.parentElement) { const s = getComputedStyle(n); if (s.backgroundImage && s.backgroundImage !== 'none') unknown = true; const c = parse(s.backgroundColor); if (c && c.a > 0) { stack.push(c); if (c.a >= 1) break; } }
    let bg = { r: 255, g: 255, b: 255, a: 1 }; const root = parse(getComputedStyle(document.documentElement).backgroundColor); if (root && root.a > 0 && !stack.some((c) => c.a >= 1)) bg = root; for (let i = stack.length - 1; i >= 0; i--) bg = stack[i].a >= 1 ? stack[i] : mix(stack[i], bg); return { bg, unknown }; };
  const low = []; let texts = 0, unknownBg = 0, small12 = 0; const seen = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let t = walker.nextNode(); t; t = walker.nextNode()) { const txt = t.nodeValue.trim(); if (txt.length < 2) continue; const e = t.parentElement; if (!e || seen.has(e) || !vis(e)) continue; seen.add(e);
    if (e.closest('[aria-hidden="true"], script, style, noscript, svg')) continue; const r = e.getBoundingClientRect(); if (r.bottom < 0 || r.right < 0 || r.left > innerWidth) continue;
    const s = getComputedStyle(e); const fg = parse(s.color); if (!fg) continue; const { bg, unknown } = bgOf(e); texts++;
    if (unknown) { unknownBg++; (window.__w7px = window.__w7px || []).push({ el: e, sel: sel(e), text: txt.slice(0, 40), fg: s.color, px: parseFloat(s.fontSize), bold: parseInt(s.fontWeight, 10) >= 700 }); continue; }
    const f = fg.a < 1 ? mix(fg, bg) : fg; const L1 = lum(f), L2 = lum(bg); const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const px = parseFloat(s.fontSize); const bold = parseInt(s.fontWeight, 10) >= 700; const large = px >= 24 || (bold && px >= 18.66); if (px < 12) small12++;
    const need = large ? 3 : 4.5; if (ratio < need) low.push({ sel: sel(e), text: txt.slice(0, 40), ratio: Math.round(ratio * 100) / 100, need, px: Math.round(px * 10) / 10, fg: s.color, bg: `rgb(${Math.round(bg.r)}, ${Math.round(bg.g)}, ${Math.round(bg.b)})` }); }
  const ctl = [...document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=tab], [role=link], [role=radio], [role=checkbox], [role=switch], [tabindex]:not([tabindex="-1"])')].filter(vis);
  const tiny = ctl.filter((e) => { if (e.closest('p, li p') && e.tagName === 'A') return false; const b = e.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight * 3) return false;
    // effective hit area: the element or a labelling/wrapping label, whichever is larger
    let w = b.width, h = b.height; const lab = e.closest('label') || (e.id && document.querySelector('label[for="' + e.id + '"]')); if (lab) { const lb = lab.getBoundingClientRect(); w = Math.max(w, lb.width); h = Math.max(h, lb.height); }
    return Math.min(w, h) < 44; }).map((e) => { const b = e.getBoundingClientRect(); return { sel: sel(e), name: (e.getAttribute('aria-label') || e.innerText || e.value || '').trim().replace(/\s+/g, ' ').slice(0, 30), w: Math.round(b.width), h: Math.round(b.height) }; });
  return { overflow: document.documentElement.scrollWidth > innerWidth + 1 ? document.documentElement.scrollWidth - innerWidth : 0, texts, unknownBg, small12, low, controls: ctl.length, tiny };
};
// Pixel check for text over images/gradients: hide all text, screenshot the viewport, read the background under each
// text box from the pixels, and compare its median (and worst) sample with the text color. Scrolls the window in steps.
async function pixelPass(p) {
  const out = { measured: 0, skipped: 0, low: [] }; const done = new Set();
  // scrollers: the window plus visible inner scroll panels (sheets, panes), each stepped by most of its height
  const plan = await p.evaluate(() => { const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 100 && b.height > 100; };
    const inner = [...document.querySelectorAll('*')].filter((e) => { const s = getComputedStyle(e); return /(auto|scroll)/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 40 && vis(e); });
    inner.forEach((e, i) => e.setAttribute('data-w7scroll', i));
    const list = [{ w: 1, steps: Math.min(5, Math.ceil(document.documentElement.scrollHeight / innerHeight)) }];
    inner.forEach((e, i) => list.push({ i, steps: Math.min(6, Math.ceil(e.scrollHeight / (e.clientHeight * 0.8))) })); return list; });
  const pos = []; plan.forEach((sc) => { for (let k = 0; k < sc.steps; k++) pos.push({ ...sc, k }); }); out.positions = pos.length;
  for (const ps of pos.slice(0, 24)) {
    await p.evaluate((ps) => { if (ps.w) window.scrollTo(0, ps.k * innerHeight); else { const e = document.querySelector('[data-w7scroll="' + ps.i + '"]'); if (e) e.scrollTop = ps.k * e.clientHeight * 0.8; } }, ps); await p.waitForTimeout(250);
    await p.addStyleTag({ content: '*{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;caret-color:transparent!important}' }).then((h) => h.evaluate((n) => n.setAttribute('data-w7hide', '1')));
    await p.waitForTimeout(120); const shot = (await p.screenshot({ type: 'png' })).toString('base64');
    await p.evaluate(() => document.querySelectorAll('[data-w7hide]').forEach((n) => n.remove()));
    const got = await p.evaluate(async ([b64, doneArr]) => {
      const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
      const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); const v = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; };
      const lum = ({ r, g, b }) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
      const cr = (a, b) => { const A = lum(a), B = lum(b); return (Math.max(A, B) + 0.05) / (Math.min(A, B) + 0.05); };
      const res = []; const skip = [];
      (window.__w7px || []).forEach((it, i) => { if (doneArr.includes(i)) return; const b = it.el.getBoundingClientRect(); if (b.top < 0 || b.bottom > innerHeight || b.left < 0 || b.right > innerWidth || b.width < 2 || b.height < 2) return;
        if (it.el.closest('[inert]')) { skip.push(i); return; } const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); if (!hit || !(it.el === hit || it.el.contains(hit) || hit.contains(it.el))) { skip.push(i); return; }
        const samples = []; for (let y = 0; y < 5; y++) for (let x = 0; x < 7; x++) { const px = Math.floor(b.left + (x + 0.5) * b.width / 7), py = Math.floor(b.top + (y + 0.5) * b.height / 5); const d = cx.getImageData(px, py, 1, 1).data; samples.push({ r: d[0], g: d[1], b: d[2], a: 1 }); }
        let fg = parse(it.fg); if (fg.a < 1) { const m = samples[17]; fg = { r: fg.r * fg.a + m.r * (1 - fg.a), g: fg.g * fg.a + m.g * (1 - fg.a), b: fg.b * fg.a + m.b * (1 - fg.a), a: 1 }; }
        const rs = samples.map((s) => cr(fg, s)).sort((a, b) => a - b); res.push({ i, sel: it.sel, text: it.text, px: Math.round(it.px * 10) / 10, need: (it.px >= 24 || (it.bold && it.px >= 18.66)) ? 3 : 4.5, ratio: Math.round(rs[Math.floor(rs.length / 2)] * 100) / 100, worst: Math.round(rs[0] * 100) / 100, fg: it.fg, bg: 'pixels' }); });
      return { res, skip }; }, [shot, [...done]]);
    out.occluded = (out.occluded || 0) + got.skip.length; for (const g of got.res) { done.add(g.i); out.measured++; if (g.ratio < g.need) { const { i, ...rest } = g; out.low.push(rest); } }
  }
  await p.evaluate(() => { window.scrollTo(0, 0); document.querySelectorAll('[data-w7scroll]').forEach((e) => { e.scrollTop = 0; }); }); out.skipped = (await p.evaluate(() => (window.__w7px || []).length)) - out.measured; return out;
}
(async () => { const b = await chromium.launch(); const res = [];
  for (const theme of (process.env.THEMES || 'light,dark').split(',')) for (const W of (process.env.WIDTHS || '390,1440').split(',').map(Number)) for (const sc of SCREENS) {
    const H = W === 390 ? 844 : 900; const r = { theme, W, key: sc.key };
    const c = await b.newContext({ viewport: { width: W, height: H }, isMobile: W === 390, hasTouch: W === 390, deviceScaleFactor: 1, bypassCSP: true, colorScheme: theme, reducedMotion: 'reduce', timezoneId: 'America/New_York' });
    const posts = []; await c.route('**/*', (rt) => { const m = rt.request().method(); if (['GET', 'HEAD', 'OPTIONS'].includes(m)) return rt.continue(); posts.push(m + ' ' + new URL(rt.request().url()).host); return rt.abort(); });
    await c.addInitScript(([e, th]) => { navigator.share = async () => {}; window.open = () => null; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (x) {}
      let ss; try { ss = sessionStorage; } catch (x) { return; } if (ss.getItem('seeded')) return; ss.setItem('seeded', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th); }, [EV, theme]);
    const p = await c.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 120)));
    try {
      const resp = await p.goto(sc.url, { waitUntil: 'networkidle', timeout: 45000 }).catch((e) => { r.gotoErr = String(e.message).split('\n')[0].slice(0, 100); return null; }); r.status = resp ? resp.status() : null;
      await p.waitForTimeout(sc.bare ? 600 : 1800);
      if (sc.part) { r.how = await openPart(p, sc.part); await p.waitForTimeout(1400); if (!r.how) r.note = 'part not reached'; }
      await p.mouse.move(1, 1).catch(() => {}); await p.waitForTimeout(300); // resting state: no hover left over from the tap that opened the part
      if (sc.key === 'invite') r.reached = await p.locator('[data-invite-panel]').count() > 0;
      if (sc.key === 'settings') r.reached = await p.getByText(/settings|Sign in/i).count() > 0;
      r.htmlTheme = await p.evaluate(() => document.documentElement.getAttribute('data-theme') || document.body.getAttribute('data-theme') || null);
      await p.addScriptTag({ content: AXE });
      const ax = await p.evaluate(async () => { const o = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }, resultTypes: ['violations', 'incomplete'] });
        const m = (v) => ({ id: v.id, impact: v.impact, help: v.help, n: v.nodes.length, nodes: v.nodes.slice(0, 8).map((n) => ({ t: n.target.join(' '), s: (n.any[0] && n.any[0].data && n.any[0].data.contrastRatio) ? n.any[0].data.contrastRatio + ':1 ' + (n.any[0].data.fgColor || '') + ' on ' + (n.any[0].data.bgColor || '') : undefined })) });
        return { v: o.violations.map(m), inc: o.incomplete.filter((x) => x.id === 'color-contrast').map((x) => ({ id: x.id, n: x.nodes.length })) }; });
      r.axe = ax.v; r.incomplete = ax.inc; r.measure = await p.evaluate(MEASURE); r.measure.px = await pixelPass(p);
      r.measure.low.push(...r.measure.px.low);
      await p.screenshot({ path: path.join(OUT, `${theme}-${W}-${sc.key}.jpg`), type: 'jpeg', quality: 45 });
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); }
    r.errs = errs; r.posts = posts.filter((x) => !/cloudflareinsights|cdn-cgi/.test(x)).length; r.postsAll = posts.length;
    const serious = (r.axe || []).filter((v) => ['serious', 'critical'].includes(v.impact));
    r.ok = !r.error && !r.gotoErr && (r.status || 200) < 400 && serious.length === 0 && r.measure && r.measure.low.length === 0;
    res.push(r);
    console.log((r.ok ? 'ok ' : 'BAD') + ' ' + JSON.stringify({ theme, W, key: sc.key, st: r.status, how: r.how, reached: r.reached, note: r.note, ht: r.htmlTheme, axe: (r.axe || []).map((v) => v.impact + ':' + v.id + 'x' + v.n), inc: r.incomplete,
      low: r.measure && r.measure.low.length, lowMin: r.measure && r.measure.low.length ? Math.min(...r.measure.low.map((x) => x.ratio)) : null, unk: r.measure && r.measure.unknownBg, pxm: r.measure && r.measure.px && (r.measure.px.measured + '/' + (r.measure.px.measured + r.measure.px.skipped) + ' occ' + (r.measure.px.occluded || 0)), ov: r.measure && r.measure.overflow, tiny: r.measure && r.measure.tiny.length, err: r.error || r.gotoErr, errs }).slice(0, 600));
    await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
