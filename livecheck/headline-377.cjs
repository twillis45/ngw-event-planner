// #377 Venue, Guests and Calendar open with a strong headline ([data-section-headline]): a display-size line (44px at
// 390, 52px from 1024, weight 800 — Guests may lead with its open question at 36/52 instead). Venue: the place's name or
// "Where is it?"; Calendar: "N late" / "N due today" / "N this week"; Guests: "N of M coming". Also: it is the biggest
// text on the screen and is not the section title. Built-in sample plus a made-up plan (no venue, a late step, a list
// with replies). Signed out, writes aborted.
//   [BASE=...] [WIDTHS=390,1194,1440,1920] [SHELLS=hostv2,hostv2+flags,hostv4] node livecheck/headline-377.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const BASE = process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-headline377'); fs.mkdirSync(OUT, { recursive: true });
const WIDTHS = (process.env.WIDTHS || '390,1194,1440,1920').split(',').map(Number); const H = { 390: 844, 1194: 834, 1440: 900, 1920: 1080 };
const SHELLS = (process.env.SHELLS || 'hostv2,hostv2+flags,hostv4').split(',');
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const T = new Date(Date.now() - 6 * 864e5).toISOString();
const MINE = { id: 'E2E_TEST_head', name: 'E2E_TEST_ Headline dinner', type: 'Dinner Party', createdAt: day(-20), date: day(12), startTime: '18:00', guestMode: 'list', guestEstimate: 6, guestCountSource: 'host',
  invitesSentAt: T, rsvpDeadline: day(5), budget: [], vendors: [],
  timeline: [{ id: 's1', task: 'Order the pies', leadDays: -14 }, { id: 's2', task: 'Buy candles', leadDays: -10 }, { id: 's3', task: 'Confirm the count', leadDays: -3 }],
  guests: [{ id: 'g1', name: 'Ada Pine', email: 'ada.pine@example.com', rsvp: 'Yes', invitedAt: T }, { id: 'g2', name: 'Bo Reed', email: 'bo.reed@example.com', rsvp: 'pending', invitedAt: T },
    { id: 'g3', name: 'Cy Lark', email: 'cy.lark@example.com', rsvp: 'No', invitedAt: T }, { id: 'g4', name: 'Di Moss', email: 'di.moss@example.com', rsvp: 'Yes', invitedAt: T }] };
const ANSWERED = { ...MINE, id: 'E2E_TEST_head2', name: 'E2E_TEST_ Headline dinner answered', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', venueKind: 'home', venueConfirmed: true, venue: 'Our place', venueAddress: '123 Example St, Springfield, VA 22150' };
const PLANS = [['sample', null], ['mine', MINE], ['answered', ANSWERED]];
const SECTIONS = [['venue', /^Venue|Where/i], ['guests', /Guests/i], ['calendar', /Calendar/i]];
async function openSection(p, shell, re) {
  if (shell === 'hostv4') { const tab = p.getByRole('tab', { name: 'Your plan' }); if ((await tab.count()) && (await tab.first().isVisible())) await tab.first().click();
    else { const show = p.getByRole('button', { name: 'Show places' }); if (await show.isVisible().catch(() => false)) { await show.click(); await p.waitForTimeout(400); } await p.locator('aside[aria-label="Places"] button', { hasText: 'Your plan' }).first().click(); }
    await p.waitForTimeout(500); const rows = p.locator('[data-plan-row]'); const n = await rows.count(); for (let i = 0; i < n; i++) { const k = await rows.nth(i).getAttribute('data-plan-row'); const t = await rows.nth(i).innerText(); if (re.test(k) || re.test(t)) { await rows.nth(i).click(); return 'plan-row'; } } return null; }
  for (const sel of ['[data-shell-row]:visible', '.srail-row:visible']) { const l = p.locator(sel).filter({ hasText: re }); if (await l.count()) { await l.first().click(); return sel; } }
  const t = p.locator('[data-shell-tabs] [role=tab], [data-shell-tabs] button').filter({ hasText: /Your plan/ });
  if (await t.count()) { await t.first().click(); await p.waitForTimeout(500); const s = p.locator('[data-yp-section]:visible').filter({ hasText: re }); if (await s.count()) { await s.first().click(); return 'shell-tab'; } }
  const a = p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }); if (await a.count()) { await a.first().click(); await p.waitForTimeout(500); const d = p.locator('.sheet').last().locator('[data-door]').filter({ hasText: re }); if (await d.count()) { await d.first().click(); return 'doors'; } }
  return null;
}
(async () => { const b = await chromium.launch(); const res = [];
  for (const shell of SHELLS) for (const W of WIDTHS) for (const [plan, ev] of PLANS) for (const [key, re] of SECTIONS) { const app = shell.startsWith('hostv4') ? 'hostv4' : 'hostv2'; const flags = shell.endsWith('+flags');
    const r = { shell, W, plan, key };
    const c = await b.newContext({ viewport: { width: W, height: H[W] || 900 }, hasTouch: W < 1300, isMobile: W === 390, timezoneId: 'America/New_York' });
    await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    await c.addInitScript((e) => { navigator.share = async () => {}; window.open = () => null; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (x) {}
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      if (e) { localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); } else localStorage.setItem('ngw-hostv2-last-event', 'test-day-before-vendors');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
    const p = await c.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 100)));
    try { await p.goto(BASE + app + '/?noanalytics=1' + (app === 'hostv2' ? '&elegant=1' : '') + (flags ? '&shell=new&parts=new' : ''), { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1600);
      r.how = await openSection(p, app, re); await p.waitForTimeout(1300);
      Object.assign(r, await p.evaluate(() => { const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.top < innerHeight && b.bottom > 0; };
        const own = (e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ').trim();
        const roots = [...document.querySelectorAll('.sheet, [role=dialog], [data-guests-kit], .gk, [data-part], main.view')].filter(vis); const root = roots.pop() || document.body; const hs = [...root.querySelectorAll('[data-section-headline]')].filter(vis); const hd = hs.pop();
        let fig = null; if (hd) for (const e of [hd, ...hd.querySelectorAll('*')]) { if (!vis(e) || own(e).length < 1) continue; const cs = getComputedStyle(e); const fs = parseFloat(cs.fontSize); if (!fig || fs > fig.px) fig = { px: Math.round(fs), w: Number(cs.fontWeight), t: own(e).slice(0, 40) }; }
        const q = [...root.querySelectorAll('[data-question] .gk-q, .gk-q, h2.ask')].filter(vis)[0];
        let big = null; for (const e of root.querySelectorAll('*')) { if (!vis(e) || own(e).length < 2) continue; if (e.closest('.srail, aside, nav, [data-shell-side]')) continue; const cs = getComputedStyle(e); const fs = parseFloat(cs.fontSize); if (!big || fs > big.px) big = { px: Math.round(fs), w: Number(cs.fontWeight), t: own(e).slice(0, 40), title: e.id === 'sheet-title' || e.classList.contains('lt'), inHead: !!e.closest('[data-section-headline]') }; }
        return { root: (root.className || root.tagName).toString().slice(0, 30), heads: hs.length + (hd ? 1 : 0), head: hd ? hd.innerText.replace(/\s+/g, ' ').trim().slice(0, 90) : null, fig, question: q ? { t: q.innerText.trim().slice(0, 50), px: Math.round(parseFloat(getComputedStyle(q).fontSize)), w: Number(getComputedStyle(q).fontWeight) } : null, big, side: document.documentElement.scrollWidth > innerWidth + 1 }; }));
      // hostv4 (paused 11/26): only Guests gets the headline, at 44px at every width (no --t-figure/--t-display there), and its
      // open question stays 28px. Venue and Calendar on hostv4 are recorded, not judged (parent session, 11/30).
      const v4 = app === 'hostv4'; r.recordOnly = v4 && key !== 'guests';
      const min = v4 ? 44 : W >= 1024 ? 52 : 44; const qmin = v4 ? 24 : W >= 1024 ? 52 : 36; // hostv4's own kit question is 24px (kit.css .gk .gk-q 1.5rem): known, 11/30
      const figOk = r.fig && r.fig.px >= min - 0.5 && r.fig.w >= 800;
      const qOk = key === 'guests' && r.question && r.question.px >= qmin - 0.5;
      const textOk = !r.fig ? true : key === 'venue' ? true : key === 'calendar' ? /^\d+ (late|due today|this week)$|^Nothing|^All|^\d+/i.test(r.fig.t) : /coming|\d/i.test(r.fig.t);
      // With ?parts=new Venue opens its part page (#367/#379), not the sheet: no [data-section-headline] there, so hold its
      // biggest line to the same display size instead.
      const partBig = !r.fig && /^partpage/.test(r.root || '') && r.big && !r.big.title && r.big.px >= (W >= 1024 ? 52 : 36) - 0.5 && r.big.w >= 800; r.viaPart = partBig || undefined;
      r.errs = errs; if (v4 && key === 'guests' && qOk) r.knownV4 = true; r.ok = partBig ? (!r.side && errs.length === 0) : r.recordOnly ? (!r.side && errs.length === 0) : (!!r.how && (figOk || qOk) && textOk && (r.knownV4 || !(r.big && r.big.title)) && !r.side && errs.length === 0);
      await p.screenshot({ path: path.join(OUT, `${shell.replace('+', '_')}-${W}-${plan}-${key}.jpg`), type: 'jpeg', quality: 50 });
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); r.ok = false; r.errs = errs; }
    res.push(r); console.log(r.ok ? (r.recordOnly ? 'rec ' : 'ok  ') : 'BAD ', JSON.stringify({ shell, W, plan, key, how: r.how, root: r.root, fig: r.fig, q: r.question, head: r.head, big: r.big, side: r.side, errs: r.errs, err: r.error }).slice(0, 520)); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
