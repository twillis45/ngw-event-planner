// ─── SHARED BY everyStatusDotIsADome.spec.mjs AND scripts/dotSideBySide.mjs: the seeded plan, how to reach each scene, and how to find every status dot ───
import fs from 'node:fs';
import { expect, openSectionByName } from './fixtures.mjs';
import { bootDay } from './theDayParityFixture.mjs';

export { openSectionByName };
export const VPS = [{ name: 'D', width: 1440, height: 900 }, { name: 'P', width: 390, height: 844 }];
export const AT = '2026-12-15T10:00:00';
const DAY = (id, d, extra = {}) => ({ id, week: 'This month', task: 'Step ' + id, done: false, leadDays: d, ...extra });
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
// A plan the day before its event (12/16): venue and date are settled (done tiles), steps are late (amber), guests and the rest are still open.
export const EVENT = {
  id: 'e2e-dot-dome', name: 'Dot dome plan', type: 'Cookout', honoree: 'Todd', createdAt: '2026-11-20', date: '2026-12-16', startTime: '15:00', startTimeSource: 'host',
  venue: 'The back yard', venueAddress: '12 Oak Ln, Springfield, VA 22150', guestMode: 'list', guestCount: 12, guestEstimate: 12, guestCountSource: 'host',
  guests: Array.from({ length: 12 }, (_, i) => g(i, i < 7 ? 'Yes' : 'Pending')), vendors: [], budget: [{ id: 'food', category: 'Food', budgeted: 600, actual: 150 }],
  timeline: [DAY('a1', -5), DAY('a2', -4), DAY('a3', -3), DAY('b1', -1), DAY('c1', 0), DAY('h1', -9, { done: true })],
};
export const SHOTS = new URL('../review-artifacts/dot-dome/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });

export const open = async (page, vp, theme, event = EVENT) => {
  await bootDay(page, vp, { at: AT, event, theme });
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await page.waitForTimeout(300);
};
export const toPlan = async (page, vp) => {
  if (vp.width >= 1024) await page.locator('[data-shell-place="plan"]').first().click();
  else await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click();
  await page.waitForTimeout(700);
};

// Everything that draws a status dot, read in the page. `state` is the shared vocabulary (statusLegend STATUS): done / needs / now / open.
// A pseudo-element dot is positioned absolutely by its host (top/right + size), so its box is the host's padding box plus those offsets.
export const collect = () => {
  const vis = (e) => e.getClientRects().length > 0;
  const tileState = (row) => (row.hasAttribute('data-before-day') || row.querySelector('.yp-st.is-now')) ? 'needs' : row.querySelector('.yp-st.is-done') ? 'done' : row.querySelector('.yp-st.is-open') ? 'open' : null;
  const out = [];
  const tileBg = (el) => { for (let n = el; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (!/rgba?\(.*,\s*0\)$|transparent/.test(c)) return c; } return 'rgb(255,255,255)'; };
  const push = (kind, state, el, pseudo) => {
    const cs = getComputedStyle(el, pseudo || null); const r = el.getBoundingClientRect(); let box = null;
    if (!pseudo) box = { x: r.x, y: r.y, w: r.width, h: r.height };
    else if (cs.position === 'absolute' && parseFloat(cs.width) > 0) {
      const w = parseFloat(cs.width), h = parseFloat(cs.height); const top = parseFloat(cs.top);
      const x = cs.right !== 'auto' ? r.left + el.clientLeft + el.clientWidth - parseFloat(cs.right) - w : r.left + el.clientLeft + parseFloat(cs.left);
      box = { x, y: r.top + el.clientTop + top, w, h };
    }
    // a sheet or a plate can sit over a dot that is still in the page: only a dot the eye can reach (the topmost thing at its center) is read from pixels
    const hit = !!box && (() => { const t = document.elementFromPoint(box.x + box.w / 2, box.y + box.h / 2); return !!t && (t === el || el.contains(t)); })();
    if (box && !hit) box = null;
    out.push({ kind, state, pseudo: pseudo || '', style: el.getAttribute('style') || '', bgImage: cs.backgroundImage, shadow: cs.boxShadow, tile: tileBg(el), box });
  };
  for (const row of document.querySelectorAll('.board[data-shell-view="plan"] .yp-row, .srail .srail-g:has(.srail-prog) > .srail-row')) {
    if (!vis(row)) continue; const s = tileState(row); if (s) push(row.closest('.srail') ? 'rail-tile' : 'plan-tile', s, row, '::after');
  }
  const LIGHT = { 'is-done': 'done', 'is-needs': 'needs', 'is-late': 'needs', 'is-now': 'now', 'is-open': 'open' };
  for (const el of document.querySelectorAll('.neu-light')) { if (!vis(el)) continue; const c = Object.keys(LIGHT).find((k) => el.classList.contains(k)); if (c) push('light', LIGHT[c], el); }
  const LG = { 'is-now': 'needs', 'is-open': 'open', 'is-done': 'done' };
  for (const lg of document.querySelectorAll('.srail-lg')) { const c = Object.keys(LG).find((k) => lg.classList.contains(k)); const d = lg.querySelector('.srail-lgdot'); if (c && d && vis(d)) push('legend', LG[c], d); }
  for (const m of document.querySelectorAll('.mark.s-done, .row.step[data-late] .mark')) if (vis(m)) push('plate-mark', m.classList.contains('s-done') ? 'done' : 'needs', m);
  for (const m of document.querySelectorAll('.gk.gk-v2 .step .mark.s-now')) if (vis(m)) push('plate-mark', 'now', m, '::before');
  const tok = {}; for (const k of ['done', 'needs', 'now']) { const p = document.createElement('i'); p.style.cssText = 'position:fixed;background:var(--neu-status-' + k + ')'; document.body.appendChild(p); tok[k] = getComputedStyle(p).backgroundColor; p.remove(); }
  const cs = getComputedStyle(document.querySelector('[data-neu]'));
  return { dots: out, tok, minDelta: parseFloat(cs.getPropertyValue('--neu-dot-min-delta')) };
};

