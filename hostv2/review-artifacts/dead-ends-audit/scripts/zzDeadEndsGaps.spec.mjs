// ─── ROUND 2, PHASE 4: THE NAMED GAPS. Each test closes one gap from the coordinator's list, or records why it cannot be closed. ───
import { test } from '@playwright/test';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { VP, SKIP, newCtx, seed, snap, keyOf, controls, inject } from './zzDeadEndsKit.mjs';
import { eventFor } from './zzDeadEndsEvents.mjs';
test.describe.configure({ mode: 'parallel' });
const ROOT = '/private/tmp/claude-501/s/510490168880/scratchpad/dead-ends-audit/hostv2/review-artifacts/dead-ends-audit/';
const DATA = ROOT + 'data/'; mkdirSync(ROOT + 'shots/gaps/', { recursive: true });
const base = 'http://127.0.0.1:5233/ngw-event-planner/hostv2/';
const write = (n, o) => writeFileSync(DATA + 'gap-' + n + '.json', JSON.stringify(o, null, 1));
const url = (look, theme = 'dark') => './?elegant=1' + (look === 'neu' ? '&neu=1' : '') + '&theme=' + theme;
const boot = async (browser, vpk, ev, { look = 'default', theme = 'dark', clock, calm = false } = {}) => {
  const c = await newCtx(browser, VP[vpk], { base }); await seed(c.page, ev, { theme, calm, clock: clock || '2027-04-20T10:00:00' });
  await c.page.goto(url(look, theme)); await c.page.waitForTimeout(1500); await inject(c.page); return c;
};
const VPK = ['d1440', 't1180', 't820', 'p390', 'l844']; const LOOKS = ['default', 'neu'];
const CALM_RX = /Quiet until|Nothing needs you|Nothing more until/;
const tap = (c, loc) => (VP[c.vpk]?.touch ? loc.tap({ timeout: 3500 }) : loc.click({ timeout: 3500 }));

// (a) SEE WHAT'S BELOW. First find a seed that reaches the nothing-due state, then press the button at every viewport and look.
const SEEDS = [];
for (const plan of ['couples-trip', 'wedding', 'birthday', 'elopement', 'group-trip']) for (const v of ['done', 'done+budget', 'new+budget+far']) SEEDS.push([plan, v]);
for (const [plan, v] of SEEDS) for (const look of LOOKS) test(`calm seed ${plan} ${v} ${look}`, async ({ browser }) => {
  test.setTimeout(90_000);
  let ev = eventFor(plan, v.startsWith('new') ? 'new' : 'done');
  if (/budget/.test(v)) ev = { ...ev, totalBudget: 12000, budget: [{ id: 'lodging', category: 'Lodging', budgeted: 3000, actual: 0 }] };
  if (/far/.test(v)) ev = { ...ev, date: '2028-06-10', endDate: '2028-06-14' };
  const c = await boot(browser, 'd1440', ev, { look, clock: v.includes('far') ? '2027-04-20T10:00:00' : '2027-06-20T10:00:00' });
  const nx = c.page.locator('[data-shell-tab="next"],[data-shell-place="next"]').first(); if (await nx.count()) { await nx.click().catch(() => {}); await c.page.waitForTimeout(900); }
  const body = await c.page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 900));
  const look1 = await c.page.getByRole('button', { name: /see what.s below/i }).count();
  write(`calmseed-${plan}-${v.replace(/\+/g, '_')}-${look}`, { plan, v, look, calm: CALM_RX.test(body), seeWhatsBelow: look1, body: body.slice(0, 300) });
  await c.ctx.close();
});

// (a2) Press it, at all five viewports and both looks, on the seed that reached the state (DE_CALM_SEED = plan|v, written by the seed tests).
const CALM = (process.env.DE_CALM_SEED || '').split('|');
for (const vpk of VPK) for (const look of LOOKS) test(`see what's below ${vpk} ${look}`, async ({ browser }) => {
  test.setTimeout(90_000); if (!CALM[0]) return;
  let ev = eventFor(CALM[0], CALM[1].startsWith('new') ? 'new' : 'done');
  if (/budget/.test(CALM[1])) ev = { ...ev, totalBudget: 12000, budget: [{ id: 'lodging', category: 'Lodging', budgeted: 3000, actual: 0 }] };
  if (/far/.test(CALM[1])) ev = { ...ev, date: '2028-06-10', endDate: '2028-06-14' };
  const c = await boot(browser, vpk, ev, { look, clock: CALM[1].includes('far') ? '2027-04-20T10:00:00' : '2027-06-20T10:00:00' }); c.vpk = vpk;
  const nx = c.page.locator('[data-shell-tab="next"],[data-shell-place="next"]').first(); if (await nx.count()) { await nx.tap().catch(() => {}); await c.page.waitForTimeout(900); }
  const o = { vpk, look, plan: CALM[0], v: CALM[1] }; const b = c.page.getByRole('button', { name: /see what.s below/i }).first();
  o.present = (await b.count()) > 0; o.body = (await c.page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 160)));
  if (o.present) { o.visible = await b.isVisible().catch(() => false); const before = await snap(c.page); await c.page.screenshot({ path: ROOT + `shots/gaps/below-${vpk}-${look}-0.png` });
    await tap(c, b).catch((e) => { o.err = String(e.message).split('\n')[0].slice(0, 100); }); await c.page.waitForTimeout(900); const after = await snap(c.page);
    o.scroll = [before.scroll, after.scroll]; o.moved = Math.abs(after.scroll - before.scroll) > 4; o.focus = [before.focus, after.focus]; o.screen = [keyOf(before), keyOf(after)];
    o.target = await c.page.evaluate(() => { const a = [...document.querySelectorAll('.efold, .then-fold, .sect, .eyebrow, .shelf-label')].filter((n) => /worth keeping|coming up|where you stand|the rest/i.test(n.textContent || '')); const n = a[0]; if (!n) return null; const r = n.getBoundingClientRect(); const hdr = [...document.querySelectorAll('header, [data-shell-tabs], .shell-bar, .topbar')].map((h) => { const q = h.getBoundingClientRect(); const cs = getComputedStyle(h); return (cs.position === 'sticky' || cs.position === 'fixed') ? Math.round(q.bottom) : 0; }); return { top: Math.round(r.top), text: (n.textContent || '').slice(0, 40), stickyBottom: Math.max(0, ...hdr), under: r.top < Math.max(0, ...hdr) - 2 }; });
    await c.page.screenshot({ path: ROOT + `shots/gaps/below-${vpk}-${look}-1.png` }); }
  write(`below-${vpk}-${look}`, o); await c.ctx.close();
});

// (b) THE PASS SHEET AFTER A SIGNED-OUT HOST SIGNS IN (5288 bundle). Stops at the sheet: no purchase control is ever pressed.
test('pass sheet after sign-in (5288)', async ({ browser }) => {
  test.setTimeout(120_000);
  const B = 'http://127.0.0.1:5288/ngw-event-planner/hostv2/'; const PROJECT = 'https://passsignin.supabase.co'; const API = 'https://passsignin-mock.invalid';
  const STUDIO = '11111111-2222-3333-4444-555555555555'; const USER = { id: '99999999-8888-7777-6666-555555555555', email: 'harness@example.invalid', aud: 'authenticated', role: 'authenticated' };
  const KEY = 'sb-passsignin-auth-token'; const EID = 'cust-signin-pass';
  const session = () => ({ access_token: 'fake.access.token', refresh_token: 'fake-refresh', token_type: 'bearer', expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999, user: USER });
  const theEvent = { id: EID, name: 'Lake House Weekend', type: 'Birthday Party', date: '2027-06-20', guestEstimate: 12, guestMode: 'count', guestCountSource: 'host', budget: [], vendors: [], guests: [], timeline: [], isDestination: true, passRequired: true, passReasons: ['destination'] };
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, baseURL: B }); const page = await ctx.newPage();
  const seen = { posts: [], reqs: [] }; let signedIn = false;
  await ctx.route((u) => !/^(127\.0\.0\.1|localhost)$/.test(u.hostname), async (route) => { const u = route.request().url(); const json = (b, s = 200) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(b) });
    seen.reqs.push(route.request().method() + ' ' + u.replace(/\?.*/, '').slice(0, 100));
    if (u.startsWith(PROJECT)) { if (u.includes('/rest/v1/studio_members')) return json(signedIn ? [{ studio_id: STUDIO, role: 'owner' }] : []); if (u.includes('/rest/v1/events')) return json(route.request().method() === 'GET' ? [{ id: EID, data: theEvent, updated_at: '2026-12-01T10:00:00.000Z' }] : [{ id: EID }]); if (u.includes('/auth/v1/user')) return json(USER); if (u.includes('/auth/v1/')) return json({}); return json([]); }
    if (u.startsWith(API)) { if (u.endsWith('/api/capabilities')) return json({ stripe_configured: true, stripe_can_honour_purchases: true, pass_sales_paused: false }); if (/create-pass-session|checkout/.test(u)) { seen.posts.push(u); return route.abort('blockedbyclient'); } if (u.includes('/api/stripe/pass')) return json({ event_id: EID, held: false }); return json({}); }
    return route.abort('blockedbyclient'); });
  await page.addInitScript(([ev]) => { if (sessionStorage.getItem('__booted')) return; sessionStorage.setItem('__booted', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [theEvent]);
  await page.goto('?elegant=1'); await page.waitForTimeout(2000); await inject(page);
  const o = { steps: [] }; const step = async (n) => { const s = await snap(page); o.steps.push({ n, key: keyOf(s), title: s.title, layers: s.layers, url: s.url, heads: s.heads.slice(0, 3) }); await page.screenshot({ path: ROOT + `shots/gaps/pass-${o.steps.length}-${n.replace(/\W+/g, '')}.png` }).catch(() => {}); };
  await page.locator('.pass-status-needed').first().click({ timeout: 6000 }).catch((e) => { o.err = String(e.message).slice(0, 100); }); await page.waitForTimeout(900); await step('pass sheet, signed out');
  const btn = page.getByRole('button', { name: 'Sign in to get the pass', exact: true }); o.signInButton = await btn.count();
  if (o.signInButton) { await btn.tap(); await page.waitForTimeout(1500); await step('after tapping Sign in to get the pass'); }
  o.storageAfterTap = await page.evaluate(() => ({ local: Object.keys(localStorage).filter((k) => !/^sb-/.test(k)), session: Object.keys(sessionStorage) }));
  // The host signs in. The real path is a magic link by email (a send control: not exercised, no account is made), so the return is simulated the way a second tab does it:
  // the session lands in storage, supabase-js is told the page is visible again, and the shell's own auth listener fires.
  signedIn = true;
  await page.evaluate(([k, s]) => { localStorage.setItem(k, JSON.stringify(s)); window.dispatchEvent(new StorageEvent('storage', { key: k, newValue: JSON.stringify(s), storageArea: localStorage })); document.dispatchEvent(new Event('visibilitychange')); }, [KEY, session()]);
  await page.waitForTimeout(2500); await step('after the session lands');
  o.passButtons = await page.evaluate(() => [...document.querySelectorAll('button')].filter((e) => e.offsetParent !== null).map((e) => (e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 40)).filter((t) => /pass|sign|get/i.test(t)));
  o.passSheetOpen = await page.evaluate(() => /one-event pass/i.test((document.querySelector('#sheet-title') || {}).textContent || ''));
  // A reload is what a magic link does (it opens the app fresh with the session in storage): does the sheet come back?
  await page.reload(); await page.waitForTimeout(2500); await step('after a reload with the session');
  o.passSheetOpenAfterReload = await page.evaluate(() => /one-event pass/i.test((document.querySelector('#sheet-title') || {}).textContent || ''));
  o.checkoutRequests = seen.posts.length; o.reqs = [...new Set(seen.reqs)].slice(0, 20); write('pass-signin', o); await ctx.close();
});

// (c) THE LOAD-FAILURE SCREEN: block the shell chunk and see what the host is shown.
for (const vpk of ['d1440', 'p390']) test(`load failure ${vpk}`, async ({ browser }) => {
  test.setTimeout(60_000);
  const c = await newCtx(browser, VP[vpk], { base }); await seed(c.page, eventFor('couples-trip', 'mid'), {});
  await c.ctx.route(/HostShellV2-[A-Za-z0-9_-]+\.js/, (r) => r.abort('failed'));
  await c.page.goto(url('default')); await c.page.waitForTimeout(2500);
  const o = { vpk, failed: await c.page.evaluate(() => { const e = document.querySelector('[data-app-failed]'); return e ? { kind: e.getAttribute('data-app-failed'), text: e.innerText.slice(0, 120), buttons: [...e.querySelectorAll('button,a')].map((b) => b.innerText) } : null; }), body: await c.page.evaluate(() => document.body.innerText.slice(0, 200)) };
  await c.page.screenshot({ path: ROOT + `shots/gaps/loadfail-${vpk}.png` }); o.errors = c.rec.errors.slice(0, 3); write('loadfail-' + vpk, o); await c.ctx.close();
});

// (d) AIRPORTS: does focus reach the airport field? Elopement, group trip, team retreat, couples (neu look, 1440 and 390).
for (const plan of ['elopement', 'group-trip', 'team-retreat', 'couples-trip']) for (const vpk of ['d1440', 'p390']) test(`airports focus ${plan} ${vpk}`, async ({ browser }) => {
  test.setTimeout(150_000);
  const c = await boot(browser, vpk, { ...eventFor(plan, 'new') }, { look: 'neu' }); c.vpk = vpk;
  const sec = c.page.locator('[data-yp-section="tasks"]:visible, [data-side-section="tasks"]:visible').first();
  if (!(await sec.count())) { const t = c.page.locator('[data-shell-tab="plan"],[data-shell-place="plan"]').first(); await t.click().catch(() => {}); await c.page.waitForTimeout(600); }
  await c.page.locator('[data-yp-section="tasks"]:visible, [data-side-section="tasks"]:visible').first().click({ timeout: 5000 }).catch(() => {}); await c.page.waitForTimeout(1000);
  const draft = c.page.getByRole('button', { name: /Draft my checklist from the playbook/i }).first(); if (await draft.count()) { await draft.click().catch(() => {}); await c.page.waitForTimeout(1800); }
  const o = { plan, vpk, tries: [] };
  const n = await c.page.locator('[data-neu-ck-phase]').count();
  for (let pi = 0; pi < n; pi++) { const ph = c.page.locator('[data-neu-ck-phase]').nth(pi); if ((await ph.getAttribute('aria-expanded')) !== 'true') await ph.click({ timeout: 2000 }).catch(() => {}); await c.page.waitForTimeout(150); }
  const ids = await c.page.locator('[data-neu-ck-steps] [data-step-row]').evaluateAll((els) => els.map((e) => e.getAttribute('data-step-row')));
  for (const id of ids) {
    const row = c.page.locator(`[data-neu-ck-steps] [data-step-row="${id}"]`).first(); await row.click({ timeout: 2500 }).catch(() => {}); await c.page.waitForTimeout(400);
    const act = c.page.locator('[data-row-action]:visible, [data-up-next-go]:visible').last(); const nm = (await act.count()) ? ((await act.innerText().catch(() => '')) || '').trim().replace(/\s+/g, ' ') : '';
    if (/airports|arrivals|flights/i.test(nm) && !SKIP.test(nm)) {
      await act.click({ timeout: 2500 }).catch(() => {}); await c.page.waitForTimeout(1200);
      const f = await c.page.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return { focus: 'body' }; const r = a.getBoundingClientRect(); const cs = getComputedStyle(a); const dlg = a.closest('[role=dialog]'); return { tag: a.tagName.toLowerCase(), isField: /^(input|textarea|select)$/i.test(a.tagName), name: a.getAttribute('aria-label') || a.getAttribute('placeholder') || a.id || (a.innerText || '').slice(0, 40), inDialog: !!dlg, dialog: dlg ? (dlg.getAttribute('aria-label') || '').slice(0, 40) : '', inView: r.top >= 0 && r.bottom <= innerHeight, halo: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2 || /rgb/.test(cs.boxShadow) && cs.boxShadow !== 'none', outline: cs.outlineWidth + ' ' + cs.outlineStyle, title: ((document.querySelector('#sheet-title') || {}).textContent || '').slice(0, 40) }; });
      o.tries.push({ step: id, button: nm, ...f }); await c.page.screenshot({ path: ROOT + `shots/gaps/air-${plan}-${vpk}-${o.tries.length}.png` }).catch(() => {}); break; }
    await c.page.keyboard.press('Escape').catch(() => {}); await c.page.waitForTimeout(120);
  }
  write(`airports-${plan}-${vpk}`, o); await c.ctx.close();
});

// (h) RETREAT "Open the stay": where it lands and what exits that screen has.
test('retreat stay landing', async ({ browser }) => {
  test.setTimeout(150_000);
  const c = await boot(browser, 'd1440', eventFor('team-retreat', 'new'), { look: 'neu' });
  await c.page.locator('[data-yp-section="tasks"]:visible, [data-side-section="tasks"]:visible').first().click({ timeout: 5000 }).catch(async () => { await c.page.locator('[data-shell-tab="plan"],[data-shell-place="plan"]').first().click(); await c.page.waitForTimeout(500); await c.page.locator('[data-yp-section="tasks"]:visible').first().click(); });
  await c.page.waitForTimeout(900); const draft = c.page.getByRole('button', { name: /Draft my checklist from the playbook/i }).first(); if (await draft.count()) { await draft.click().catch(() => {}); await c.page.waitForTimeout(1800); }
  const n = await c.page.locator('[data-neu-ck-phase]').count(); for (let pi = 0; pi < n; pi++) { const ph = c.page.locator('[data-neu-ck-phase]').nth(pi); if ((await ph.getAttribute('aria-expanded')) !== 'true') await ph.click({ timeout: 2000 }).catch(() => {}); }
  const ids = await c.page.locator('[data-neu-ck-steps] [data-step-row]').evaluateAll((els) => els.map((e) => e.getAttribute('data-step-row'))); const o = { found: false };
  for (const id of ids) { const row = c.page.locator(`[data-neu-ck-steps] [data-step-row="${id}"]`).first(); await row.click({ timeout: 2500 }).catch(() => {}); await c.page.waitForTimeout(400);
    const act = c.page.locator('[data-row-action]:visible, [data-up-next-go]:visible').last(); const nm = (await act.count()) ? ((await act.innerText().catch(() => '')) || '').trim() : '';
    if (/^Open the stay/i.test(nm)) { o.found = true; o.step = id; await act.click(); await c.page.waitForTimeout(1200); const s = await snap(c.page); o.landed = { key: keyOf(s), heads: s.heads, text: await c.page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 400)) }; o.controls = (await controls(c.page)).filter((x) => !x.chrome).map((x) => x.name + (x.disabled ? ' (disabled)' : '')).slice(0, 14); await c.page.screenshot({ path: ROOT + 'shots/gaps/retreat-stay.png' }); break; }
    await c.page.keyboard.press('Escape').catch(() => {}); await c.page.waitForTimeout(120); }
  write('retreat-stay', o); await c.ctx.close();
});
