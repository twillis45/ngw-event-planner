// Renders and measures the pass sheet states for docs/audits/2026-12-14_PASS_COPY_FIXES.md:
// held, signed out, canceled-checkout return, and the on-sale sheet, at 360x780, 820x1180 and 1440x900.
// Usage (two previews already serving dist-passgate and dist-passsignin):
//   node scripts/passCopyShots.mjs <passgatePort> <passsigninPort> review-artifacts/pass-copy
import { chromium } from '@playwright/test';
import fs from 'fs';
import { previewUrl } from '../deployBase.mjs';

const [gatePort, signPort, outDir] = [process.argv[2], process.argv[3], process.argv[4] || 'review-artifacts/pass-copy'];
fs.mkdirSync(outDir, { recursive: true });
const SIZES = [['360x780', 360, 780], ['820x1180', 820, 1180], ['1440x900', 1440, 900]];
const LIVE = { stripe_configured: true, stripe_can_honour_purchases: true, pass_sales_paused: false };
const in2Days = new Date(Date.now() - 2 * 86_400_000).toISOString();
const EVENT_ID = 'cust-shots-pass';
const ev = { id: EVENT_ID, name: 'Lake House Weekend', type: 'Birthday Party', date: new Date(Date.now() + 60 * 86_400_000).toISOString().slice(0, 10),
  guestEstimate: 12, guestMode: 'count', guestCountSource: 'host', budget: [], vendors: [], guests: [], timeline: [],
  isDestination: true, passRequired: true, passReasons: ['destination'] };
const USER = { id: '99999999-8888-7777-6666-555555555555', email: 'harness@example.invalid', aud: 'authenticated', role: 'authenticated' };

async function open(browser, { port, api, supabase, size, query = '', held = false, signedIn = false, route }) {
  const ctx = await browser.newContext({ viewport: { width: size[1], height: size[2] }, hasTouch: size[1] < 1000 });
  const page = await ctx.newPage();
  await page.addInitScript(([e, sess, key]) => {
    if (sessionStorage.getItem('__booted')) return; sessionStorage.setItem('__booted', '1');
    if (sess) localStorage.setItem(key, JSON.stringify(sess));
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [ev, signedIn ? { access_token: 'fake.access.token', refresh_token: 'fake-refresh', token_type: 'bearer', expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999, user: USER } : null, 'sb-passsignin-auth-token']);
  if (supabase) await page.route(`${supabase}/**`, (r) => {
    const u = r.request().url(); const j = (b) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(b) });
    if (u.includes('/rest/v1/studio_members')) return j([{ studio_id: '11111111-2222-3333-4444-555555555555', role: 'owner' }]);
    if (u.includes('/rest/v1/events')) return j(r.request().method() === 'GET' ? [{ id: EVENT_ID, data: ev, updated_at: '2026-12-01T10:00:00.000Z' }] : [{ id: EVENT_ID, updated_at: '2026-12-01T11:00:00.000Z' }]);
    if (u.includes('/auth/v1/user')) return j(USER);
    return j(u.includes('/auth/v1/') ? {} : []);
  });
  await page.route(api + '/**', (r) => r.fulfill({ status: 200, json: {} }));
  await page.route(api + '/api/capabilities', (r) => r.fulfill({ status: 200, json: LIVE }));
  await page.route(api + '/api/stripe/pass**', (r) => r.fulfill({ status: 200, json: held
    ? { event_id: EVENT_ID, held: true, sku: 'one-event-pass', amount_cents: 3900, currency: 'usd', purchased_at: in2Days }
    : { event_id: EVENT_ID, held: false } }));
  await page.goto(previewUrl(Number(port)) + '?elegant=1' + query);
  await page.waitForTimeout(3500);
  return { ctx, page };
}

const measure = (page) => page.evaluate(() => {
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), h: Math.round(b.height) }; };
  const sheet = document.querySelector('.sheet[role="dialog"]');
  const body = document.querySelector('.sheet-body');
  return {
    vh: innerHeight, vw: innerWidth,
    sheet: r(sheet), bodyScroll: body ? { scrollHeight: body.scrollHeight, clientHeight: body.clientHeight } : null,
    refundLink: r(document.querySelector('[data-refund-rule] a')),
    buy: r([...document.querySelectorAll('button')].find((b) => /pass/i.test(b.textContent || '') && /Get|Sign in/.test(b.textContent || ''))),
    dueToday: r(document.querySelector('[data-due-today]')),
    policyLinks: [...document.querySelectorAll('.sheet .policy-links a')].map(r),
    horizontalOverflow: document.documentElement.scrollWidth > innerWidth,
  };
});

const browser = await chromium.launch();
const out = {};
for (const size of SIZES) {
  const tag = size[0];
  // on sale, signed out of nothing (passgate has no account)
  let { ctx, page } = await open(browser, { port: gatePort, api: 'https://passgate-mock.invalid', size });
  await page.locator('.pass-status-needed').click(); await page.waitForTimeout(900);
  out[`sale-${tag}`] = await measure(page); await page.screenshot({ path: `${outDir}/sale-${tag}.png` }); await ctx.close();
  // held
  ({ ctx, page } = await open(browser, { port: gatePort, api: 'https://passgate-mock.invalid', size, held: true, query: '&open=pass' }));
  await page.waitForTimeout(900);
  out[`held-${tag}`] = await measure(page); await page.screenshot({ path: `${outDir}/held-${tag}.png` }); await ctx.close();
  // signed out
  ({ ctx, page } = await open(browser, { port: signPort, api: 'https://passsignin-mock.invalid', supabase: 'https://passsignin.supabase.co', size }));
  await page.locator('.pass-status-needed').click(); await page.waitForTimeout(900);
  out[`signedout-${tag}`] = await measure(page); await page.screenshot({ path: `${outDir}/signedout-${tag}.png` }); await ctx.close();
  // cancel return
  ({ ctx, page } = await open(browser, { port: gatePort, api: 'https://passgate-mock.invalid', size, query: `&pass_cancel=1&event_id=${EVENT_ID}` }));
  await page.waitForTimeout(1500);
  out[`cancel-${tag}`] = await measure(page); await page.screenshot({ path: `${outDir}/cancel-${tag}.png` }); await ctx.close();
}
await browser.close();
fs.writeFileSync(`${outDir}/measurements.json`, JSON.stringify(out, null, 1));
console.log(JSON.stringify(out));
