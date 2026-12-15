// PLAN R2 (12/15/2026): BEFORE/AFTER captures of the Your plan page, from one built bundle under `vite preview`.
// usage: URL=http://127.0.0.1:5811/ STAGE=before|after node review-artifacts/plan-r2/capture.mjs   (writes plan-<stage>-<event>-<w>.png + measure-<stage>.json here)
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const URL0 = process.env.URL, STAGE = process.env.STAGE || 'after';
const AT = '2026-12-15T10:00:00';
const day = (n) => { const d = new Date('2026-12-15T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const STEPS = [{ id: 't1', task: 'Send the invitations', leadDays: 21 }, { id: 't2', task: 'Confirm the headcount', leadDays: 7 }, { id: 't3', task: 'Shop for the food', leadDays: 2 }];
const base = { createdAt: '2026-10-01', startTime: '15:00', startTimeSource: 'host', vendors: [], timeline: [], budget: [{ id: 'food', category: 'Food', budgeted: 600, actual: 150 }] };
export const EVENTS = {
  Brunch: { ...base, id: 'r2-brunch', name: 'Sunday Brunch', type: 'Brunch', date: day(20), venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 10, guestCountSource: 'host', guests: Array.from({ length: 10 }, (_, i) => g(i, i < 6 ? 'Yes' : 'Pending')), timeline: STEPS, indoorOutdoor: 'outdoor', rainPlan: 'Move into the hall' },
  'Couples Trip': { ...base, id: 'r2-trip', name: 'Anniversary in Cancun', type: 'Couples Trip', date: day(90), endDate: day(95), venueCity: 'Cancun', venueState: '', venueCountry: 'MX', guestMode: 'count', guestEstimate: 2, guestCountSource: 'host', guests: [], budget: [], timeline: STEPS },
  Wedding: { ...base, id: 'r2-wed', name: 'Garden Wedding', type: 'Wedding', date: day(120), venue: 'The Glass House', venueAddress: '9 Park Ave, Springfield, VA 22150', guestMode: 'list', guestEstimate: 80, guestCountSource: 'host', guests: Array.from({ length: 20 }, (_, i) => g(i, i < 5 ? 'Yes' : 'Pending')) },
};
export const VPS = [{ n: 1440, w: 1440, h: 900 }, { n: 820, w: 820, h: 1180 }, { n: 390, w: 390, h: 844 }, { n: 360, w: 360, h: 780 }];
const MEASURE = () => {
  const lines = (el) => { if (!el) return null; const r = document.createRange(); r.selectNodeContents(el); const tops = new Set([...r.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top / 4))); return tops.size; };
  const P = '.board[data-shell-view="plan"] ';
  const q = (s) => document.querySelector(P + s);
  const rows = [...document.querySelectorAll(P + '.yp-row')].filter((e) => e.getClientRects().length);
  const grp = [...document.querySelectorAll(P + '[data-yp-group]')].filter((e) => e.getClientRects().length).map((gp) => {
    const cs = getComputedStyle(gp); const tiles = [...gp.querySelectorAll('.yp-row')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: +r.width.toFixed(1), h: +r.height.toFixed(1), clip: [...e.querySelectorAll('.neu-yp-key')].some((k) => k.scrollWidth > k.clientWidth + 1) }; });
    const rowsY = [...new Set(tiles.map((t) => t.y))]; return { cols: cs.gridTemplateColumns, perRow: rowsY.map((y) => tiles.filter((t) => t.y === y).length), minW: Math.min(...tiles.map((t) => t.w)), minH: Math.min(...tiles.map((t) => t.h)), clipped: tiles.some((t) => t.clip) };
  });
  const prog = q('[data-yp-prog]'), legend = q('[data-yp-legend]') || q('.neu-yp-hint');
  return { sub: q('.yp-sub') ? { text: q('.yp-sub').textContent, lines: lines(q('.yp-sub')) } : null, prog: prog ? { text: prog.textContent.replace(/\s+/g, ' '), lines: lines(prog), h: Math.round(prog.getBoundingClientRect().height) } : null,
    legend: legend ? { text: legend.textContent.replace(/\s+/g, ' '), lines: lines(legend) } : null, groups: grp, tileCount: rows.length, overflowX: document.documentElement.scrollWidth > innerWidth + 1 };
};
export const boot = async (browser, vp, theme, ev) => {
  const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, hasTouch: vp.w < 1024 });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date(AT));
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript(([e, th]) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th); }, [ev, theme]);
  await page.goto(URL0 + '?elegant=1&neu=1&noanalytics=1&theme=' + theme); await page.waitForTimeout(1800);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  if (vp.w >= 1024) await page.locator('[data-shell-place="plan"]').first().click();
  else await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click();
  await page.waitForTimeout(900);
  return { ctx, page };
};
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const b = await chromium.launch(); const out = {};
  for (const [name, ev] of Object.entries(EVENTS)) for (const vp of VPS) {
    const { ctx, page } = await boot(b, vp, 'dark', ev);
    out[name + '-' + vp.n] = await page.evaluate(MEASURE);
    if (name === 'Brunch' || vp.n === 390) await page.screenshot({ path: path.join(HERE, `plan-${STAGE}-${name.replace(/ /g, '')}-${vp.n}.png`) });
    await ctx.close();
  }
  await b.close(); fs.writeFileSync(path.join(HERE, `measure-${STAGE}.json`), JSON.stringify(out, null, 1));
  for (const [k, v] of Object.entries(out)) console.log(k, 'prog', v.prog && v.prog.lines, 'sub', v.sub && v.sub.lines, 'legend', v.legend && v.legend.lines, 'groups', JSON.stringify(v.groups.map((x) => x.perRow.join('+') + '@' + x.minW + 'x' + x.minH)));
}
