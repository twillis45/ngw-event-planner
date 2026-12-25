// ─── THE SIDE-RAIL SCROLLER REACHES OUT FOR A HALO AT THE TOP, RIGHT AND LEFT, NOT THE FOOT (owner 12/24/2026, "Go with recommendations on all five", item 5) ───
// Glow round 2 padded .app by --neu-sz-raiseReach on every side so the right plan panel's halo is not clipped. The padding at the foot moved the clip edge
// 21px below the stage's content box, so the last line of the scroller (the keyboard hint, "↑ ↓ move · Enter opens · / find · Esc goes back") showed half-clipped
// on Plan and The Day showed ~20px more page. The foot goes back to where it was (flush with the stage's content box); the top, right and left keep the reach.
// Measured at 1440x900 and 1180x820, dark, from the DOM and tokens: the bottom of .app is the bottom of its parent's content box; no line of the scroller straddles the clip edge.
// BOX_OUT=<file>: also write the plate and content boxes of Next step, Your plan, The Day and After (the before/after comparison).
import fs from 'node:fs';
import { test, expect, settled, dateIn } from './fixtures.mjs';
const EV = { id: 'e2e-railfoot', name: 'Winter cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(14), startTime: '14:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX', rsvpDeadline: dateIn(7), guestMode: 'list', guestEstimate: 14, guestCountSource: 'host',
  vendors: [], totalBudget: 600, budget: [{ id: 'food', category: 'Food', budgeted: 400, actual: 100 }], foodChoices: {}, timeline: [],
  guests: ['Jordan Hale', 'Dana Ortiz', 'Priya Nair'].map((name, i) => ({ id: 'g' + i, name, rsvp: 'Yes', email: 'g' + i + '@example.com' })) };
const boot = async (page, w, h) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
  await page.goto('?neu=1&noanalytics=1&theme=dark'); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await page.waitForTimeout(400);
};
const measure = () => {
  const app = document.querySelector('[data-shell="side"][data-rail="1"] > .app'); if (!app) return null;
  const probe = document.createElement('div'); probe.style.cssText = 'position:absolute;left:-999px;width:var(--neu-sz-raiseReach)'; (document.querySelector('[data-neu]') || document.body).appendChild(probe); const reach = parseFloat(getComputedStyle(probe).width); probe.remove();
  const par = app.parentElement, pcs = getComputedStyle(par), pr = par.getBoundingClientRect(), ar = app.getBoundingClientRect();
  const contentBottom = pr.bottom - parseFloat(pcs.paddingBottom) - parseFloat(pcs.borderBottomWidth), contentTop = pr.top + parseFloat(pcs.paddingTop) + parseFloat(pcs.borderTopWidth);
  const box = (sel) => { const e = app.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
  const keys = document.querySelector('[data-shell-keys]'); const k = keys ? keys.getBoundingClientRect() : null;
  return { reach, footGap: ar.bottom - contentBottom, topGap: contentTop - ar.top, rightGap: ar.right - pr.right + parseFloat(pcs.paddingRight), plate: box('.neu-dp-plate'), content: box('.content'),
    appBox: [Math.round(ar.left), Math.round(ar.top), Math.round(ar.width), Math.round(ar.height)], clipBottom: ar.bottom, keys: k && { top: k.top, bottom: k.bottom, h: k.height }, scrollHeight: app.scrollHeight, clientHeight: app.clientHeight };
};
const OUTS = {};
for (const vp of [{ w: 1440, h: 900 }, { w: 1180, h: 820 }]) {
  test('the side-rail scroller reaches out at the top, right and left only, ' + vp.w, async ({ page }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    await boot(page, vp.w, vp.h);
    for (const place of ['next', 'plan', 'day', 'after']) {
      const t = page.locator('[data-shell-place="' + place + '"]').first(); if (await t.count()) { await t.click(); await page.waitForTimeout(900); }
      if (place === 'plan') { const k = page.locator('.yp-row:visible').first(); if (await k.count()) { await k.click({ timeout: 4000 }).catch(() => {}); await page.waitForTimeout(700); } }
      const m = await page.evaluate(measure); expect(m, place + ': the side-rail .app is on screen').toBeTruthy();
      OUTS[vp.w + ' ' + place] = m;
      expect.soft(m.footGap, place + ': the scroller ends where the stage\'s content box ends (no reach at the foot)').toBeCloseTo(0, 0);
      expect.soft(m.topGap, place + ': the top reaches out by the token').toBeCloseTo(m.reach, 0);
      if (m.keys) {
        const straddles = m.keys.top < m.clipBottom && m.keys.bottom > m.clipBottom;
        expect.soft(straddles, place + ': the keyboard hint is whole or hidden, never half-clipped (hint ' + m.keys.top + '..' + m.keys.bottom + ', clip edge ' + m.clipBottom + ')').toBe(false);
      }
    }
    if (process.env.BOX_OUT) fs.writeFileSync(process.env.BOX_OUT + '-' + vp.w + '.json', JSON.stringify(OUTS, null, 1));
  });
}
