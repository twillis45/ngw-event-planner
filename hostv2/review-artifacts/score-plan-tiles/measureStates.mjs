// Contrast of the plan tiles' state cues (done disc, open dot, needs-you light, selected bar, next lip, selected ink) in both themes, AFTER build.
// Also reads the legend sentence and compares each claim to the computed look of a real tile (is a done tile pressed in?).
import { chromium } from '@playwright/test';
const URL = process.env.AFTER; const AT = '2026-12-15T10:00:00';
const day = (n) => { const d = new Date('2026-12-15T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const ev = { id: 'ms', name: 'Winter Brunch', type: 'Brunch', createdAt: '2026-10-01', date: day(2), startTime: '15:00', startTimeSource: 'host', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  guests: Array.from({ length: 12 }, (_, i) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp: i < 7 ? 'Yes' : 'Pending', email: 'g' + i + '@example.com' })), vendors: [], budget: [{ id: 'food', category: 'Food', budgeted: 600, actual: 150 }],
  timeline: [{ id: 't1', week: 'This month', task: 'Overdue step', done: false, leadDays: -4 }] };
const b = await chromium.launch(); const res = {};
for (const theme of ['dark', 'light']) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const page = await ctx.newPage(); await page.clock.setFixedTime(new Date(AT));
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: {} }));
  await page.addInitScript(([e, th]) => { localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th); }, [ev, theme]);
  await page.goto(URL + '?elegant=1&neu=1&noanalytics=1&theme=' + theme); await page.waitForTimeout(1800);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {}); await page.waitForTimeout(500);
  await page.locator('[data-shell-place="plan"]').first().click(); await page.waitForTimeout(800);
  await page.locator('.board[data-shell-view="plan"] .yp-row', { hasText: 'Hiring' }).first().click(); await page.waitForTimeout(600);
  res[theme] = await page.evaluate(() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
    const rgba = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
    const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
    const under = (el) => { for (let n = el; n; n = n.parentElement) { const c = rgba(getComputedStyle(n).backgroundColor); if (c[3] > 0.95) return c; } return [255, 255, 255, 1]; };
    const rows = [...document.querySelectorAll('.board[data-shell-view="plan"] .yp-row')].filter((e) => e.getClientRects().length);
    const first = (e) => getComputedStyle(e).boxShadow.split(/, (?=rgb|color)/)[0];
    const pressed = (e) => /inset/.test(first(e));
    const by = (cls) => rows.find((r) => r.querySelector('.yp-st.' + cls));
    const out = { tileStates: {} };
    for (const s of ['is-done', 'is-open', 'is-now']) { const r = by(s); if (!r) { out.tileStates[s] = null; continue; } const st = r.querySelector('.yp-st'); const cs = getComputedStyle(st);
      const col = rgba(cs.backgroundColor)[3] > 0.05 ? cs.backgroundColor : cs.color; const gr = under(r);
      out.tileStates[s] = { key: r.querySelector('.neu-yp-key').textContent, pressedIn: pressed(r), cue: col, cueVsTile: ratio(rgba(col), gr), cuePx: Math.round(st.getBoundingClientRect().width), sel: r.hasAttribute('data-yp-sel') }; }
    out.dots = {};
    for (const s of ['is-done', 'is-open']) { const r = by(s); if (!r) continue; const st = r.querySelector('.yp-st'); out.dots[s] = ['::before', '::after'].map((ps) => { const c = getComputedStyle(st, ps); const bg = c.backgroundColor, w = parseFloat(c.width); const bgi = c.backgroundImage; return { ps, bg, w, h: c.height, vsTile: rgba(bg)[3] > 0.05 ? ratio(rgba(bg), under(r)) : null, bgi: bgi.slice(0, 60), content: c.content }; }); out.dots[s + '-svg'] = (st.querySelector('svg') ? { w: st.querySelector('svg').getBoundingClientRect().width, fill: getComputedStyle(st.querySelector('svg').querySelector('circle') || st.querySelector('svg')).fill } : null); }
    const sel = rows.find((r) => r.hasAttribute('data-yp-sel')); const nx = rows.find((r) => r.hasAttribute('data-yp-next'));
    if (sel) { const bar = getComputedStyle(sel, '::before'); out.selected = { key: sel.querySelector('.neu-yp-key').textContent, pressedIn: pressed(sel), barBg: bar.backgroundColor, barW: bar.width, barVsTile: ratio(rgba(bar.backgroundColor), under(sel)), ink: ratio(rgba(getComputedStyle(sel.querySelector('.neu-yp-key')).color), under(sel)) }; }
    if (nx) out.next = { key: nx.querySelector('.neu-yp-key').textContent, pressedIn: pressed(nx), shadow: getComputedStyle(nx).boxShadow.slice(-170) };
    out.raisedCount = rows.filter((r) => !pressed(r)).length; out.pressedCount = rows.filter(pressed).length; out.pressedKeys = rows.filter(pressed).map((r) => r.querySelector('.neu-yp-key').textContent);
    out.legendClaim = [...document.querySelectorAll('body *')].filter((e) => !e.children.length && /pressed in/i.test(e.textContent) && e.getClientRects().length).map((e) => e.textContent.trim());
    return out;
  });
  await page.screenshot({ path: process.env.OUT + '/states-after-' + theme + '-D.png' });
  await ctx.close();
}
console.log(JSON.stringify(res, null, 1)); await b.close();
