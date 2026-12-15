// RE-SCORE (independent scorer, 12/15/2026): plan tiles, door plates, calendar, status legend, dots, rim. Scoring only; no product change.
// Drives ONE built bundle under `vite preview` and writes screenshots + measure JSON; composite.mjs then pairs them with the canvas boards.
// usage: OUT=<dir> AFTER=http://127.0.0.1:5933/ ONLY=plan,types,phone,plates,cal,dots node capture.mjs
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
const OUT = process.env.OUT, URL0 = process.env.AFTER;
const AT = '2026-12-15T10:00:00';
const day = (n) => { const d = new Date('2026-12-15T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const STEPS = [{ id: 't1', task: 'Send the invitations', leadDays: 21 }, { id: 't2', task: 'Confirm the headcount', leadDays: 7 }, { id: 't3', task: 'Shop for the food', leadDays: 2 }];
const base = { createdAt: '2026-10-01', startTime: '15:00', startTimeSource: 'host', vendors: [], timeline: [], budget: [{ id: 'food', category: 'Food', budgeted: 600, actual: 150 }] };
export const EVENTS = {
  Brunch: { ...base, id: 'rs-brunch', name: 'Sunday Brunch', type: 'Brunch', date: day(20), venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 10, guestCountSource: 'host', guests: Array.from({ length: 10 }, (_, i) => g(i, i < 6 ? 'Yes' : 'Pending')), timeline: STEPS, indoorOutdoor: 'outdoor', rainPlan: 'Move into the hall', familyCode: 'FAM123',
    costSplit: { people: [{ id: 'a', name: 'Ana' }, { id: 'b', name: 'Ben' }, { id: 'c', name: 'Cam' }], expenses: [{ id: 'x1', who: 'a', what: 'Groceries', amount: 60 }] },
    sendLedger: { 'You’re invited': { status: 'handed_off', attested: true, channel: 'sms', at: '2026-11-20T14:00:00.000Z', about: { kind: 'guests' } } } },
  'Couples Trip': { ...base, id: 'rs-trip', name: 'Anniversary in Cancun', type: 'Couples Trip', date: day(90), endDate: day(95), venueCity: 'Cancun', venueState: '', venueCountry: 'MX', guestMode: 'count', guestEstimate: 2, guestCountSource: 'host', guests: [], budget: [], timeline: STEPS },
  Wedding: { ...base, id: 'rs-wed', name: 'Garden Wedding', type: 'Wedding', date: day(120), venue: 'The Glass House', venueAddress: '9 Park Ave, Springfield, VA 22150', guestMode: 'list', guestEstimate: 80, guestCountSource: 'host', guests: Array.from({ length: 20 }, (_, i) => g(i, i < 5 ? 'Yes' : 'Pending')) },
};
const DAYB = (id, d, extra = {}) => ({ id, week: 'This month', task: 'Step ' + id, done: false, leadDays: d, ...extra });
// day-before plan: done tiles, amber (late) steps, open tiles (the dot-dome builder's seed, so the dots all appear)
export const DOTEV = { ...base, id: 'rs-dots', name: 'Dot plan', type: 'Cookout', honoree: 'Todd', createdAt: '2026-11-20', date: '2026-12-16', venue: 'The back yard', venueAddress: '12 Oak Ln, Springfield, VA 22150', guestMode: 'list', guestCount: 12, guestEstimate: 12, guestCountSource: 'host', guests: Array.from({ length: 12 }, (_, i) => g(i, i < 7 ? 'Yes' : 'Pending')),
  timeline: [DAYB('a1', -5), DAYB('a2', -4), DAYB('a3', -3), DAYB('b1', -1), DAYB('c1', 0), DAYB('h1', -9, { done: true })] };
export const CAL = { ...base, id: 'rs-cal', name: 'Cal plan', type: 'Cookout', honoree: 'Todd', date: '2026-12-16', venue: 'The back yard', venueAddress: '12 Oak Ln, Springfield, VA 22150', guestMode: 'count', guestCount: 30, guestEstimate: 30, guestCountSource: 'host', guests: [], budget: [],
  timeline: [['a', -5, 4], ['b', -4, 3], ['c', -3, 3], ['d', -2, 3], ['e', -1, 1], ['f', 0, 8], ['g', 16, 4]].flatMap(([k, lead, n]) => Array.from({ length: n }, (_, i) => ({ id: k + i, week: 'This month', task: 'Step ' + k + i, done: false, leadDays: lead }))).concat([{ id: 'h', week: 'This month', task: 'Done step', done: true, leadDays: -7 }]) };

const MEASURE = `(() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
  const under = (el) => { for (let n = el; n; n = n.parentElement) { const c = rgba(getComputedStyle(n).backgroundColor); if (c[3] > 0.95) return c; } return [255, 255, 255, 1]; };
  return { rgba, ratio, under };
})()`;

export const boot = async (browser, vp, theme, ev, opt = {}) => {
  const ctx = await browser.newContext({ viewport: vp, hasTouch: vp.width < 1024, deviceScaleFactor: opt.dpr || 1 });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date(AT));
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript(([e, th]) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th); }, [ev, theme]);
  await page.goto(URL0 + '?elegant=1&neu=1&noanalytics=1&theme=' + theme + (opt.query || ''));
  await page.waitForTimeout(1800);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  return { ctx, page };
};
export const toPlan = async (page, vp) => {
  if (vp.width >= 1024) await page.locator('[data-shell-place="plan"]').first().click();
  else await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click().catch(async () => { await page.locator('[data-shell-place="plan"]').first().click(); });
  await page.waitForTimeout(800);
};
export const tile = (page, key) => page.locator('.board[data-shell-view="plan"] .yp-row').filter({ has: page.locator('.neu-yp-key', { hasText: new RegExp('^' + key) }) }).first();
export const readTiles = (page) => page.evaluate(async (M) => {
  const m = eval(M);
  return [...document.querySelectorAll('.board[data-shell-view="plan"] .yp-row, .board[data-shell-view="plan"] [data-yp-more]')].filter((e) => e.getClientRects().length).map((e) => {
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e), key = e.querySelector('.neu-yp-key'), kc = key ? getComputedStyle(key) : null;
    const st = e.querySelector('.yp-st'); const ground = m.under(e), ink = kc ? m.rgba(kc.color) : null;
    const sc = st ? m.rgba(getComputedStyle(st).color) : null;
    return { key: key ? key.textContent.trim() : '', more: e.hasAttribute('data-yp-more'), sel: e.hasAttribute('data-yp-sel'), next: e.hasAttribute('data-yp-next'), open: e.hasAttribute('data-yp-open'), stCls: st ? st.className : '', stText: st ? st.textContent.trim() : '',
      w: +r.width.toFixed(1), h: +r.height.toFixed(1), first: cs.boxShadow.split(/\), (?=[^)]*\))/)[0].slice(0, 70), inset0: /^inset|^[^i]*inset/.test(cs.boxShadow.split('), ')[0]) && cs.boxShadow.trim().startsWith('inset') || /^rgba?\([^)]*\) inset/.test(cs.boxShadow),
      inkContrast: ink ? m.ratio(ink, ground) : null, wordContrast: sc ? m.ratio(sc, ground) : null, clipped: key ? key.scrollWidth > key.clientWidth + 1 : false, fontPx: kc ? parseFloat(kc.fontSize) : null };
  });
}, MEASURE);
export const readText = (page) => page.evaluate(() => {
  const vis = (e) => e.getClientRects().length > 0; const P = '.board[data-shell-view="plan"] ';
  const heads = [...document.querySelectorAll(P + 'h1,' + P + 'h2,' + P + 'h3')].filter(vis).map((h) => h.tagName + ':' + h.textContent.trim().replace(/\s+/g, ' ').slice(0, 90));
  const legend = [...document.querySelectorAll('[data-plan-legend], .board[data-shell-view="plan"] p, .board[data-shell-view="plan"] div')].filter((e) => vis(e) && e.children.length <= 3 && /sections? done|handled/.test(e.textContent) && e.textContent.length < 400).map((e) => { const r = e.getBoundingClientRect(); return { text: e.textContent.trim().replace(/\s+/g, ' '), h: Math.round(r.height), lineH: parseFloat(getComputedStyle(e).lineHeight) || null, lines: Math.round(r.height / (parseFloat(getComputedStyle(e).lineHeight) || r.height)) }; });
  const pressed = [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 && /pressed in/i.test(e.textContent) && vis(e)).map((e) => e.textContent.trim().replace(/\s+/g, ' '));
  return { heads, legend, pressed, overflowX: document.documentElement.scrollWidth > innerWidth + 1, sw: document.documentElement.scrollWidth, iw: innerWidth };
});
export const compose = async (browser, left, right, ll, rl, file) => {
  const a = fs.readFileSync(left).toString('base64'), b = fs.readFileSync(right).toString('base64');
  const p = await browser.newPage({ viewport: { width: 400, height: 400 } });
  await p.setContent(`<body style="margin:0;background:#888;font:700 22px system-ui;display:flex;gap:12px;align-items:flex-start"><div><div style="padding:6px 10px;background:#000;color:#fff">${ll}</div><img src="data:image/png;base64,${a}"></div><div><div style="padding:6px 10px;background:#000;color:#fff">${rl}</div><img src="data:image/png;base64,${b}"></div></body>`);
  await p.waitForTimeout(300); await p.screenshot({ path: file, fullPage: true }); await p.close();
};
export const VPS = { D: { width: 1440, height: 900 }, IL: { width: 1180, height: 820 }, IP: { width: 820, height: 1180 }, P: { width: 390, height: 844 }, P360: { width: 360, height: 780 } };

if (process.argv[1] && process.argv[1].endsWith('capture.mjs')) {
  const out = {}; const b = await chromium.launch();
  const only = (process.env.ONLY || '').split(',').filter(Boolean); const want = (k) => !only.length || only.includes(k);
  const shot = async (page, name) => { const f = path.join(OUT, name + '.png'); await page.screenshot({ path: f }); return f; };
  // 1. plan page: Brunch, four sizes plus 360, dark and light; the lit rail on Next step at the wide sizes
  if (want('plan')) for (const theme of ['dark', 'light']) for (const [vn, vp] of Object.entries(VPS)) {
    const { ctx, page } = await boot(b, vp, theme, EVENTS.Brunch); await toPlan(page, vp);
    await shot(page, `plan-${theme}-${vn}`);
    out[`plan-${theme}-${vn}`] = { tiles: await readTiles(page), text: await readText(page) };
    if (vp.width >= 1180 && theme === 'dark') { await page.locator('[data-shell-place="next"]').first().click().catch(() => {}); await page.waitForTimeout(700); await shot(page, `rail-${theme}-${vn}`); }
    await ctx.close();
  }
  // 2. the same screen for three event types (list consistency)
  if (want('types')) for (const [name, ev] of Object.entries(EVENTS)) for (const vn of ['D', 'IL', 'IP', 'P', 'P360']) {
    const { ctx, page } = await boot(b, VPS[vn], 'dark', ev); await toPlan(page, VPS[vn]);
    if (vn === 'D' || vn === 'P') await shot(page, `type-${name.replace(' ', '')}-dark-${vn}`);
    out[`type-${name}-${vn}`] = { tiles: (await readTiles(page)).map((t) => ({ key: t.key, w: t.w, h: t.h, clipped: t.clipped, st: t.stCls, more: t.more })), text: await readText(page) };
    await ctx.close();
  }
  // 3. door plates (step-less doors list real sections)
  if (want('plates')) for (const [theme, vn, evn] of [['dark', 'D', 'Brunch'], ['light', 'IL', 'Brunch'], ['dark', 'D', 'Couples Trip']]) {
    const doors = evn === 'Brunch' ? ['Messages', 'Split', 'If it rains', 'Family', 'Co-hosts', 'Feeling stuck', 'Settings', 'Date'] : ['Your days', 'Messages', 'Split'];
    for (const door of doors) {
      const { ctx, page } = await boot(b, VPS[vn], theme, EVENTS[evn]); await toPlan(page, VPS[vn]);
      await page.locator('.board[data-shell-view="plan"] .yp-row').filter({ hasText: new RegExp(door.split(' ')[0] === 'Settings' ? 'settings' : door, 'i') }).first().click().catch((e) => { out['plate-err-' + door] = String(e).slice(0, 80); });
      await page.waitForTimeout(800);
      const nm = `plate-${evn.replace(' ', '')}-${theme}-${vn}-${door.replace(/\W/g, '')}`; await shot(page, nm);
      out[nm] = await page.evaluate(() => { const vis = (e) => e.getClientRects().length > 0; const p = document.querySelector('[data-dp-plate]'); const r = p && p.getBoundingClientRect();
        return { title: p ? (p.getAttribute('aria-label') || '') : null, rows: p ? [...p.querySelectorAll('li, [class*="row"], [class*="step"]')].filter(vis).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 14) : null, text: p ? p.innerText.replace(/\s+/g, ' ').slice(0, 420) : null, plateH: r ? Math.round(r.height) : null, placeholder: /Nothing to track here yet/.test(document.body.innerText),
          open: [...document.querySelectorAll('button,a')].filter((e) => vis(e) && /^Open\b/.test(e.textContent.trim())).map((e) => { const x = e.getBoundingClientRect(); return e.textContent.trim().slice(0, 24) + ' ' + Math.round(x.width) + 'x' + Math.round(x.height); }) }; });
      await ctx.close();
    }
  }
  // 4. calendar: legend, "+N", "1 days", the event-day outline
  if (want('cal')) for (const theme of ['dark', 'light']) for (const vn of ['D', 'IL', 'IP', 'P', 'P360']) {
    const { ctx, page } = await boot(b, VPS[vn], theme, CAL);
    if (VPS[vn].width >= 1024) await page.getByRole('button', { name: 'Calendar', exact: true }).first().click().catch(() => {});
    else { await toPlan(page, VPS[vn]); await tile(page, 'Calendar').click().catch(() => {}); await page.waitForTimeout(600); }
    await page.waitForTimeout(900); await shot(page, `cal-${theme}-${vn}`);
    out[`cal-${theme}-${vn}`] = await page.evaluate(async (M) => { const m = eval(M); const k = document.querySelector('[data-neu-cal-key]'); const vis = (e) => e.getClientRects().length > 0;
      const dots = [...document.querySelectorAll('.cal-dots')].filter(vis).map((e) => ({ sw: e.scrollWidth, cw: e.clientWidth, clipped: e.scrollWidth > e.clientWidth + 1, text: e.textContent.trim().slice(0, 10) }));
      const plus = dots.filter((d) => /\+/.test(d.text));
      const ed = document.querySelector('[data-cal-month] [class*="event"], [data-cal-month] [data-cal-event], [data-cal-month] .is-event'); const edc = ed ? getComputedStyle(ed) : null;
      const ring = document.querySelector('[data-cal-month] .cal-mlate'); const hdr = [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 && /Today\s*[·.]/.test(e.textContent) && vis(e)).map((e) => e.textContent.trim().replace(/\s+/g, ' ')).slice(0, 2);
      return { legend: k ? { text: k.innerText.replace(/\s+/g, ' '), role: k.getAttribute('role'), name: k.getAttribute('aria-label'), tab: k.tabIndex, h: Math.round(k.getBoundingClientRect().height), top: Math.round(k.getBoundingClientRect().top), vh: innerHeight } : null, nDots: dots.length, nClipped: dots.filter((d) => d.clipped).length, plusCount: plus.length, plusClipped: plus.filter((d) => d.clipped).length, hdr, oneDays: /\b1 days\b/.test(document.body.innerText),
        eventDay: ed ? { cls: ed.className.toString().slice(0, 60), radius: edc.borderTopLeftRadius, w: Math.round(ed.getBoundingClientRect().width), h: Math.round(ed.getBoundingClientRect().height), outline: edc.outlineStyle + ' ' + edc.outlineWidth, border: edc.borderTopWidth } : null,
        lateRing: ring ? Math.round(ring.getBoundingClientRect().width * 10) / 10 : null, overflowX: document.documentElement.scrollWidth > innerWidth + 1 }; }, MEASURE);
    await ctx.close();
  }
  fs.writeFileSync(path.join(OUT, 'measure' + (only.length ? '-' + only.join('_') : '') + '.json'), JSON.stringify(out, null, 1));
  await b.close(); console.log('done', Object.keys(out).length);
}
