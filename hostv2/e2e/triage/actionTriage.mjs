// ─── ACTION-AND-INFORMATION TRIAGE (a measurement tool, NOT a gating spec; it writes JSON and changes no product code) ───
// Run against the BUILT preview (npm run e2e:build; E2E_BASE=1 npx vite preview --port 9233) through the machine's one Playwright lock:
//   TRI_BASE=http://127.0.0.1:9233/ngw-event-planner/hostv2/ TRI_VP=phone,desktop TRI_OUT=/path/out.json node e2e/triage/actionTriage.mjs
//   TRI_SURVEY=1 dumps every control and heading per screen (used to write the DECLARED table); TRI_ONLY=regex limits sessions.
// For each session (one plan, one viewport) it drives the app's own UI to each screen, measures it with probe.mjs, then turns the
// device (setViewportSize with the screen open) and measures again. Output: one record per screen x viewport.
import fs from 'node:fs';
import { chromium } from '@playwright/test';
import { settled, dateIn } from '../fixtures.mjs';
import { AHEAD, SPARSE, guestsOf } from '../phoneSweepKit.mjs';
import { OVER_PLAN } from '../overBudgetPlan.mjs';
import { LIVE, TODAY as DAY_TODAY } from '../theDayParityFixture.mjs';
import { probe } from './probe.mjs';
import { INV_EV, HELPER, BRIEF, FAMILY, FAM } from './guestFixtures.mjs';
import { DECL } from './declared.mjs';

const BASE = process.env.TRI_BASE || 'http://127.0.0.1:9233/ngw-event-planner/hostv2/';
const OUT = process.env.TRI_OUT || new URL('./action-triage.json', import.meta.url).pathname;
const SHOTS = process.env.TRI_SHOTS || '';
const SURVEY = !!process.env.TRI_SURVEY;
const SCR = process.env.TRI_SCREENS ? new RegExp(process.env.TRI_SCREENS, 'i') : null;
const ONLY = process.env.TRI_ONLY ? new RegExp(process.env.TRI_ONLY, 'i') : null;
const API = 'https://e2e-mock.invalid';
const VPS = [
  { id: 'phone', w: 390, h: 844, touch: true, rot: [844, 390] },
  { id: 'phone-small', w: 360, h: 780, touch: true, rot: null },
  { id: 'ipad-portrait', w: 820, h: 1180, touch: true, rot: [1180, 820] },
  { id: 'ipad-landscape', w: 1180, h: 820, touch: true, rot: [820, 1180] },
  { id: 'desktop', w: 1440, h: 900, touch: false, rot: null },
];
const WANT = (process.env.TRI_VP || VPS.map((v) => v.id).join(',')).split(',');

// ── the made-up plans (@example.com, 555 numbers) ──
const AT = '2026-12-13T20:42:00Z';
const TRIP = { id: 'c-fl', name: 'Anniversary in Cancún', type: 'Couples Trip', date: '2027-03-13', endDate: '2027-03-18', createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), venueCity: 'Cancún', venueState: '', venueCountry: 'MX', guestMode: 'count', guestEstimate: 2, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [], flights: { from: 'IAD', airports: [{ code: 'CUN', name: 'Cancún Intl' }] } };
const OPT = (o) => ({ airline: 'Delta', total: 640, source: 'duffel', searchedAt: AT, offerId: 'a', expiresAt: '2099-01-01T00:00:00Z', departAt: '2027-03-13T07:05:00', arriveAt: '2027-03-13T09:20:00', stops: 0, durationMin: 195, ...o });
const THREE = { ...TRIP, flights: { ...TRIP.flights, options: [OPT({}), OPT({ airline: 'United', total: 590, offerId: 'b', stops: 1, durationMin: 515 }), { airline: 'JetBlue', total: 655 }] } };
const CHOSEN = { ...THREE, flights: { ...THREE.flights, options: THREE.flights.options.map((o, i) => (i === 0 ? { ...o, status: 'chosen' } : o)) } };
const BOOKED = { ...CHOSEN, flights: { ...CHOSEN.flights, confirmation: 'K7QX2M' } };
const OFFERS = [
  { id: 'o-united', airline: 'United', departAt: '2027-03-13T06:10:00', arriveAt: '2027-03-13T13:45:00', stops: 1, durationMin: 515, total: 590, currency: 'USD', expiresAt: '2099-01-01T00:00:00Z' },
  { id: 'o-delta', airline: 'Delta', departAt: '2027-03-13T07:05:00', arriveAt: '2027-03-13T09:20:00', stops: 0, durationMin: 195, total: 640, currency: 'USD', expiresAt: '2099-01-01T00:00:00Z' },
];
const FC = { major_event: 'Super Bowl', tourney_span: 'Just this game/match', reg_sport: 'Football (NFL)', menu: 'Wings + chips/dip', ppv_cost: 'Host covers it', potluck: 'Host feeds, guests bring drinks', alcohol: 'Beer + soda + water', screen: 'Living-room TV', sourcing: 'We’ll cook it', cook_method: 'Oven or stovetop indoors' };
const INVITE_STEP = { id: 'pbt-football-wp-t_invite', task: 'Group text invite; assign snacks/drinks if potluck', week: '1 Week Out', leadDays: -7, done: false, owner: '', category: 'planning', provenance: { source: 'Watch Party playbook', taskId: 't_invite' } };
const WP = (id, daysAhead, extra = {}) => ({ id, name: 'Football Watch Party', type: 'Watch Party', date: dateIn(daysAhead), createdAt: dateIn(-30), startTime: '18:00', startTimeSource: 'host', venue: 'Our place', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueCity: 'Springfield, VA', venueKind: 'home', guestMode: 'list', guestCount: 20, guests: [{ id: 'g1', name: 'Avery Lane', rsvp: '' }, { id: 'g2', name: 'Riley Stone', rsvp: '' }], totalBudget: 600, passRequired: false, passReasons: [], budget: [], vendors: [], foodChoices: FC, ...extra });
const BIG = AHEAD({ id: 'e2e-big', name: 'Rosa’s Harvest Dinner (200)', guestEstimate: 200, guests: guestsOf(200) });
const LATE = WP('e2e-late', 4, { timeline: [INVITE_STEP] });
const TODAY = WP('e2e-today', 7, { timeline: [INVITE_STEP] });
const WAITING = WP('e2e-wait', 25, { timeline: [], guests: guestsOf(12, ['', '', 'Yes', '']) });
const DONE = { id: 'e2e-wrapped', name: 'Maya Restrepo’s Graduation Open House', type: 'Graduation Party', honoree: 'Maya Restrepo', createdAt: '2026-10-01', date: dateIn(-20), startTime: '14:00', startTimeSource: 'host', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 8, guestCountSource: 'host', guests: guestsOf(8, ['Yes', 'Yes', 'No', 'Maybe']), vendors: [], budget: [], timeline: [] };
const PAST = { ...DONE, id: 'e2e-after', name: 'Rosa’s Harvest Dinner', type: 'Dinner Party', date: dateIn(-2), honoree: undefined };

// ── navigation that works in every layout (dock tabs on a phone and a portrait iPad, sidebar on a landscape iPad and desktop) ──
const TABS = { next: 'Next step', plan: 'Your plan', day: 'The Day', after: 'After' };
const goTab = async (page, key) => {
  await closeLayer(page);
  const t = page.locator('[data-shell-tab="' + key + '"]');
  if (await t.count()) await t.first().click({ timeout: 4000 });
  else await page.getByRole('button', { name: TABS[key], exact: true }).first().click({ timeout: 4000 });
  await page.waitForTimeout(800);
};
const closeLayer = async (page) => {
  for (let i = 0; i < 3; i++) {
    const open = await page.locator('[role="dialog"][aria-modal="true"], .sheet').count();
    if (!open) break;
    const back = page.locator('[data-part-back]').first();
    if (await back.count()) await back.click({ timeout: 2000 }).catch(() => {}); else await page.keyboard.press('Escape');
    await page.waitForTimeout(450);
  }
};
const rest = async (page) => { await page.waitForFunction(() => !document.querySelector('[data-handoff-ghost]'), null, { timeout: 4000 }).catch(() => {}); await page.waitForTimeout(650); };
const boot = async (session, page, vp) => {
  await page.route(API + '/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  if (session.routes) await session.routes(page);
  if (session.clock) await page.clock.setFixedTime(new Date(session.clock));
  await page.addInitScript(([plan, fake, offers, at, keepCalm]) => {
    if (fake) {
      window.__fareCalls = [];
      window.__ngwFindFares = () => (fake.mode === 'ok' ? Promise.resolve({ status: 'ok', searchedAt: at, offers }) : fake.mode === 'none' ? Promise.resolve({ status: 'none', searchedAt: at, offers: [] }) : fake.mode === 'unreachable' ? Promise.reject(new Error('down')) : new Promise(() => {}));
    }
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    if (plan) { localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([plan])); localStorage.setItem('ngw-hostv2-last-event', plan.id); }
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', 'dark');
  }, [session.plan || null, session.fake || null, OFFERS, AT, !!session.calm]);
  await page.goto(session.url || '?elegant=1&neu=1&noanalytics=1');
  if (session.ready) await page.locator(session.ready).first().waitFor({ timeout: 20000 });
  else await settled(page);
  await page.waitForTimeout(700);
};

// ── the screens ──
// reach(page, vp) puts the screen on show from the session's start state; decl is looked up in declared.mjs by screen id.
const planRows = async (page) => page.$$eval('[data-yp-section], [data-yp-part]', (els) => els.map((e) => ({ key: e.getAttribute('data-yp-section') || e.getAttribute('data-yp-part'), label: (e.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 40) })));
const openRow = async (page, key) => {
  await goTab(page, 'plan');
  const row = page.locator('[data-yp-section="' + key + '"], [data-yp-part="' + key + '"]').filter({ visible: true }).first();
  if (!(await row.count())) throw new Error('no row ' + key);
  await row.scrollIntoViewIfNeeded().catch(() => {});
  await row.click({ timeout: 4000 });
  await page.waitForTimeout(1100);
};
const openDocked = async (page) => {
  const go = page.locator('.neu-af-cta', { hasText: /^Open / }).filter({ visible: true }).first();
  if (await go.count()) { await go.click({ timeout: 4000 }); await page.waitForTimeout(1200); }
};
const tab = (id, key) => ({ id, group: 'shell', reach: (p) => goTab(p, key) });
const shellScreens = (pre, withDay = true) => [
  tab(pre + 'next-step', 'next'), tab(pre + 'your-plan', 'plan'),
  ...(withDay ? [tab(pre + 'the-day', 'day'), tab(pre + 'after', 'after')] : []),
];
const extras = () => [
  { id: 'search-palette', group: 'shell', reach: async (p) => { await goTab(p, 'next'); const s = p.getByRole('button', { name: /^Search/ }).first(); await s.click({ timeout: 4000 }); await p.waitForTimeout(800); } },
  { id: 'settings-you', group: 'shell', reach: async (p) => { await goTab(p, 'next'); const s = p.getByRole('button', { name: /^(You and settings|Settings)$/ }).first(); await s.click({ timeout: 4000 }); await p.waitForTimeout(900); } },
  { id: 'calendar-rail', group: 'shell', reach: async (p) => { await goTab(p, 'next'); const s = p.getByRole('button', { name: /Open the calendar|^Calendar$/ }).first(); if (await s.count()) await s.click({ timeout: 4000 }); await p.waitForTimeout(900); } },
];

const SESSIONS = [];
const add = (s) => SESSIONS.push(s);

// 1. the full dinner plan (no flights): every shell tab, every part, the palettes
add({ id: 'ahead', plan: AHEAD(), calmFirst: true, discoverParts: true, screens: () => [...shellScreens(''), ...extras()] });
// 1b. the calm entry, measured before anything dismisses it
add({ id: 'calm', plan: AHEAD(), screens: () => [{ id: 'calm-entry', group: 'shell', reach: async (p) => { await p.locator('[data-neu-calm-go]').filter({ visible: true }).first().waitFor({ timeout: 6000 }); } }] });
// 2. the Cancun couples trip with fares (no booking yet): the trip's own parts
add({ id: 'cancun', plan: THREE, discoverParts: true, screens: () => [...shellScreens('trip-')] });
// 3. flights stages, one seed each
const FL = (id, plan, extra = {}, pre = null) => add({ id: 'flights-' + id, plan, fake: extra.fake, screens: () => [{ id: 'flights-' + id, group: 'flights', reach: async (p) => { await goTab(p, 'plan'); await openRow(p, 'vendors'); if (!(await p.locator('[data-neu-flights]').filter({ visible: true }).count())) await openDocked(p); await p.locator('[data-neu-flights]').filter({ visible: true }).first().waitFor({ timeout: 6000 }); if (pre) await pre(p); await p.waitForTimeout(500); } }] });
FL('empty-no-airport', { ...TRIP, flights: {} });
FL('find-no-service', TRIP);
FL('find-with-service', TRIP, { fake: { mode: 'ok' } });
FL('results', TRIP, { fake: { mode: 'ok' } }, async (p) => { await p.locator('[data-find-fares]').click({ timeout: 4000 }); await p.locator('[data-flights-stage="results"]').waitFor({ timeout: 8000 }); });
FL('none', TRIP, { fake: { mode: 'none' } }, async (p) => { await p.locator('[data-find-fares]').click({ timeout: 4000 }); await p.locator('[data-flights-stage="none"]').waitFor({ timeout: 8000 }); });
FL('unreachable', TRIP, { fake: { mode: 'unreachable' } }, async (p) => { await p.locator('[data-find-fares]').click({ timeout: 4000 }); await p.locator('[data-flights-stage="unreachable"]').waitFor({ timeout: 8000 }); });
FL('compare', THREE);
FL('chosen', CHOSEN);
FL('booked', BOOKED);
FL('link-typed-fare', { ...TRIP, flights: {} }, {}, async (p) => { await p.getByLabel('Paste a flight link').fill('https://www.kayak.com/flights/IAD-CUN/2027-03-13/2027-03-18'); await p.getByRole('button', { name: 'Read this link' }).click({ timeout: 4000 }); await p.locator('[data-flights-stage="link"]').waitFor({ timeout: 6000 }); });
// 4. the same screens on the other kinds of plan
add({ id: 'empty', plan: SPARSE(), discoverParts: false, screens: () => [{ id: 'empty-calm-or-question', group: 'shell', reach: async (p) => { const g = p.locator('[data-neu-calm-go]'); if (await g.count()) await g.click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(700); } }, tab('empty-your-plan', 'plan'), tab('empty-the-day', 'day'), tab('empty-after', 'after')] });
add({ id: 'over', plan: OVER_PLAN, discoverParts: false, screens: () => [tab('over-next-step', 'next'), { id: 'over-money', group: 'part', reach: async (p) => openRow(p, 'budget').catch(() => openRow(p, 'money')) }] });
add({ id: 'big', plan: BIG, discoverParts: false, screens: () => [tab('big-next-step', 'next'), { id: 'big-guests', group: 'part', reach: (p) => openRow(p, 'guests') }] });
// 5. Next step in every state
add({ id: 'next-late', plan: LATE, screens: () => [tab('next-late', 'next')] });
add({ id: 'next-today', plan: TODAY, screens: () => [tab('next-today', 'next')] });
add({ id: 'next-waiting', plan: WAITING, screens: () => [tab('next-waiting', 'next')] });
add({ id: 'next-done', plan: DONE, screens: () => [tab('next-all-done', 'next')] });
// 6. The Day live, After counting
add({ id: 'day-live', plan: LIVE, clock: DAY_TODAY + 'T15:41:00', screens: () => [tab('the-day-live', 'day')] });
add({ id: 'after-past', plan: PAST, screens: () => [{ id: 'after-count', group: 'shell', reach: async (p) => { await p.locator('[data-after-neu]').first().waitFor({ timeout: 12000 }); } }] });
// 7. what a guest sees (no host shell; the page is the whole app)
const notFound = (p) => p.route(API + '/**', (r) => r.fulfill({ status: 404, json: { detail: 'not found' } }));
const guestSession = (id, url, ready, routes, plan) => add({ id: 'guest-' + id, guest: true, plan, url, ready, routes, screens: () => [{ id: 'guest-' + id, group: 'guest', reach: async (p) => { await p.waitForTimeout(1800); } }] });
guestSession('rsvp-invite', '?rsvp=' + INV_EV.rsvpCode, '.inv2-sheet', notFound, INV_EV);
guestSession('helper-link', '?helper=notchhelpercode123456789', '[data-surface="helper-link-v2"]', (p) => p.route(API + '/api/public/helper/notchhelpercode123456789', (r) => r.fulfill({ status: 200, json: { ok: true, helper: HELPER } })));
guestSession('vendor-brief', '?vendor=notchvendorbrief12345678', '[data-surface="vendor-brief-v2"]', (p) => p.route(API + '/api/public/vendor-brief/notchvendorbrief12345678', (r) => r.fulfill({ status: 200, json: { ok: true, brief: BRIEF } })));
guestSession('family-view', '?family=' + FAM, '[data-surface="family-view-v2"]', async (p) => { await notFound(p); await p.route(API + '/api/public/family/' + FAM, (r) => r.fulfill({ status: 200, json: { ok: true, plan: FAMILY } })); });
add({ id: 'invite-preview', plan: AHEAD(), url: '?elegant=1&neu=1&open=invite', screens: () => [
  { id: 'guest-invite-preview-host', group: 'guest', reach: async (p) => { const g = p.locator('[data-neu-calm-go]').filter({ visible: true }); if (await g.count()) { await g.first().click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(900); } await p.locator('[data-guests-kit="invite"]').first().waitFor({ timeout: 12000 }); await p.waitForTimeout(900); } },
  { id: 'guest-invite-design-preview', group: 'guest', reach: async (p) => { const dd = p.locator('[data-guests-kit="invite"] [data-open-design]').first(); await dd.scrollIntoViewIfNeeded({ timeout: 4000 }); let viaScript = false; await dd.click({ timeout: 3000 }).catch(async () => { viaScript = true; await dd.evaluate((e) => e.click()); }); p.__designClickedByScript = viaScript; await p.waitForTimeout(1500); } }] });

// ── the run ──
const slug = (s) => s.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
const results = [];
const flush = () => fs.writeFileSync(OUT, JSON.stringify({ generatedAt: new Date().toISOString(), base: BASE, viewports: VPS, results }, null, 1));
const measure = async (page, id, decl) => {
  await rest(page);
  let m = await probe(page, { ...decl, survey: SURVEY });
  if (m.hasAnyControl < 4) { await page.waitForTimeout(1400); m = await probe(page, { ...decl, survey: SURVEY }); m.slowFill = true; }   // a part page that has not filled yet is given one more wait, and says so
  return m;
};

const browser = await chromium.launch();
for (const vp of VPS.filter((v) => WANT.includes(v.id))) {
  for (const session of SESSIONS) {
    if (ONLY && !ONLY.test(session.id)) continue;
    const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, isMobile: vp.touch, hasTouch: vp.touch, deviceScaleFactor: vp.touch ? 2 : 1, baseURL: BASE, timezoneId: 'America/New_York', locale: 'en-US' });
    const page = await ctx.newPage();
    const errs = [];
    try {
      await boot(session, page, vp);
      let screens = session.screens();
      if (session.discoverParts) {
        const dismiss = page.locator('[data-neu-calm-go]');
        if (await dismiss.count()) { /* screens above dismiss it in order */ }
      }
      // the parts of the plan, found from the app's own rows (never from a list written here)
      if (session.discoverParts) {
        await (async () => { const g = page.locator('[data-neu-calm-go]'); if (await g.count()) await g.click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(600); })();
        await goTab(page, 'plan');
        const rows = await planRows(page);
        const seen = new Set();
        for (const r of rows) { if (seen.has(r.key)) continue; seen.add(r.key); const pre = session.id === 'ahead' ? '' : 'trip-';
          screens.push({ id: pre + 'part-' + r.key, group: 'part', label: r.label, reach: (p) => openRow(p, r.key) });
          if (vp.w >= 1024) screens.push({ id: pre + 'part-' + r.key + '-opened', group: 'part', label: r.label, reach: async (p) => { await openRow(p, r.key); await openDocked(p); } }); }
        await goTab(page, 'next');
      }
      if (SCR) screens = screens.filter((x) => SCR.test(x.id));
      for (const sc of screens) {
        const rec = { screen: sc.id, group: sc.group, session: session.id, viewport: vp.id, w: vp.w, h: vp.h, label: sc.label || null, status: 'measured' };
        try {
          await sc.reach(page, vp);
          const base = sc.id.replace(/-opened$/, '');
          const decl = DECL[sc.id] || DECL[base] || DECL[base.replace(/^trip-/, '')] || {};
          rec.declaredEntry = !!(decl.action || decl.actionSel);
          rec.m = await measure(page, sc.id, decl);
          if (SHOTS) await page.screenshot({ path: SHOTS + '/' + slug(sc.id) + '__' + vp.id + '.jpg', type: 'jpeg', quality: 55 }).catch(() => {});
          if (vp.rot) {
            await page.setViewportSize({ width: vp.rot[0], height: vp.rot[1] });
            await page.waitForTimeout(1000);
            rec.rotatedTo = vp.rot[0] + 'x' + vp.rot[1];
            rec.mRot = await measure(page, sc.id, decl);
            if (SHOTS) await page.screenshot({ path: SHOTS + '/' + slug(sc.id) + '__' + vp.id + '__rot.jpg', type: 'jpeg', quality: 55 }).catch(() => {});
            await page.setViewportSize({ width: vp.w, height: vp.h });
            await page.waitForTimeout(800);
          }
        } catch (e) { rec.status = 'unreached'; rec.error = String(e.message).split('\n').slice(0, 4).join(' ').slice(0, 420); }
        results.push(rec);
        console.log(rec.status.toUpperCase().padEnd(9) + vp.id.padEnd(15) + sc.id + (rec.error ? '  ' + rec.error : ''));
        flush();
      }
    } catch (e) {
      results.push({ screen: session.id + ' (session)', session: session.id, viewport: vp.id, status: 'session-failed', error: String(e.message).split('\n')[0].slice(0, 200) });
      console.log('SESSION-FAILED ' + vp.id + ' ' + session.id + ' ' + String(e.message).split('\n')[0].slice(0, 160));
      flush();
    }
    await ctx.close();
  }
}
await browser.close();
flush();
console.log('wrote ' + OUT + ' (' + results.length + ' records)');
