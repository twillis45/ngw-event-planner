// #514 (Calendar: month dots with the picked day in full; finished items crossed out and folded) RECORDER + check,
// read-only on hostv2, signed out (every non-GET aborted). Made-up plans mirroring the PR's own specs:
//  BUSY  "E2E_TEST_ Backyard supper": 4 long steps today, 4 two days out, 1 late (3 days ago); Month view
//  DONE  "E2E_TEST_ Pie night": 4 steps two days out, 2 of them done; Month (picked day) and Week
// At 390x844 and 1194x834 (dark). Records:
//  M1 month cells: count, distinct heights, cells holding words (not just number / +N), day-number top spread per row
//  M2 a picked-day list ([data-cal-picked]) exists, which day it shows, and whether its items are listed in full
//  M3 done steps (DONE plan, the day two days out, Month then Week): are done names struck (text-decoration on the name),
//     is there an "N done" fold ([data-cal-done-fold], aria-expanded), are done names visible before opening it
// After #514 the expectation is: cells hold dots only, one height, numbers in line; today picked with its items in
// full; done steps struck and folded under "2 done".
// Usage: node livecheck/b514.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b514';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const dateIn = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const LONG = { today: ['Call the rental company about the forty folding chairs and the two long banquet tables for the backyard', 'Confirm the final headcount with the caterer, the vegetarian plates and when the warming trays arrive',
  'Pick up the linen tablecloths from the dry cleaner on Main Street before they close at six', 'Send the neighbors a note about parking along the street on the night of the party'],
  later: ['Borrow the extra serving platters and the big punch bowl from a neighbor across town', 'Buy the candles, the matches and the little glass holders for every table outside',
  'Iron the tablecloths and the cloth napkins so they are ready the evening before', 'Polish the silver serving spoons and the cake knife that came from the wedding'],
  late: 'Decide on the menu with everyone’s allergies and the two dishes the family always brings' };
const created = new Date(Date.now() - 40 * 864e5).toISOString();
const BUSY = { id: 'e2e-test-month-picked', name: 'E2E_TEST_ Backyard supper', type: 'Dinner Party', createdAt: created, date: dateIn(30), guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], vendors: [], budget: [],
  timeline: [...LONG.today.map((task, i) => ({ id: 't' + i, task, leadDays: -30 })), ...LONG.later.map((task, i) => ({ id: 'l' + i, task, leadDays: -28 })), { id: 'late', task: LONG.late, leadDays: -33 }] };
const DONE = { id: 'e2e-test-cal-done', name: 'E2E_TEST_ Pie night', type: 'Dinner Party', createdAt: created, date: dateIn(30), guestMode: 'count', guestEstimate: 10, guestCountSource: 'host', guests: [], vendors: [], budget: [],
  timeline: [{ id: 'a', task: 'Borrow the chairs', leadDays: -28, done: true }, { id: 'b', task: 'Buy the candles', leadDays: -28, done: true }, { id: 'c', task: 'Iron the tablecloth', leadDays: -28 }, { id: 'd', task: 'Polish the silver', leadDays: -28 }] };
const out = { errs: [], sends: 0, runs: {} };

async function boot(b, [w, h], ev, view) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York', hasTouch: w < 600 }); const p = await ctx.newPage();
  p.on('pageerror', (e) => out.errs.push(`${w} ` + String(e.message).slice(0, 160)));
  await p.route('**/*', (r) => { const q = r.request(); if (/posthog/.test(q.url())) return r.fulfill({ status: 200, body: '{}' });
    if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { if (!/sentry|challenges\.cloudflare\.com/.test(new URL(q.url()).host)) out.sends++; return r.abort(); } return r.continue(); });
  await p.addInitScript(([e, v]) => { window.open = () => null; try { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-calendar-view', v); }, [ev, view]);
  await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.waitForTimeout(2500);
  if (w >= 1024) await p.locator('[data-side-section="calendar"]').first().click({ timeout: 8000 });
  else { await p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click({ timeout: 8000 }); await p.waitForTimeout(400); await p.locator('[data-your-plan] [data-yp-section="calendar"]').first().click({ timeout: 8000 }); }
  await p.waitForTimeout(1500);
  return { ctx, p, cal: p.locator('[data-calendar]').first() };
}
const toDay = async (cal, iso) => { const sel = `.cal-cell[data-date="${iso}"]:not(.is-out)`; for (let i = 0; i < 2 && !(await cal.locator(sel).count()); i++) await cal.getByRole('button', { name: 'Next month' }).click().catch(() => {}); return cal.locator(sel).first(); };
const doneRead = (cal, names) => cal.evaluate((root, names) => {
  const find = (t) => [...root.querySelectorAll('*')].filter((e) => e.children.length === 0 && e.textContent.trim() === t)[0];
  const fold = root.querySelector('[data-cal-done-fold]');
  return { fold: fold ? { text: fold.innerText.replace(/\s+/g, ' ').trim(), expanded: fold.getAttribute('aria-expanded') } : null,
    items: names.map((t) => { const e = find(t); if (!e) return { t, present: false };
      const deco = [e, e.parentElement, e.closest('.cal-item')].filter(Boolean).map((x) => getComputedStyle(x).textDecorationLine);
      return { t, present: true, visible: !!e.offsetParent, struckName: /line-through/.test(getComputedStyle(e).textDecorationLine), struckAny: deco.some((d) => /line-through/.test(d)), itemDone: !!(e.closest('.cal-item') && e.closest('.cal-item').classList.contains('is-done')) }; }) };
}, names);

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const vp of [[390, 844], [1194, 834]]) {
    const w = vp[0]; const at = '@' + w; const r = {}; out.runs[at] = r;
    // M1 + M2, BUSY month
    { const { ctx, p, cal } = await boot(b, vp, BUSY, 'month'); try {
        r.month = await cal.evaluate((root) => { const cells = [...root.querySelectorAll('.cal-cell')].map((c) => { const q = c.getBoundingClientRect(); const n = c.querySelector('.cal-num');
            return { date: c.dataset.date, out: c.classList.contains('is-out'), h: Math.round(q.height), text: c.textContent.replace(/\s+/g, ' ').trim(), numTop: n ? Math.round(n.getBoundingClientRect().top) : null, row: Math.round(q.top) }; });
          const rows = {}; for (const c of cells) (rows[c.row] = rows[c.row] || []).push(c.numTop);
          const spread = Math.max(0, ...Object.values(rows).map((t) => Math.max(...t) - Math.min(...t)));
          const wordy = cells.filter((c) => !/^\d{1,2}(\s*\+\d+)?$/.test(c.text.replace(/\s+/g, '')) && c.text.length > 2);
          const picked = root.querySelector('[data-cal-picked]');
          return { cells: cells.length, heights: [...new Set(cells.map((c) => c.h))].sort((a, b2) => a - b2), wordyCells: wordy.length, wordyExample: wordy.slice(0, 2).map((c) => c.date + ': ' + c.text.slice(0, 70)), numTopSpreadPx: spread,
            dots: root.querySelectorAll('.cal-dot, [data-cal-dot]').length, picked: picked ? { text: picked.innerText.replace(/\s+/g, ' ').slice(0, 220) } : null,
            ellipsis: [...root.querySelectorAll('.cal-cell *')].filter((e) => getComputedStyle(e).textOverflow === 'ellipsis').length }; });
        await p.screenshot({ path: `${OUT}/M-busy-${w}.png` });
      } catch (e) { r.monthErr = String(e.message).split('\n')[0].slice(0, 140); } await ctx.close(); }
    // M3 DONE plan, Month: pick the day two days out
    { const { ctx, p, cal } = await boot(b, vp, DONE, 'month'); try {
        const cell = await toDay(cal, dateIn(2)); await cell.click({ timeout: 5000 }).catch((e) => { r.pickErr = String(e.message).split('\n')[0]; }); await p.waitForTimeout(800);
        r.doneMonth = await doneRead(cal, ['Borrow the chairs', 'Buy the candles', 'Iron the tablecloth', 'Polish the silver']);
        await p.screenshot({ path: `${OUT}/M-done-picked-${w}.png` });
        { const f = cal.locator('[data-cal-done-fold]').first(); if (await f.count()) { const bx = await f.boundingBox(); r.foldTapPx = bx ? [Math.round(bx.width), Math.round(bx.height)] : null; await f.click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(600);
          r.doneMonthOpen = await doneRead(cal, ['Borrow the chairs', 'Buy the candles', 'Iron the tablecloth', 'Polish the silver']); await p.screenshot({ path: `${OUT}/M-done-open-${w}.png` }); } }
      } catch (e) { r.doneMonthErr = String(e.message).split('\n')[0].slice(0, 140); } await ctx.close(); }
    // M3 DONE plan, Week (step forward until the day two days out is in view)
    { const { ctx, p, cal } = await boot(b, vp, DONE, 'week'); try {
        r.weekView = await cal.evaluate((root) => root.innerText.replace(/\s+/g, ' ').slice(0, 200));
        for (let i = 0; i < 2 && !(await cal.getByText('Iron the tablecloth').count()); i++) await cal.getByRole('button', { name: /Next week/ }).click().catch(() => {});
        r.doneWeek = await doneRead(cal, ['Borrow the chairs', 'Buy the candles', 'Iron the tablecloth', 'Polish the silver']);
        await p.screenshot({ path: `${OUT}/W-done-${w}.png`, fullPage: false });
        { const f = cal.locator('[data-cal-done-fold]').first(); if (await f.count()) { await f.click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(600);
          r.doneWeekOpen = await doneRead(cal, ['Borrow the chairs', 'Buy the candles', 'Iron the tablecloth', 'Polish the silver']); await p.screenshot({ path: `${OUT}/W-done-open-${w}.png` }); } }
      } catch (e) { r.doneWeekErr = String(e.message).split('\n')[0].slice(0, 140); } await ctx.close(); }
    console.log(at, JSON.stringify(r).slice(0, 2200));
  }
  await b.close(); fs.writeFileSync(`${OUT}/record.json`, JSON.stringify(out, null, 1));
  console.log('errs', out.errs.length, JSON.stringify(out.errs.slice(0, 3)), 'sends', out.sends);
})();
