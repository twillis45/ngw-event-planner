// CAPTURE ONLY (underscore: not a gate). 4x crops of the selected tile with the label and icon ink swapped among candidates, the bar left alone,
// side by side with the bar visible: today | edge (>=4.5) | 4.2 | 4.0 | the bar's own blue (what "imperceptible" would be). Light and dark; "The Day" place at 1440
// and the selected plan tile at 390. Writes review-artifacts/accent-ink/crops-<theme>-<surface>.png. Candidates come from candidates.mjs on the painted face.
import { test } from '@playwright/test';
import fs from 'node:fs';
import { settled, dateIn } from './fixtures.mjs';

test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop' || !process.env.ACCENT_CROPS); });
const OUT = new URL('../review-artifacts/accent-ink/', import.meta.url).pathname;
const CANDS = JSON.parse(process.env.ACCENT_CANDS || '{}');
const LIGHT = [['today', CANDS.today || '#1762B7'], ['edge 4.5', CANDS.edge || '#1964BA'], ['4.2', CANDS.c42 || '#1E69BF'], ['4.0', CANDS.c40 || '#216DC3'], ['bar blue', '#4DA3FF']];
const DARK = [['today', '#4DA3FF'], ['bar blue', '#4DA3FF']];
const g = (i, r) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp: r, email: 'g' + i + '@example.com' });
const EV = { id: 'e2e-ink-brunch', name: 'Sunday Brunch', type: 'Brunch', createdAt: '2026-10-01', date: dateIn(20), startTime: '11:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 10, guestCountSource: 'host',
  guests: Array.from({ length: 10 }, (_, i) => g(i, i < 6 ? 'Yes' : 'Pending')), vendors: [], timeline: [], budget: [{ id: 'food', category: 'Food', budgeted: 400, actual: 100 }] };

for (const theme of ['light', 'dark']) for (const [w, h, surface] of [[1440, 900, 'day'], [390, 844, 'plan']]) {
  test(`crops ${theme} ${surface}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 4 });
    const page = await ctx.newPage();
    await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
    await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
    await page.goto('./?neu=1&noanalytics=1&theme=' + theme); await settled(page);
    if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
    let sel;
    if (w >= 1180) { await page.locator('[data-shell-place="day"]').first().click(); sel = '.srail .srail-place.on'; }
    else { await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click(); sel = '.board[data-shell-view="plan"] .yp-row[data-yp-sel]'; }
    await page.waitForTimeout(900); await page.mouse.move(0, 0); await page.waitForTimeout(300);
    const el = page.locator(sel).first();
    const shots = [];
    for (const [label, hex] of (theme === 'light' ? LIGHT : DARK)) {
      await el.evaluate((e, c) => { e.style.setProperty('--neu-c-accent-ink', c); e.style.setProperty('--neu-c-selected-ink', c); }, hex);
      await page.waitForTimeout(150);
      const b = await el.boundingBox();
      shots.push({ label: label + ' ' + hex, buf: (await page.screenshot({ clip: { x: Math.max(0, b.x - 4), y: b.y - 4, width: b.width + 8, height: b.height + 8 } })).toString('base64') });
    }
    const c2 = await browser.newContext({ viewport: { width: 1600, height: 900 } }); const p2 = await c2.newPage();
    await p2.setContent(`<body style="margin:0;background:#888;font:600 15px Inter,sans-serif;color:#111;padding:12px;display:flex;flex-wrap:wrap;gap:12px">${shots.map((s) => `<div style="background:#fff;padding:6px"><div style="margin-bottom:4px">${s.label}</div><img style="display:block" src="data:image/png;base64,${s.buf}"></div>`).join('')}</body>`);
    await p2.waitForTimeout(300);
    fs.writeFileSync(`${OUT}crops-${theme}-${surface}.png`, await p2.screenshot({ fullPage: true }));
    await ctx.close();
  });
}
