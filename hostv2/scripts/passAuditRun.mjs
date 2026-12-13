// ONE-EVENT PASS READINESS AUDIT, 12/13/2026 — render-and-measure harness.
// Runs against a LOCAL passgate build (hostv2 `vite build --mode passgate`): its API host
// (passgate-mock.invalid) cannot resolve and EVERY request to it is answered here, so no
// payment, Stripe or backend call is possible. Nothing in this file clicks through a final
// payment step; the one "Get the pass" click per scenario hits a stub that returns a local URL.
// usage: node scripts/passAuditRun.mjs <port> <outDir>   (wrap in the machine's pwlock.sh)
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const PORT = process.argv[2] || '9417';
const OUT = process.argv[3] || 'review-artifacts/pass-audit';
const BASE = `http://127.0.0.1:${PORT}/ngw-event-planner/hostv2/`;
const API = 'https://passgate-mock.invalid';
fs.mkdirSync(OUT, { recursive: true });

const VPS = {
  'phone390': { width: 390, height: 844, hasTouch: true, isMobile: true, dsf: 2 },
  'phone360': { width: 360, height: 780, hasTouch: true, isMobile: true, dsf: 2 },
  'ipadP820': { width: 820, height: 1180, hasTouch: true, isMobile: true, dsf: 2 },
  'ipadL1180': { width: 1180, height: 820, hasTouch: true, isMobile: true, dsf: 2 },
  'desk1440': { width: 1440, height: 900, hasTouch: false, isMobile: false, dsf: 1 },
};
const ymd = (d) => { const x = new Date(); x.setDate(x.getDate() + d); return x.toISOString().slice(0, 10); };
const TRIP = { id: 'cust-pass-audit', name: 'Lake House Weekend', type: 'Birthday Party', date: ymd(60), endDate: ymd(62),
  guestEstimate: 12, guestMode: 'count', guestCountSource: 'host', budget: [], vendors: [], guests: [], timeline: [],
  isDestination: true, passRequired: true, passReasons: ['destination'] };
const FREE = { ...TRIP, id: 'cust-pass-free', name: 'Backyard Birthday', isDestination: false, passRequired: false, passReasons: [], endDate: undefined };
const CAPS_OK = { stripe_configured: true, stripe_can_honour_purchases: true, pass_sales_paused: false, pass_price_test: null };

const browser = await chromium.launch();
const results = [];

async function boot(vpName, { ev, caps = CAPS_OK, held = false, url = '?open=pass', pass, create, capsHang = false, seed = true } = {}) {
  const vp = VPS[vpName];
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, hasTouch: vp.hasTouch, isMobile: vp.isMobile, deviceScaleFactor: vp.dsf });
  const page = await ctx.newPage();
  const posts = [];
  page.on('request', (r) => { if (r.url().startsWith(API)) posts.push(r.method() + ' ' + r.url().replace(API, '')); });
  if (seed) await page.addInitScript((e) => {
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev || TRIP);
  else await page.addInitScript(() => {
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  });
  await page.route(API + '/**', (r) => r.fulfill({ status: 200, json: {} }));
  if (capsHang) await page.route(API + '/api/capabilities', () => { /* never answers */ });
  else await page.route(API + '/api/capabilities', (r) => r.fulfill({ status: 200, json: caps }));
  const id = (ev || TRIP).id;
  await page.route(API + '/api/stripe/pass**', (r) => (pass ? pass(r) : r.fulfill({ status: 200, json: held
    ? { event_id: id, held: true, sku: 'one-event-pass', amount_cents: 3900, currency: 'usd', purchased_at: new Date().toISOString() }
    : { event_id: id, held: false } })));
  await page.route(API + '/api/stripe/create-pass-session', (r) => (create ? create(r, posts) : r.fulfill({ status: 200, json: { url: BASE + 'stub-stripe-checkout.html', session_id: 'cs_stub' } })));
  await page.route('**/stub-stripe-checkout.html', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<h1>LOCAL STUB, not Stripe</h1>' }));
  await page.goto(BASE + url);
  await page.waitForFunction(() => !document.querySelector('.splash'), null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(1200);
  return { ctx, page, posts };
}

// ---- in-page measurement -------------------------------------------------
const measure = () => {
  const vw = innerWidth, vh = innerHeight;
  const parse = (c) => { const m = c.match(/[\d.]+/g); if (!m) return null;
    if (c.startsWith('color(')) { const [r, g, b, a = 1] = m.map(Number); return [r * 255, g * 255, b * 255, a]; }
    const [r, g, b, a = 1] = m.map(Number); return [r, g, b, a]; };
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const L = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const over = (f, b) => [0, 1, 2].map((i) => f[i] * f[3] + b[i] * (1 - f[3]));
  const bgOf = (el) => { let stack = []; for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c[3] > 0) { stack.push(c); if (c[3] >= 0.99) break; } }
    let base = [255, 255, 255]; for (const c of stack.reverse()) base = over(c, base).concat(1); return base; };
  const contrast = (el) => { const cs = getComputedStyle(el); const fg = parse(cs.color); if (!fg) return null; const bg = bgOf(el);
    const f = over([fg[0], fg[1], fg[2], fg[3]], bg); const a = L(f), b = L(bg); return +(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2)); };
  const sheet = [...document.querySelectorAll('.sheet')].pop();
  const rectOf = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom) }; };
  const inVp = (r) => !!r && r.y >= 0 && r.bottom <= vh && r.x >= 0 && r.x + r.w <= vw;
  const find = (re, sel = 'button, a, p, div, span, strong') => sheet && [...sheet.querySelectorAll(sel)].filter((e) => e.children.length === 0 || e.tagName === 'BUTTON').find((e) => re.test(e.textContent || ''));
  const out = { vw, vh, title: (document.querySelector('#sheet-title') || {}).textContent || null,
    sheet: rectOf(sheet), sheetScroll: sheet ? { scrollHeight: sheet.scrollHeight, clientHeight: sheet.clientHeight, scrollTop: sheet.scrollTop } : null,
    docOverflowX: document.documentElement.scrollWidth > vw };
  const pick = (name, el) => { if (!el) { out[name] = null; return; } const r = rectOf(el); const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    const top = document.elementFromPoint(Math.min(vw - 1, Math.max(0, cx)), Math.min(vh - 1, Math.max(0, cy)));
    out[name] = { text: (el.textContent || '').trim().slice(0, 90), rect: r, inFirstViewport: inVp(r), contrast: contrast(el),
      hit: top ? (el === top || el.contains(top) || top.contains(el)) : false, hitTag: top ? top.tagName + '.' + String(top.className).slice(0, 30) : null, fontPx: parseFloat(getComputedStyle(el).fontSize) }; };
  pick('cta', find(/^(Get the pass|Opening checkout)/, 'button'));
  pick('price', sheet && sheet.querySelector('[data-pass-price]'));
  pick('refund', sheet && sheet.querySelector('[data-refund-rule]'));
  pick('beforePaying', sheet && sheet.querySelector('[data-before-paying]'));
  pick('secure', find(/Secure checkout on Stripe/));
  pick('support', find(/Questions about the pass or a charge/));
  pick('policies', sheet && [...sheet.querySelectorAll('a')].find((a) => /Refunds|Terms|Privacy/.test(a.textContent)));
  pick('close', document.querySelector('.sheet [aria-label*="Close" i], .sheet .sheet-close, .sheet button.close'));
  const small = sheet ? [...sheet.querySelectorAll('button, a, [role=button], input')].map((e) => ({ t: (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30), r: rectOf(e) })).filter((x) => x.r && x.r.w > 0 && x.r.h > 0 && x.r.y < vh && x.r.bottom > 0 && x.r.h < 44) : [];
  out.under44 = small;
  return out;
};

async function record(label, vpName, page, extra = {}) {
  await page.waitForTimeout(1500);
  const m = await page.evaluate(measure);
  // CTA after scrolling the sheet to the bottom: is it reachable?
  const reach = await page.evaluate(() => {
    const sheet = [...document.querySelectorAll('.sheet')].pop(); if (!sheet) return null;
    const b = [...sheet.querySelectorAll('button')].find((x) => /^(Get the pass|Opening checkout)/.test(x.textContent || '')); if (!b) return null;
    b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect();
    const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { afterScrollHit: !!top && (b === top || b.contains(top)), y: Math.round(r.y), bottom: Math.round(r.bottom), vh: innerHeight };
  });
  await page.evaluate(() => { const s = [...document.querySelectorAll('.sheet')].pop(); if (s) s.scrollTop = 0; window.scrollTo(0, 0); });
  const file = `${OUT}/${label}-${vpName}.png`;
  await page.screenshot({ path: file });
  const row = { label, vp: vpName, file, ...m, reach, ...extra };
  results.push(row);
  return row;
}

const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const want = (n) => !only || only.includes(n);

// A. the pass sheet, trip event (needs the pass), billing live, 5 viewports ---
if (want('A')) for (const vp of Object.keys(VPS)) {
  const { ctx, page } = await boot(vp, { ev: TRIP });
  try { await page.waitForSelector('#sheet-title', { timeout: 20000 }); await record('A-trip-sheet', vp, page); } catch (e) { results.push({ label: 'A-trip-sheet', vp, error: String(e).slice(0, 200) }); }
  // rotate with the sheet open (tablets)
  if (vp === 'ipadP820' || vp === 'ipadL1180') {
    const other = vp === 'ipadP820' ? { width: 1180, height: 820 } : { width: 820, height: 1180 };
    await page.setViewportSize(other); await record('A-trip-sheet-rotated', vp + '->' + other.width + 'x' + other.height, page);
    await page.setViewportSize({ width: VPS[vp].width, height: VPS[vp].height }); await record('A-trip-sheet-rotated-back', vp, page);
  }
  await ctx.close();
}
// B. free local event, sheet -----------------------------------------------
if (want('B')) for (const vp of ['phone390', 'ipadP820', 'desk1440']) {
  const { ctx, page } = await boot(vp, { ev: FREE });
  try { await page.waitForSelector('#sheet-title', { timeout: 20000 }); await record('B-free-event-sheet', vp, page); } catch (e) { results.push({ label: 'B', vp, error: String(e).slice(0, 200) }); }
  await ctx.close();
}
// C. held, paused, sample, caps-unknown, preview(no live stripe), phone + ipadP --
if (want('C')) for (const vp of ['phone390', 'ipadP820']) {
  for (const [name, opts] of [
    ['C-held', { ev: TRIP, held: true }],
    ['C-paused', { ev: TRIP, caps: { ...CAPS_OK, pass_sales_paused: true, stripe_can_honour_purchases: false } }],
    ['C-cannot-honour', { ev: TRIP, caps: { ...CAPS_OK, stripe_can_honour_purchases: false } }],
    ['C-sample-event', { seed: false }],
    ['C-capabilities-unknown', { ev: TRIP, capsHang: true }],
    ['C-price-test-49', { ev: TRIP, caps: { ...CAPS_OK, pass_price_test: { cents: 4900, share: 100 } } }],
  ]) {
    const { ctx, page } = await boot(vp, opts);
    try { await page.waitForSelector('#sheet-title', { timeout: 20000 }); await record(name, vp, page, { sheetText: await page.evaluate(() => ([...document.querySelectorAll('.sheet')].pop() || {}).innerText) }); } catch (e) { results.push({ label: name, vp, error: String(e).slice(0, 200) }); }
    await ctx.close();
  }
}
// D. flows on the phone: every outcome of the buy tap -----------------------
const toastText = (page) => page.evaluate(() => [...document.querySelectorAll('[role=status], [role=alert], .toast, [data-toast]')].map((e) => e.innerText.trim()).filter(Boolean).join(' | '));
if (want('D')) {
  const cases = [
    ['D-ok-redirects', (r) => r.fulfill({ status: 200, json: { url: BASE + 'stub-stripe-checkout.html', session_id: 'cs_stub' } })],
    ['D-401-signed-out', (r) => r.fulfill({ status: 401, json: { detail: 'Authentication required' } })],
    ['D-409-recorded', (r) => r.fulfill({ status: 409, json: { detail: 'This event has a recorded purchase. If access was refunded or disputed, contact support before buying again.' } })],
    ['D-409-not-synced', (r) => r.fulfill({ status: 409, json: { detail: 'This event has not synced to the server yet. Open it once while signed in, then try again.' } })],
    ['D-503-paused', (r) => r.fulfill({ status: 503, json: { detail: 'Pass sales are paused.' } })],
    ['D-500-server', (r) => r.fulfill({ status: 500, json: { detail: 'boom' } })],
    ['D-offline', (r) => r.abort('internetdisconnected')],
    ['D-no-url', (r) => r.fulfill({ status: 200, json: {} })],
  ];
  for (const [name, handler] of cases) {
    const { ctx, page, posts } = await boot('phone390', { ev: TRIP, create: (r) => handler(r) });
    try {
      await page.waitForSelector('#sheet-title', { timeout: 20000 }); await page.waitForTimeout(500);
      const btn = page.getByRole('button', { name: /^Get the pass/ });
      await btn.click(); await page.waitForTimeout(1200);
      const t = await toastText(page);
      const btnState = await btn.count() ? await btn.evaluate((b) => ({ text: b.textContent.trim(), disabled: b.disabled })) : null;
      const file = `${OUT}/${name}-phone390.png`; await page.screenshot({ path: file });
      results.push({ label: name, vp: 'phone390', file, toast: t, btnState, url: page.url().replace(BASE, ''), createPosts: posts.filter((p) => /create-pass-session/.test(p)).length });
    } catch (e) { results.push({ label: name, vp: 'phone390', error: String(e).slice(0, 200) }); }
    await ctx.close();
  }
  // double tap: slow answer, two taps
  { const { ctx, page, posts } = await boot('phone390', { ev: TRIP, create: async (r) => { await new Promise((x) => setTimeout(x, 2500)); r.fulfill({ status: 500, json: { detail: 'slow' } }); } });
    try { await page.waitForSelector('#sheet-title'); const btn = page.getByRole('button', { name: /^Get the pass/ }); const samples = []; const snap = async (t) => samples.push({ t, ...(await page.getByRole('button', { name: /^(Get the pass|Opening checkout)/ }).first().evaluate((b) => ({ text: b.textContent.trim(), disabled: b.disabled, busy: b.getAttribute('aria-busy') }))) });
      await btn.dblclick({ delay: 30 }); await snap('0.0s'); await page.waitForTimeout(400); await snap('0.4s'); await page.waitForTimeout(1000); await snap('1.4s');
      const mid = samples;
      await page.screenshot({ path: `${OUT}/D-double-tap-phone390.png` }); await page.waitForTimeout(3000);
      results.push({ label: 'D-double-tap', vp: 'phone390', midState: mid, createPosts: posts.filter((p) => /create-pass-session/.test(p)).length }); } catch (e) { results.push({ label: 'D-double-tap', error: String(e).slice(0, 200) }); }
    await ctx.close(); }
}
// E. returning from Stripe ---------------------------------------------------
if (want('E')) {
  const ret = [
    ['E-paid-held', `?pass_paid=1&event_id=${TRIP.id}&session_id=cs_stub`, { ev: TRIP, held: true }, 3000],
    ['E-paid-webhook-late', `?pass_paid=1&event_id=${TRIP.id}&session_id=cs_stub`, { ev: TRIP, held: false }, 9000],
    ['E-paid-other-device-event-unknown', `?pass_paid=1&event_id=cust-someone-else&session_id=cs_stub`, { ev: TRIP, held: false }, 9000],
    ['E-cancel', `?pass_cancel=1`, { ev: TRIP }, 2000],
    ['E-expired-or-bad-session', `?pass_paid=1&event_id=${TRIP.id}`, { ev: TRIP, held: false }, 9000],
  ];
  for (const [name, url, opts, wait] of ret) {
    const { ctx, page } = await boot('phone390', { ...opts, url });
    try { await page.waitForTimeout(wait); const t = await toastText(page);
      await page.screenshot({ path: `${OUT}/${name}-phone390.png` });
      results.push({ label: name, vp: 'phone390', toast: t, sheet: await page.evaluate(() => (document.querySelector('#sheet-title') || {}).textContent || null), urlAfter: page.url().replace(BASE, '') }); } catch (e) { results.push({ label: name, error: String(e).slice(0, 200) }); }
    await ctx.close();
  }
}
// F. doors on the trip event's board (no ?open=): pill, menu row, settings row ---
if (want('F')) for (const vp of ['phone390', 'phone360', 'ipadP820', 'ipadL1180', 'desk1440']) {
  const { ctx, page } = await boot(vp, { ev: TRIP, url: '?elegant=1' });
  try {
    await page.waitForTimeout(2500);
    const pill = await page.evaluate(() => { const p = document.querySelector('.pass-status-needed'); if (!p) return null; const r = p.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return { text: p.textContent.trim(), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), inFirstViewport: r.bottom <= innerHeight && r.y >= 0, hit: !!top && (p === top || p.contains(top)) }; });
    await page.screenshot({ path: `${OUT}/F-board-door-${vp}.png` });
    results.push({ label: 'F-board-pill', vp, pill });
  } catch (e) { results.push({ label: 'F-board-pill', vp, error: String(e).slice(0, 200) }); }
  await ctx.close();
}
// G. the create screen: where the pass disclosure sits relative to the create button -------
if (want('G')) for (const vp of ['phone390', 'phone360', 'ipadP820', 'desk1440']) {
  const { ctx, page } = await boot(vp, { seed: false, url: '?elegant=1' });
  try {
    await page.waitForTimeout(2500);
    const opener = page.getByRole('button', { name: /start your own|start a new|new event|plan an event|^create$/i }).first();
    if (await opener.count()) { await opener.click(); await page.waitForTimeout(800); }
    const ta = page.locator('textarea').first();
    await ta.fill('Birthday weekend at a lake house for 12 people, ' + ymd(60) + ' to ' + ymd(62));
    await page.waitForTimeout(1500);
    const m = await page.evaluate(() => {
      const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { y: Math.round(b.y), bottom: Math.round(b.bottom), h: Math.round(b.height) }; };
      const note = document.querySelector('.create-note'); const cta = [...document.querySelectorAll('button')].find((b) => /Put my plan together/.test(b.textContent));
      return { vh: innerHeight, note: note ? { text: note.textContent, ...r(note) } : null, cta: r(cta), scrollY: scrollY };
    });
    await page.screenshot({ path: `${OUT}/G-create-${vp}.png` });
    results.push({ label: 'G-create-disclosure', vp, ...m });
  } catch (e) { results.push({ label: 'G-create-disclosure', vp, error: String(e).slice(0, 200) }); }
  await ctx.close();
}
fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 1));
console.log('done', results.length, 'rows');
await browser.close();
