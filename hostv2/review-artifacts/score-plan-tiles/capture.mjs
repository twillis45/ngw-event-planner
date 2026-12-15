// SCORE: plan tiles, door plates, calendar legend, status legend (independent scorer, 12/15/2026). Scoring only, no product change.
// Drives two already-built bundles under `vite preview` (BEFORE = parent of the first 12/15 plan-list commit, AFTER = neu-preview tip)
// and writes: BEFORE|AFTER composites, BOARD|BUILT composites (boards rendered by renderBoards.mjs), and measure JSON.
// usage: OUT=<dir> BOARD_DIR=<dir with board-<id>.png> AFTER=http://127.0.0.1:5733/ngw-event-planner/hostv2/ BEFORE=http://127.0.0.1:5734/ngw-event-planner/hostv2/ node capture.mjs
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
const OUT = process.env.OUT, BOARDS = process.env.BOARD_DIR || OUT;
const URLS = { after: process.env.AFTER, before: process.env.BEFORE };
const AT = '2026-12-15T10:00:00';
const day = (n) => { const d = new Date('2026-12-15T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const base = { createdAt: '2026-10-01', startTime: '15:00', startTimeSource: 'host', vendors: [], timeline: [], budget: [{ id: 'food', category: 'Food', budgeted: 600, actual: 150 }] };
export const EVENTS = {
  Brunch: { ...base, id: 'sc-brunch', name: 'Winter Brunch', type: 'Brunch', date: day(4), venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', guests: Array.from({ length: 12 }, (_, i) => g(i, i < 7 ? 'Yes' : 'Pending')) },
  'Couples Trip': { ...base, id: 'sc-trip', name: 'Anniversary in Cancun', type: 'Couples Trip', date: day(90), endDate: day(95), venueCity: 'Cancun', venueState: '', venueCountry: 'MX', guestMode: 'count', guestEstimate: 2, guestCountSource: 'host', guests: [], budget: [] },
  Wedding: { ...base, id: 'sc-wed', name: 'Garden Wedding', type: 'Wedding', date: day(120), venue: 'The Glass House', venueAddress: '9 Park Ave, Springfield, VA 22150', guestMode: 'list', guestEstimate: 80, guestCountSource: 'host', guests: Array.from({ length: 20 }, (_, i) => g(i, i < 5 ? 'Yes' : 'Pending')) },
};
const CAL = { ...base, id: 'sc-cal', name: 'Cal plan', type: 'Cookout', honoree: 'Todd', date: '2026-12-16', venue: 'The back yard', venueAddress: '12 Oak Ln, Springfield, VA 22150', guestMode: 'count', guestCount: 30, guestEstimate: 30, guestCountSource: 'host', guests: [], budget: [],
  timeline: [['a', -5, 4], ['b', -4, 3], ['c', -3, 3], ['d', -2, 3], ['e', -1, 1], ['f', 0, 8], ['g', 16, 4]].flatMap(([k, lead, n]) => Array.from({ length: n }, (_, i) => ({ id: k + i, week: 'This month', task: 'Step ' + k + i, done: false, leadDays: lead }))).concat([{ id: 'h', week: 'This month', task: 'Done step', done: true, leadDays: -7 }]) };

const MEASURE = `(() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
  const under = (el) => { for (let n = el; n; n = n.parentElement) { const c = rgba(getComputedStyle(n).backgroundColor); if (c[3] > 0.95) return c; } return [255, 255, 255, 1]; };
  return { rgba, ratio, under };
})()`;

const boot = async (browser, ver, vp, theme, ev, query = '') => {
  const ctx = await browser.newContext({ viewport: vp, hasTouch: vp.width < 1024 });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date(AT));
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript(([e, th]) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th); }, [ev, theme]);
  await page.goto(URLS[ver] + '?elegant=1&neu=1&noanalytics=1&theme=' + theme + query);
  await page.waitForTimeout(1800);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  return { ctx, page };
};
const toPlan = async (page) => { await page.locator('[data-shell-place="plan"]').first().click().catch(async () => { await page.getByText('Your plan', { exact: true }).first().click(); }); await page.waitForTimeout(700); };
const tile = (page, key) => page.locator('.board[data-shell-view="plan"] .yp-row').filter({ has: page.locator('.neu-yp-key', { hasText: new RegExp('^' + key) }) }).first();

// every tile on the plan page: state, selection, computed look, contrast of its label against its own ground, tap box, clipping
const readTiles = (page) => page.evaluate(async (M) => {
  const m = eval(M);
  return [...document.querySelectorAll('.board[data-shell-view="plan"] .yp-row')].filter((e) => e.getClientRects().length).map((e) => {
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e), key = e.querySelector('.neu-yp-key'), kc = key ? getComputedStyle(key) : null;
    const st = e.querySelector('.yp-st'); const dot = e.querySelector('.yp-st, .neu-light, [class*="yp-dot"]');
    const ground = m.under(e), ink = kc ? m.rgba(kc.color) : null;
    const ic = e.querySelector('svg'); const icc = ic ? m.rgba(getComputedStyle(ic).stroke === 'none' ? getComputedStyle(ic).color : getComputedStyle(ic).stroke) : null;
    return { key: key ? key.textContent.trim() : '', sel: e.hasAttribute('data-yp-sel'), next: e.hasAttribute('data-yp-next'), open: e.hasAttribute('data-yp-open'), stCls: st ? st.className : '', aria: e.getAttribute('aria-label') || '',
      w: Math.round(r.width), h: Math.round(r.height), shadow: cs.boxShadow.slice(0, 160), carved: /inset/.test(cs.boxShadow.split('), ')[0] || cs.boxShadow), ink: ink ? ink.slice(0, 3).join(',') : null,
      inkContrast: ink ? m.ratio(ink, ground) : null, iconContrast: icc ? m.ratio(icc, ground) : null, dotBg: dot ? getComputedStyle(dot).backgroundColor : null,
      clipped: key ? key.scrollWidth > key.clientWidth + 1 : false, fontPx: kc ? parseFloat(kc.fontSize) : null };
  });
}, MEASURE);
const readText = (page) => page.evaluate(() => {
  const vis = (e) => e.getClientRects().length > 0;
  const heads = [...document.querySelectorAll('.board[data-shell-view="plan"] h1,.board[data-shell-view="plan"] h2,.board[data-shell-view="plan"] h3,.board[data-shell-view="plan"] h4')].filter(vis).map((h) => h.tagName + ':' + h.textContent.trim() + ':' + getComputedStyle(h).fontSize);
  const legend = [...document.querySelectorAll('[data-plan-legend]')].filter(vis).map((e) => e.textContent.trim().replace(/\s+/g, ' '));
  const pressed = [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 && /pressed in/i.test(e.textContent) && vis(e)).map((e) => e.textContent.trim().replace(/\s+/g, ' '));
  const sub = [...document.querySelectorAll('.board[data-shell-view="plan"] p, .board[data-shell-view="plan"] [class*="sub"]')].filter(vis).slice(0, 4).map((e) => e.textContent.trim().replace(/\s+/g, ' ').slice(0, 160));
  return { heads, legend, pressed, sub };
});

// composite: two labeled images side by side, saved as a PNG
const compose = async (browser, left, right, ll, rl, file) => {
  const a = fs.readFileSync(left).toString('base64'), b = fs.readFileSync(right).toString('base64');
  const p = await browser.newPage({ viewport: { width: 400, height: 400 } });
  await p.setContent(`<body style="margin:0;background:#888;font:700 22px system-ui;display:flex;gap:12px;align-items:flex-start"><div><div style="padding:6px 10px;background:#000;color:#fff">${ll}</div><img src="data:image/png;base64,${a}"></div><div><div style="padding:6px 10px;background:#000;color:#fff">${rl}</div><img src="data:image/png;base64,${b}"></div></body>`);
  await p.waitForTimeout(300); await p.screenshot({ path: file, fullPage: true }); await p.close();
};

const VPS = { D: { width: 1440, height: 900 }, IL: { width: 1180, height: 820 }, IP: { width: 820, height: 1180 }, P: { width: 390, height: 844 } };
const out = {}; const b = await chromium.launch();
const only = (process.env.ONLY || '').split(',').filter(Boolean);
const want = (k) => !only.length || only.includes(k);
const shot = async (page, name) => { const f = path.join(OUT, name + '.png'); await page.screenshot({ path: f }); return f; };

// 1. plan page and rail (dark and light, four sizes, BEFORE and AFTER)
if (want('plan')) for (const theme of ['dark', 'light']) for (const [vn, vp] of Object.entries(VPS)) {
  const files = {};
  for (const ver of ['before', 'after']) {
    const { ctx, page } = await boot(b, ver, vp, theme, EVENTS.Brunch);
    await toPlan(page); await tile(page, 'Food').click().catch(() => {}); await page.waitForTimeout(600);
    files[ver] = await shot(page, `plan-${ver}-${theme}-${vn}`);
    out[`plan-${ver}-${theme}-${vn}`] = { tiles: await readTiles(page), text: await readText(page) };
    if (vp.width >= 1180 && theme === 'dark') { // the rail on Next step
      await page.locator('[data-shell-place="next"]').first().click().catch(() => {}); await page.waitForTimeout(700);
      files['rail-' + ver] = await shot(page, `rail-${ver}-${theme}-${vn}`);
    }
    await ctx.close();
  }
  await compose(b, files.before, files.after, 'BEFORE', 'AFTER', path.join(OUT, `ba-plan-${theme}-${vn}.png`));
  if (files['rail-before']) await compose(b, files['rail-before'], files['rail-after'], 'BEFORE', 'AFTER', path.join(OUT, `ba-rail-${theme}-${vn}.png`));
}
// 1b. the same screen for three event types (AFTER only): the doors, states and any clipped key
if (want('types')) for (const [name, ev] of Object.entries(EVENTS)) for (const vn of ['D', 'P']) {
  const { ctx, page } = await boot(b, 'after', VPS[vn], 'dark', ev); await toPlan(page);
  await shot(page, `type-${name.replace(' ', '')}-dark-${vn}`);
  out[`type-${name}-${vn}`] = { tiles: (await readTiles(page)).map((t) => ({ key: t.key, w: t.w, h: t.h, clipped: t.clipped, st: t.stCls, sel: t.sel, next: t.next })), text: await readText(page) };
  await ctx.close();
}
// 2. door plates: tap Messages, Split, Make it yours, Calendar, Your checklist
if (want('plates')) for (const theme of ['dark', 'light']) for (const vn of ['D', 'IL']) for (const door of ['Messages', 'Split', 'Make it yours']) {
  const files = {};
  for (const ver of ['before', 'after']) {
    const { ctx, page } = await boot(b, ver, VPS[vn], theme, EVENTS.Brunch); await toPlan(page);
    await tile(page, door.split(' ')[0] === 'Make' ? 'Make' : door).click().catch((e) => { out['plate-err-' + door] = String(e).slice(0, 80); }); await page.waitForTimeout(700);
    files[ver] = await shot(page, `plate-${door.replace(/ /g, '')}-${ver}-${theme}-${vn}`);
    out[`plate-${door}-${ver}-${theme}-${vn}`] = await page.evaluate(() => { const vis = (e) => e.getClientRects().length > 0; const p = document.querySelector('[data-neu-desk-plate], .neu-desk-plate, [class*="deskplate"]');
      return { url: location.search + location.hash, plate: p ? p.innerText.replace(/\s+/g, ' ').slice(0, 300) : null, placeholder: /Nothing to track here yet/.test(document.body.innerText),
        open: [...document.querySelectorAll('button,a')].filter((e) => vis(e) && /^Open\b/.test(e.textContent.trim())).map((e) => { const r = e.getBoundingClientRect(); return e.textContent.trim() + ' ' + Math.round(r.width) + 'x' + Math.round(r.height); }) }; });
    await ctx.close();
  }
  await compose(b, files.before, files.after, 'BEFORE', 'AFTER', path.join(OUT, `ba-plate-${door.replace(/ /g, '')}-${theme}-${vn}.png`));
}
// 3. calendar month: legend and marks
if (want('cal')) for (const theme of ['dark', 'light']) for (const vn of ['D', 'IL', 'IP', 'P']) {
  const files = {};
  for (const ver of ['before', 'after']) {
    const { ctx, page } = await boot(b, ver, VPS[vn], theme, CAL);
    if (VPS[vn].width >= 1024) await page.getByRole('button', { name: 'Calendar', exact: true }).first().click().catch(() => {});
    else { await toPlan(page); await tile(page, 'Calendar').click().catch(() => {}); await page.waitForTimeout(600); await page.locator('[data-cal-grid]').click().catch(() => {}); }
    await page.waitForTimeout(900);
    files[ver] = await shot(page, `cal-${ver}-${theme}-${vn}`);
    out[`cal-${ver}-${theme}-${vn}`] = await page.evaluate(async (M) => { const m = eval(M); const k = document.querySelector('[data-neu-cal-key]');
      const mk = (s) => { const e = document.querySelector(s); if (!e) return null; const c = getComputedStyle(e); const col = e instanceof SVGElement ? (e.querySelector('.cal-mlate-edge') ? getComputedStyle(e.querySelector('.cal-mlate-edge')).stroke : c.color) : (parseFloat(c.borderTopWidth) > 0 ? c.borderTopColor : c.backgroundColor);
        let w = e.closest('[data-cal-month]'); const well = m.under(w || e); return { px: Math.round(e.getBoundingClientRect().width * 10) / 10, ratio: m.ratio(m.rgba(col), well) }; };
      return { legend: k ? { text: k.innerText.replace(/\s+/g, ' '), role: k.getAttribute('role'), name: k.getAttribute('aria-label'), tab: k.tabIndex, h: Math.round(k.getBoundingClientRect().height) } : null,
        oldLine: /A dot is a step due/.test(document.body.innerText), late: mk('[data-cal-month] .cal-mlate'), due: mk('[data-cal-month] .cal-mdot') }; }, MEASURE);
    await ctx.close();
  }
  await compose(b, files.before, files.after, 'BEFORE', 'AFTER', path.join(OUT, `ba-cal-${theme}-${vn}.png`));
}
// 1c. phone and tablet: the plan list itself (no tile tapped; a tap navigates on a phone), and whether the last door is reachable
if (want('phone')) for (const theme of ['dark', 'light']) { const files = {};
  for (const ver of ['before', 'after']) { const { ctx, page } = await boot(b, ver, VPS.P, theme, EVENTS.Brunch); await toPlan(page); files[ver] = await shot(page, `planlist-${ver}-${theme}-P`);
    out[`planlist-${ver}-${theme}-P`] = { text: await readText(page), tiles: (await readTiles(page)).map((t) => [t.key, t.w, t.h, t.stCls.slice(6)]) }; await ctx.close(); }
  await compose(b, files.before, files.after, 'BEFORE', 'AFTER', path.join(OUT, `ba-planlist-${theme}-P.png`));
  if (theme === 'dark') { const { ctx, page } = await boot(b, 'after', VPS.P, theme, EVENTS.Brunch); await toPlan(page); await shot(page, 'plan-after-dark-P'); await ctx.close(); }
}
if (want('reach')) for (const vn of ['IL', 'D']) { const { ctx, page } = await boot(b, 'after', VPS[vn], 'dark', EVENTS.Brunch); await toPlan(page);
  out['reach-' + vn] = await page.evaluate(() => { const last = [...document.querySelectorAll('.board[data-shell-view="plan"] .yp-row')].filter((e) => e.getClientRects().length).pop(); const r = last.getBoundingClientRect(); let sc = null; for (let n = last.parentElement; n; n = n.parentElement) if (n.scrollHeight > n.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(n).overflowY)) { sc = n.className + ' ' + n.scrollHeight + '>' + n.clientHeight; break; } return { last: last.textContent.trim(), bottom: Math.round(r.bottom), vh: innerHeight, scroller: sc }; }); await ctx.close(); }
// 4. BOARD | BUILT composites (dark only: the canvas draws dark; there is no light board)
const PAIRS = [['YP1-D', 'plan-after-dark-D'], ['YP1-IL', 'plan-after-dark-IL'], ['YP1-IP', 'plan-after-dark-IP'], ['YP1', 'plan-after-dark-P'], ['NV1-D', 'rail-after-dark-D'], ['NV1-IL', 'rail-after-dark-IL'], ['CL-D', 'cal-after-dark-D'], ['CL-IL', 'cal-after-dark-IL'], ['CalMonth', 'cal-after-dark-P']];
if (want('boards')) for (const [id, built] of PAIRS) {
  const bf = path.join(BOARDS, 'board-' + id + '.png'), uf = path.join(OUT, built + '.png');
  if (fs.existsSync(bf) && fs.existsSync(uf)) { const [, theme, sz] = built.match(/-(dark|light)-(\w+)$/); await compose(b, bf, uf, 'BOARD ' + id, 'BUILT (neu-preview)', path.join(OUT, `sidebyside-board-${id}-${theme}-${sz}.png`)); }
}
fs.writeFileSync(path.join(OUT, 'measure' + (only.length ? '-' + only.join('_') : '') + '.json'), JSON.stringify(out, null, 1));
await b.close(); console.log('done', Object.keys(out).length);
