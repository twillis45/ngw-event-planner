// CAPTURE ONLY (underscore: not a gate). Dark + light, ?neu=1, full-size PNGs + the computed rim/lip/highlight values. Gated on NEU_DD.
import { test } from '@playwright/test';
import fs from 'node:fs';
import { settled, dateIn, openSectionByName } from './fixtures.mjs';

test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop' || !process.env.NEU_DD); });
const OUT = new URL('../review-artifacts/neu-dark-depth/', import.meta.url).pathname;
const g = (i, r) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp: r, email: 'g' + i + '@example.com' });
const EV = { id: 'e2e-theme-brunch', name: 'Sunday Brunch', type: 'Brunch', createdAt: '2026-10-01', date: dateIn(20), startTime: '11:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 10, guestCountSource: 'host',
  guests: Array.from({ length: 10 }, (_, i) => g(i, i < 6 ? 'Yes' : 'Pending')), vendors: [], timeline: [], budget: [{ id: 'food', category: 'Food', budgeted: 400, actual: 100 }] };
fs.mkdirSync(OUT, { recursive: true });
const SCENES = [[390, 844, 'plan-390', null], [1440, 900, 'day-1440', 'day'], [1440, 900, 'guests-1440', 'Guests'], [1440, 900, 'money-1440', 'Your money']];
for (const theme of ['dark', 'light']) for (const [w, h, name, open] of SCENES) {
  test(`neu ${theme} ${name}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
    await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
    await page.goto('./?neu=1&noanalytics=1&theme=' + theme); await settled(page);
    if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
    if (w < 1180) await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click();
    else { await page.locator('[data-shell-place="day"]').first().click(); if (open && open !== 'day') { await page.waitForTimeout(300); await openSectionByName(page, open, { timeout: 6000 }); } }
    await page.waitForTimeout(1500); await page.mouse.move(0, 0); await page.waitForTimeout(300);
    await page.screenshot({ path: OUT + `${theme}-${name}.png` });
    const vars = await page.evaluate(() => { const cs = getComputedStyle(document.documentElement); const o = {};
      for (const v of ['--neu-c-page', '--neu-c-sh-light', '--neu-c-sh-light2', '--neu-c-rim-bottom', '--neu-c-rim-lo-line', '--neu-c-rim-edge', '--neu-c-rim-carve', '--neu-d-edge-soft']) o[v] = cs.getPropertyValue(v).trim(); return o; });
    // the carved well on this screen (computed box-shadow all inset). The raised-tile finder was dropped 12/19: it never matched; the rim/lip values are read from the root variables above.
    const boxes = await page.evaluate(() => { const out = { well: null };
      for (const el of document.querySelectorAll('body *')) { const r = el.getBoundingClientRect(); if (r.width < 80 || r.height < 40 || r.width > 700 || r.top < 0 || r.bottom > innerHeight) continue;
        const sh = getComputedStyle(el).boxShadow; if (sh === 'none') continue;
        if (sh.split(/\), /).every((p) => /inset/.test(p))) { out.well = { x: r.x, y: r.y, w: r.width, h: r.height, sh: sh.slice(0, 400) }; break; } }
      return out; });
    // .content.welcome is pinned to the dark palette in BOTH themes (neu.css re-points --neu-c-sh-light at --neu-d-sh-light), so it gets the new highlight in light mode. .reveal-stage follows the theme (neu-reveal.css --neu-t-*), so it does NOT.
    vars.welcome = await page.evaluate(() => { const p = document.createElement('div'); p.className = 'content welcome'; const host = document.querySelector('[data-neu]') || document.body; host.appendChild(p);
      const cs = getComputedStyle(p); const o = { shLight: cs.getPropertyValue('--neu-c-sh-light').trim(), shLight2: cs.getPropertyValue('--neu-c-sh-light2').trim(), dShLight: getComputedStyle(document.documentElement).getPropertyValue('--neu-d-sh-light').trim() }; p.remove(); return o; });
    fs.writeFileSync(OUT + `${theme}-${name}.json`, JSON.stringify({ vars, boxes }, null, 1));
    for (const k of ['well']) if (boxes[k]) { const b = boxes[k]; await page.screenshot({ path: OUT + `${theme}-${name}-${k}.png`, clip: { x: Math.max(0, b.x - 12), y: Math.max(0, b.y - 12), width: Math.min(b.w + 24, w), height: Math.min(b.h + 24, 300) } }); }
    await ctx.close();
  });
}
