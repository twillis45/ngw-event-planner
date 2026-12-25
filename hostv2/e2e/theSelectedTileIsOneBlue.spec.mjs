// ─── THE SELECTED TILE'S ICON AND LABEL READ AS THE BAR'S BLUE (owner 12/15/2026 19:24: "tick the accent a tad lighter. get closer to edge or
// maybe just under. we want the vertical color and copy icon color to be imperceptible. don't change the vertical color.") ─────────────────────
// WHAT IS MEASURED (painted, not asserted from tokens): for the one selected tile on the rail (Money open, 1440) and on Your plan (1440 and 390),
// for Brunch and Couples Trip, light and dark: the bar's computed color, the label's and the icon stroke's computed color, the pressed face
// actually painted behind the label (screenshot pixels, the worst of the points sampled), WCAG contrast of ink vs face and bar vs face, and the
// CIEDE2000 distance ink <-> bar (review-artifacts/accent-ink/colorMath.mjs). Numbers are printed "ACCENTINK {json}" and written to
// review-artifacts/accent-ink/<phase>-<theme>-<w>-<plan>-<kind>.json (ACCENT_PHASE=before|after, default after).
// THE CUE CHANGED, THE REFERENCE DID NOT (owner 12/19/2026 "Glow B on big controls", 12/24/2026 "Go with A for the glow"; commit 0fe03fc05): a rail tile, a rail place and a Your plan row no longer
// draw a 3px bar on the ::before; they draw the one selected ring (box-shadow var(--neu-sel-glow), selectedRingOf in a11yKit.mjs). "The bar" below is therefore the BAR TOKEN, --neu-c-bar, read as a
// computed color (still the accent, still pinned in BAR: 12/15 "don't change the vertical color", the strip's current segment and every small control still paint it), and "the bar is 3px" is
// "the cue is the one selected-ring recipe". The ink-to-bar distances and floors are unchanged.
// THE LIMIT, STATED: in light the bar is #4DA3FF, 2.0:1 on the face; no ink that is 4:1 on that face can be within dE 19 of it. The floor and the
// distance below are the shipped numbers (docs/audits/2026-12-15_ACCENT_INK.md), an OWNER-ACCEPTED sub-4.5 exception (ruling 12/15 19:24).
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { settled, dateIn, openSectionByName } from './fixtures.mjs';
import { PNG, ratio, rgbOf, SELECTED_INK_FLOOR, selectedRingOf } from './a11yKit.mjs';
import { deltaE2000 } from '../review-artifacts/accent-ink/colorMath.mjs';

test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });

const PHASE = process.env.ACCENT_PHASE || 'after';
const OUT = new URL('../review-artifacts/accent-ink/', import.meta.url).pathname;
fs.mkdirSync(OUT, { recursive: true });
// THE STATED TARGETS. Light: ink vs face >= 4.2 (accepted sub-4.5), ink <-> bar dE <= 21.5 (today 23.8, the 4.2:1 ink 20.7). Dark: the ink IS the bar color, dE <= 1.5.
const FLOOR = SELECTED_INK_FLOOR, MAX_DE = { light: 21.5, dark: 1.5 };
// the bar is the accent, pinned to its value before this change (neuTokens color.*.accent): it must not move
const BAR = { light: [77, 163, 255], dark: [77, 163, 255] };

const g = (i, r) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp: r, email: 'g' + i + '@example.com' });
const PLANS = {
  brunch: { id: 'e2e-ink-brunch', name: 'Sunday Brunch', type: 'Brunch', createdAt: '2026-10-01', date: dateIn(20), startTime: '11:00', startTimeSource: 'host',
    venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 10, guestCountSource: 'host',
    guests: Array.from({ length: 10 }, (_, i) => g(i, i < 6 ? 'Yes' : 'Pending')), vendors: [], timeline: [], budget: [{ id: 'food', category: 'Food', budgeted: 400, actual: 100 }] },
  trip: { id: 'e2e-ink-trip', name: 'Anniversary in Cancún', type: 'Couples Trip', date: dateIn(90), endDate: dateIn(95), createdAt: new Date(Date.now() - 30 * 864e5).toISOString(),
    venueCity: 'Cancún', venueState: '', venueCountry: 'MX', guestMode: 'count', guestEstimate: 2, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [] },
};
const boot = async (browser, ev, vp, theme) => {
  const ctx = await browser.newContext({ viewport: vp });
  const page = await ctx.newPage();
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
  await page.goto('./?neu=1&noanalytics=1&theme=' + theme); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  return { ctx, page };
};
const px = (png, x, y) => { const i = (Math.round(y) * png.width + Math.round(x)) * 4; return [png.data[i], png.data[i + 1], png.data[i + 2]]; };

// read the one selected tile of `sel`: computed colors, then the painted face
const measure = async (page, sel, kind, theme) => {
  await page.mouse.move(0, 0); await page.waitForTimeout(400);
  const t = await page.evaluate((s) => {
    const el = [...document.querySelectorAll(s)].find((e) => e.getClientRects().length); if (!el) return null;
    const key = el.querySelector('.neu-yp-key') || el, ic = el.querySelector('svg'), r = el.getBoundingClientRect(), kr = key.getBoundingClientRect();
    const sibs = [...el.parentElement.querySelectorAll(':scope > *')].filter((e) => e !== el && e.querySelector('.neu-yp-key') && e.getClientRects().length).slice(0, 3);
    const probe = document.createElement('i'); probe.style.color = 'var(--neu-c-bar)'; document.body.appendChild(probe); const barToken = getComputedStyle(probe).color; probe.remove();
    return { label: getComputedStyle(key).color, icon: ic ? getComputedStyle(ic).stroke : null, bar: barToken,
      sibling: sibs.length ? getComputedStyle(sibs[0].querySelector('.neu-yp-key')).color : null, accentInk: getComputedStyle(el).getPropertyValue('--neu-c-accent-ink').trim(),
      selInk: getComputedStyle(el).getPropertyValue('--neu-c-selected-ink').trim(), name: (el.getAttribute('data-yp-part') || el.getAttribute('data-side-section') || el.getAttribute('data-shell-place') || '').slice(0, 24),
      l: r.left, t: r.top, w: r.width, h: r.height, kl: kr.left, kr: kr.right, kt: kr.top, kb: kr.bottom }; }, sel);
  if (!t) return null;
  t.ring = await page.locator(sel).filter({ visible: true }).first().evaluate(selectedRingOf);   // a module function, passed to the page
  const png = PNG.sync.read(await page.screenshot());
  const ink = rgbOf(t.label), icon = t.icon ? rgbOf(t.icon) : null, bar = rgbOf(t.bar);
  // THE FACE: three clear points on the tile (10px in from the left edge, just right of the label, near the right end), as railSelectedIsClear reads its fill. A pixel inside the
  // label's own box was tried and rejected: its sub-pixel anti-aliasing fringe reads bluish and is not background.
  const pts = [[t.l + 10, t.t + t.h / 2], [Math.min(t.kr + 6, t.l + t.w - 4), t.t + t.h / 2], [t.l + t.w - 8, t.t + t.h / 2]];
  const faces = pts.map(([x, y]) => px(png, x, y));
  const per = faces.map((f) => ratio(ink, f));
  const worst = faces[per.indexOf(Math.min(...per))];
  const m = { kind, name: t.name, theme, label: t.label, icon: t.icon, bar: t.bar, ringIsRecipe: t.ring.onPseudo, faces: faces.map((f) => f.join(',')), face: worst.join(','),
    inkVsFace: +Math.min(...per).toFixed(2), barVsFace: +ratio(bar, worst).toFixed(2), iconVsFace: icon ? +ratio(icon, worst).toFixed(2) : null,
    deltaE_inkBar: +deltaE2000(ink, bar).toFixed(2), deltaE_iconBar: icon ? +deltaE2000(icon, bar).toFixed(2) : null, deltaE_inkIcon: icon ? +deltaE2000(ink, icon).toFixed(2) : null,
    sibling: t.sibling, accentInk: t.accentInk, selInk: t.selInk };
  void FLOOR; return m;
};
const gate = (m, who, theme) => {
  expect.soft(m, who + ' a selected tile exists').not.toBeNull(); if (!m) return;
  const bar = rgbOf(m.bar);
  expect.soft(bar, who + ' the bar token is unchanged (the accent)').toEqual(BAR[theme]);
  expect.soft(m.ringIsRecipe, who + ' the cue is the one selected-ring recipe (--neu-sel-glow on the ::before)').toBe(true);
  expect.soft(m.inkVsFace, who + ` label ink vs the painted face >= ${FLOOR[theme]} (is ${m.inkVsFace})`).toBeGreaterThanOrEqual(FLOOR[theme]);
  expect.soft(m.iconVsFace, who + ' icon vs the painted face').toBeGreaterThanOrEqual(FLOOR[theme]);
  expect.soft(m.deltaE_inkBar, who + ` label ink <-> bar dE2000 <= ${MAX_DE[theme]} (is ${m.deltaE_inkBar})`).toBeLessThanOrEqual(MAX_DE[theme]);
  expect.soft(m.deltaE_iconBar, who + ' icon <-> bar dE2000').toBeLessThanOrEqual(MAX_DE[theme]);
  expect.soft(m.deltaE_inkIcon, who + ' icon and label are one ink (dE2000 <= 1)').toBeLessThanOrEqual(1);
  expect.soft(m.selInk, who + ' the selected tile reads the selected-ink token (and it is set)').not.toBe('');
};

const CELLS = [];
for (const theme of ['light', 'dark']) for (const [w, h] of [[1440, 900], [390, 844]]) for (const plan of ['brunch', 'trip']) CELLS.push({ theme, w, h, plan });
for (const { theme, w, h, plan } of CELLS) {
  test(`the selected tile's ink reads as the bar's blue: ${plan} ${w} ${theme}`, async ({ browser }) => {
    const { ctx, page } = await boot(browser, PLANS[plan], { width: w, height: h }, theme);
    const who = `[${plan} ${w} ${theme}]`, got = [];
    const save = (m) => { if (!m) return; got.push(m); const f = `${OUT}${PHASE}-${theme}-${w}-${plan}-${m.kind}.json`; fs.writeFileSync(f, JSON.stringify(m, null, 1)); console.log('ACCENTINK ' + JSON.stringify({ phase: PHASE, plan, w, ...m })); };
    if (w >= 1180) {
      await openSectionByName(page, 'Money'); await page.waitForTimeout(800);
      const m = await measure(page, '.srail .srail-g:has(.srail-prog) > .srail-row.on', 'rail', theme); save(m); gate(m, who + ' rail tile', theme);
      // the owner's tile: "The Day", a rail PLACE (sun icon, label, the same bar)
      await page.locator('[data-shell-place="day"]').first().click(); await page.waitForTimeout(800);
      const m1 = await measure(page, '.srail .srail-place.on', 'place', theme); save(m1); gate(m1, who + ' place (The Day)', theme);
      await page.locator('[data-shell-place="plan"]').first().click(); await page.waitForTimeout(800);
    } else {
      await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click(); await page.waitForTimeout(900);
    }
    const m2 = await measure(page, '.board[data-shell-view="plan"] .yp-row[data-yp-sel]', 'plan', theme); save(m2); gate(m2, who + ' plan tile', theme);
    // a sibling (unselected) tile keeps the ink it had: it never reads the selected-ink token
    for (const m of got) expect.soft(m.sibling, who + ' unselected tiles keep their own ink').not.toBe(m.label);
    // the OTHER consumers of the accent ink are untouched: the token itself is still the text blue (light #1762B7, dark #4DA3FF)
    for (const m of got) expect.soft(rgbOf(m.accentInk.startsWith('#') ? hexRgb(m.accentInk) : m.accentInk), who + ' --neu-c-accent-ink unchanged').toEqual(theme === 'light' ? [23, 98, 183] : [77, 163, 255]);
    await ctx.close();
  });
}
const hexRgb = (h) => { const s = h.replace('#', ''); return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16)); };
