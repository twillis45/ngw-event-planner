// INDEPENDENT SCORER'S MEASUREMENT (light lights). Evidence only: asserts nothing. Runs the SAME script against live and the branch.
// LLS_BUILD=live|br names the output. Output: LLS_OUT/<build>/data_<vp>_<theme>.json and shots/*.png
import fs from 'node:fs';
import { test as base } from '@playwright/test';
import { settled, dateIn } from './fixtures.mjs';
import { PNG } from './a11yKit.mjs';

const test = base;
const BUILD = process.env.LLS_BUILD || 'x';
const OUT = (process.env.LLS_OUT || '/tmp/lls') + '/' + BUILD + '/'; fs.mkdirSync(OUT + 'shots/', { recursive: true });

const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const mk = (id, budget) => ({ id, name: 'Anniversary in Cancún', type: 'Couples Trip', date: dateIn(40), endDate: dateIn(45),
  createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), venueCity: 'Cancún', venueState: '', venueCountry: 'MX',
  isDestination: true, passRequired: true, passReasons: ['destination'], guestMode: 'list', guestEstimate: 6, guestCountSource: 'host', guests: Array.from({ length: 6 }, (_, i) => g(i, i < 3 ? 'Yes' : 'Pending')), vendors: [],
  budget, timeline: [],
  flights: { from: 'BWI', airports: [{ code: 'CUN', name: 'Cancún Intl' }], options: [
    { airline: 'Delta', total: 683, source: 'duffel', searchedAt: '2026-12-13T20:42:00Z', offerId: 'k-de', expiresAt: '2099-01-01T00:00:00Z', departAt: dateIn(40) + 'T07:05:00', arriveAt: dateIn(40) + 'T09:20:00', stops: 0, durationMin: 195 },
    { airline: 'American', total: 655, source: 'duffel', searchedAt: '2026-12-13T20:42:00Z', offerId: 'k-am', expiresAt: '2099-01-01T00:00:00Z', departAt: dateIn(40) + 'T06:10:00', arriveAt: dateIn(40) + 'T14:10:00', stops: 1, durationMin: 540 }] } });
const SCN = {
  A: mk('c-ll', [{ id: 'food', category: 'Food', budgeted: 600, actual: 150 }, { id: 'stay', category: 'Lodging', budgeted: 900, actual: 300 }]),
  B: mk('c-llb', [{ id: 'food', category: 'Food', budgeted: 200, actual: 520 }, { id: 'stay', category: 'Lodging', budgeted: 400, actual: 380 }, { id: 'fun', category: 'Fun', budgeted: 100, actual: 140 }]),
};

const VPS = [['1440', { width: 1440, height: 900 }, true, false], ['390', { width: 390, height: 844 }, false, false], ['820', { width: 820, height: 1180 }, false, true], ['1180', { width: 1180, height: 820 }, true, true]];

const freeze = (page) => page.evaluate(() => { try { const sh = new CSSStyleSheet(); sh.replaceSync('*,*::before,*::after{animation:none !important;transition:none !important;caret-color:transparent !important}'); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sh]; } catch (e) { /* */ } document.getAnimations().forEach((a) => { try { a.cancel(); } catch (e) { /* */ } }); });
const tab = async (page, id, wide) => { await (wide ? page.locator(`[data-shell-place="${id}"]`) : page.locator(`[data-shell-tab="${id}"]`)).first().click(); await page.waitForTimeout(700); };

const boot = async (page, theme, ev, query = '') => {
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((ev) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
  await page.goto('./?neu=1&noanalytics=1' + query + '&theme=' + theme); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  await page.mouse.move(0, 0); await freeze(page); await page.waitForTimeout(250);
};

// in-page dump: every lit key, every amber painter (element and pseudo), every text run that sits on an amber layer
const DUMP = () => {
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const oklch = (c) => { const [r, g, b] = c.map(lin); const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s; return { C: Math.hypot(A, B), h: (Math.atan2(B, A) * 180 / Math.PI + 360) % 360 }; };
  const parse = (s) => { if (!s) return null; s = s.trim(); let m;
    if ((m = /^rgba?\(([^)]+)\)$/.exec(s))) { const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { c: p.slice(0, 3), a: p.length > 3 ? p[3] : 1 }; }
    if ((m = /^color\(srgb ([^)]+)\)$/.exec(s))) { const p = m[1].split(/[ /]+/).filter(Boolean).map(Number); return { c: p.slice(0, 3).map((v) => v * 255), a: p.length > 3 ? p[3] : 1 }; }
    return null; };
  const over = (f, a, b) => f.map((v, i) => v * a + b[i] * (1 - a));
  const hexs = (s) => (s.match(/rgba?\([^)]+\)|color\(srgb [^)]+\)/g) || []).map(parse).filter(Boolean);
  const isAmber = (p) => { if (!p || p.a < 0.12) return false; const o = oklch(p.c); return o.C >= 0.05 && o.h >= 50 && o.h <= 95; };
  const label = (e) => e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
  const own = (e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim().replace(/\s+/g, ' ');
  // ground candidates for element e: the colors that can be under it (stops of gradients on the way up)
  const groundOf = (host) => { const chain = []; for (let e = host; e; e = e.parentElement) chain.unshift(e);
    let cands = [[255, 255, 255]]; const amberLayers = [];
    for (const e of chain) { const cs = getComputedStyle(e); const bg = parse(cs.backgroundColor);
      if (bg && bg.a > 0) { if (e !== host || true) { cands = cands.map((c) => over(bg.c, bg.a, c)); if (isAmber(bg)) amberLayers.push(label(e)); } }
      if (cs.backgroundImage && cs.backgroundImage !== 'none' && /gradient/.test(cs.backgroundImage)) { const st = hexs(cs.backgroundImage); if (st.length) { const nx = []; for (const c of cands) for (const s of st) nx.push(over(s.c, s.a, c)); nx.sort((a, b) => lum(a) - lum(b)); cands = [nx[0], nx[nx.length - 1]]; if (st.some(isAmber)) amberLayers.push(label(e) + ' (gradient)'); } } }
    return { cands, amberLayers }; };
  const R = (r) => ({ x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) });
  const visible = (e) => { const r = e.getBoundingClientRect(); if (!e.getClientRects().length || r.width < 1 || r.height < 1) return false; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return false; return true; };
  const LIT = /rgba\(77, 163, 255, [\d.]+\) 0px -2px 0px 0px inset/;
  const out = { lits: [], ambers: [], texts: [] }; let li = 0;
  document.querySelectorAll('[data-lls]').forEach((x) => x.removeAttribute('data-lls'));
  for (const e of document.querySelectorAll('body *')) {
    if (!visible(e)) continue;
    const cs = getComputedStyle(e);
    if (LIT.test(cs.boxShadow)) { const r = e.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) { e.setAttribute('data-lls', String(li)); out.lits.push({ i: li++, label: label(e), text: (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 30), alpha: +(LIT.exec(cs.boxShadow)[0].match(/[\d.]+\)/) ? /rgba\(77, 163, 255, ([\d.]+)\)/.exec(cs.boxShadow)[1] : 0), rect: R(r), boxShadow: cs.boxShadow, bg: cs.backgroundColor, bgi: cs.backgroundImage.slice(0, 160), color: cs.color }); } }
    for (const ps of [null, '::before', '::after']) {
      const c2 = ps ? getComputedStyle(e, ps) : cs; if (ps && (!c2.content || c2.content === 'none' || c2.content === 'normal')) continue;
      const bg = parse(c2.backgroundColor); const shAmber = hexs(c2.boxShadow).some(isAmber); const giAmber = hexs(c2.backgroundImage).some(isAmber);
      if (isAmber(bg) || (giAmber && (!bg || bg.a === 0))) {
        const g2 = groundOf(ps ? e : e.parentElement || e); const fill = bg && bg.a > 0 ? bg : hexs(c2.backgroundImage).find(isAmber);
        const comps = g2.cands.map((c) => over(fill.c, fill.a, c)); const rr = e.getBoundingClientRect();
        out.ambers.push({ label: label(e) + (ps || ''), host: label(e), text: own(e).slice(0, 30), bg: c2.backgroundColor, bgi: c2.backgroundImage.slice(0, 120), sh: c2.boxShadow.slice(0, 260), w: parseFloat(c2.width) || +rr.width.toFixed(1), h: parseFloat(c2.height) || +rr.height.toFixed(1), hostRect: R(rr), alpha: fill.a, fillOver: comps.map((c) => c.map(Math.round)), ground: g2.cands.map((c) => c.map(Math.round)), contrastToGround: +Math.min(...comps.map((cc, i) => ratio(cc, g2.cands[i]))).toFixed(2), contrastToGroundMax: +Math.max(...comps.map((cc, i) => ratio(cc, g2.cands[i]))).toFixed(2), chroma: +oklch(comps[0]).C.toFixed(3), shAmber, pseudo: !!ps });
      }
    }
    // a text run: any element with its own text; record only those on (or inside) an amber layer
    const t = own(e); if (t) { const tc = parse(cs.color); const g3 = groundOf(e); if (g3.amberLayers.length && tc) { const cands = g3.cands; const cc = tc.a < 1 ? cands.map((b) => over(tc.c, tc.a, b)) : cands.map(() => tc.c);
      out.texts.push({ label: label(e), text: t.slice(0, 40), color: cs.color, size: cs.fontSize, weight: cs.fontWeight, ground: cands.map((c) => c.map(Math.round)), amberLayers: g3.amberLayers, contrastMin: +Math.min(...cands.map((b, i) => ratio(cc[i], b))).toFixed(2), rect: R(e.getBoundingClientRect()) }); } }
  }
  return out; };

// painted samples for the lip of one lit key (dsf 2): face 5 css px above the bottom, painted rows 0.5/1/1.5/2.5 up, surround 3 px below
const lipPaint = async (page, idx, vp, name) => {
  const el = page.locator(`[data-lls="${idx}"]`).first(); await el.scrollIntoViewIfNeeded().catch(() => {}); await page.waitForTimeout(60);
  const b = await el.boundingBox(); if (!b) return null; const pad = 8;
  const clip = { x: Math.max(0, Math.floor(b.x) - pad), y: Math.max(0, Math.floor(b.y) - pad), width: 0, height: 0 };
  clip.width = Math.min(vp.width - clip.x, Math.ceil(b.width) + 2 * pad); clip.height = Math.min(vp.height - clip.y, Math.ceil(b.height) + 2 * pad + 6);
  const buf = await page.screenshot({ clip }); const png = PNG.sync.read(buf); const k = png.width / clip.width;
  const px = (x, y) => { const i = (Math.max(0, Math.min(png.height - 1, Math.round(y * k))) * png.width + Math.round(x * k)) * 4; return [png.data[i], png.data[i + 1], png.data[i + 2]]; };
  const cx = b.x - clip.x + b.width * 0.5, bottom = b.y - clip.y + b.height;
  if (name) fs.writeFileSync(OUT + 'shots/' + name + '.png', buf);
  return { box: { w: Math.round(b.width), h: Math.round(b.height), y: Math.round(b.y) }, face: px(cx, bottom - 5), painted: Object.fromEntries([0.5, 1, 1.5, 2.5].map((o) => [o, px(cx, bottom - o)])), below: px(cx, bottom + 3.5) }; };

for (const [tag, vp, wide, touch] of VPS) {
  test(`score ${BUILD} ${tag}`, async ({ browser }, ti) => {
    test.setTimeout(900_000);
    const all = {};
    for (const theme of ['light', 'dark']) for (const scn of ['A', 'B']) {
      const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: touch, baseURL: ti.project.use.baseURL });
      const page = await ctx.newPage(); page.setDefaultTimeout(8000);
      const states = {};
      const grab = async (st, opts = {}) => {
        try { await freeze(page); await page.waitForTimeout(150);
          const d = await page.evaluate(DUMP);
          if (theme === 'light') { for (const L of d.lits.slice(0, 40)) { L.paint = await lipPaint(page, L.i, vp, null); }
            const buf = await page.screenshot({ scale: 'css' }); fs.writeFileSync(OUT + `shots/${tag}_${theme}_${scn}_${st}.png`, buf); }
          states[st] = d; } catch (e) { states[st] = { error: String(e.message).split('\n')[0] }; } };
      try {
        await boot(page, theme, SCN[scn]);
        await tab(page, 'next', wide); await grab('next');
        await tab(page, 'plan', wide); await grab('plan');
        try { await page.locator('.yp-row').filter({ hasText: /money|budget/i }).first().evaluate((e) => e.click()); await page.waitForTimeout(800); await grab('money'); } catch (e) { states.money = { error: 'row ' + String(e.message).split('\n')[0] }; }
        await boot(page, theme, SCN[scn], '&open=invite').catch(() => {});
        try { await page.locator('[data-copy-invite] .link').first().click(); await page.getByRole('dialog', { name: 'Copy the invite' }).waitFor({ timeout: 5000 }); await page.waitForTimeout(500); await grab('invite'); } catch (e) { states.invite = { error: String(e.message).split('\n')[0] }; }
      } catch (e) { states.boot = { error: String(e.message).split('\n')[0] }; }
      all[theme + '_' + scn] = states; await ctx.close();
    }
    fs.writeFileSync(OUT + `data_${tag}.json`, JSON.stringify(all));
    console.log('LLS wrote', BUILD, tag);
  });
}
