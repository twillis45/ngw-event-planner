// CAPTURE ONLY (underscore, SEL_GLOW_BUILT=1). The built big-control glow (owner 12/19/2026), full-size PNGs, light and dark, plus the measured box-shadow of the selected control.
import fs from 'node:fs';
import { test, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';
test.beforeEach(({}, ti) => { test.skip(!process.env.SEL_GLOW_BUILT); });
const OUT = new URL('../review-artifacts/neu-selected-glow-built/', import.meta.url).pathname;
fs.mkdirSync(OUT, { recursive: true });
const NAMES = ['Jordan Hale', 'Dana Ortiz', 'Priya Nair', 'Ana Ruiz', 'Marcus Bell', 'Noah Lund', 'Zoe Tan', 'Leo Cruz', 'Mia Fox', 'Eli Park', 'Ivy Reed', 'Omar Haddad'];
const RS = ['Yes', 'Yes', 'Yes', 'Maybe', 'Maybe', 'Pending', 'Pending', 'No', 'Pending', 'Pending', 'Yes', 'Pending'];
const EV = { id: 'e2e-selglow', name: 'Winter cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(14), startTime: '14:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX', rsvpDeadline: dateIn(7), guestMode: 'list', guestEstimate: 14, guestCountSource: 'host',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', invitesSentAt: new Date(Date.now() - 5 * 86400000).toISOString(),
  vendors: [], totalBudget: 600, budget: [], foodChoices: {},
  timeline: [{ id: 't-tables', task: 'Set up the tables', owner: 'Dana Ortiz' }, { id: 't-ice', task: 'Drinks and ice', owner: 'Marcus Bell' }],
  guests: NAMES.map((name, i) => ({ id: 'g' + i, name, rsvp: RS[i], email: 'g' + i + '@example.com', phone: '555-01' + String(i).padStart(2, '0') })) };
const boot = async (page, w, h, theme, extra = '', ev = EV) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
  await page.goto('?neu=1&noanalytics=1&theme=' + theme + extra); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await page.waitForTimeout(400);
};
const tab = async (page, name, place) => { const w = page.viewportSize().width; const t = w >= 1280 ? page.locator('[data-shell-place="' + place + '"]').first() : page.locator('[data-shell-tabs]').getByRole('button', { name, exact: true }); await t.click(); await page.waitForTimeout(900); };
const SCREENS = {
  guests: { vps: [390], setup: async (page) => { await openSectionByName(page, 'Guests'); await sheetSettled(page);
    await page.locator('[data-reply-key]').first().click(); await page.waitForTimeout(300);
    const hk = page.locator('[data-helping-key]'); if (await hk.count()) { await hk.click(); await page.waitForTimeout(300); }
    await page.locator('[data-reply-strip]').scrollIntoViewIfNeeded().catch(() => {}); } },
  plan: { vps: [390, 1440], setup: async (page) => { await tab(page, 'Your plan', 'plan'); const k = page.locator('.yp-row:visible').first(); if (page.viewportSize().width >= 1280 && await k.count()) { await k.click({ timeout: 4000 }).catch(() => {}); await page.waitForTimeout(700); } } },
  day: { vps: [390, 1440], setup: async (page) => { await tab(page, 'The Day', 'day'); } },
};
// What a selected BIG control paints: the glow on the control or its ::before, read as computed box-shadow; plus how close its text sits to the edge (the glow reaches blur+spread inward).
const MEASURE = () => {
  const out = {}; const shadow = (el, ps) => getComputedStyle(el, ps).boxShadow;
  const glowOf = (bs) => { const parts = []; let d = 0, cur = ''; for (const ch of bs) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && d === 0) { parts.push(cur.trim()); cur = ''; } else cur += ch; } if (cur.trim()) parts.push(cur.trim()); return parts.filter((l) => /^color\(srgb/.test(l) && /inset/.test(l)); };
  const reach = (g) => { const nums = (g.replace(/color\([^)]*\)/, '').match(/-?\d+(\.\d+)?px/g) || []).map(parseFloat); return Math.max(0, (nums[2] || 0) + (nums[3] || 0)) + (nums[3] === undefined ? 0 : 0); };
  const gap = (el) => { const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n, mn = Infinity; const r = el.getBoundingClientRect(); while ((n = tw.nextNode())) { if (!n.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const b of rg.getClientRects()) { if (!b.width) continue; mn = Math.min(mn, b.left - r.left, r.right - b.right, b.top - r.top, r.bottom - b.bottom); } } return mn === Infinity ? null : Math.round(mn * 10) / 10; };
  for (const [k, sel, ps] of [['railPlace', '.srail-place.on', '::before'], ['railRow', '.srail-row.on', '::before'], ['planRow', '.yp-row[data-yp-sel]', '::before'], ['seg', '[data-neu-day-preview] > .picker > button[aria-pressed="true"]', null], ['segOff', '[data-neu-day-preview] > .picker > button[aria-pressed="false"]', null], ['afterSeg', '.neu-af-seg button[aria-pressed="true"]', null], ['afterSegOff', '.neu-af-seg button[aria-pressed="false"]', null], ['smallReply', '[data-reply-key][aria-pressed="true"]', null]]) {
    const el = document.querySelector(sel); if (!el) continue; const bs = shadow(el, ps || undefined); const g = glowOf(bs);
    const bp = ps ? getComputedStyle(el, ps) : null;
    out[k] = { glow: g, glowReachPx: g[1] ? reach(g[1]) : null, textGapToEdgePx: gap(el), beforePointerEvents: bp ? bp.pointerEvents : null, beforeBg: bp ? bp.backgroundColor : null };
  }
  return out;
};
for (const [name, s] of Object.entries(SCREENS)) for (const w of s.vps) for (const theme of ['dark', 'light']) {
  test(`${name} ${w} ${theme}`, async ({ page }) => {
    await boot(page, w, w === 390 ? 844 : 900, theme, s.extra, s.ev); await s.setup(page); await page.mouse.move(0, 0); await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}${name}-${w}-${theme}.png` });
    console.log('MEASURE ' + name + ' ' + w + ' ' + theme + ' ' + JSON.stringify(await page.evaluate(MEASURE)));
  });
}
