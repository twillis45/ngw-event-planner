// ─── THE NEXT STEP HERO'S COPY FITS ITS PLATE (owner 12/16/2026, the Cancun hero at 1440: "does this copy fit nicely") ───────────────
// Measured before the fix: the headline of a 115-character step wrapped to five lines of display type; it was centered while the lines under it
// were left; the keys were two small keys, none lit. The board (canvas NV1-D) draws a short headline (12 characters, 46px, 800), a sub line, ONE
// lit key, all centered in one plate. This spec measures, in a real browser, at 1440x900, 1180x820, 820x1180 and 390x844, dark and light,
// on a couples trip, a cookout and a wedding (made-up plans, ?neu=1), and on the three longest steps in the playbooks:
//   1. the headline wraps to at most 3 lines (Range rects: the real line boxes, not height / line-height);
//   2. the headline, the lines under it and the figure all share the headline's alignment (the board centers the plate);
//   3. at most one lit key (a .cta that is not soft and not disabled; owner 12/20/2026), and the keys sit in one row (stacked only where the width forces it at 390).
// HERO_PHASE=before|after writes the numbers to review-artifacts/hero-copy/data/<phase>.json; HERO_SHOTS=<dir> writes the hero crops.
import fs from 'node:fs';
import { test, expect, settled, dateIn } from './fixtures.mjs';

const OUT = new URL('../review-artifacts/hero-copy/data/', import.meta.url).pathname; fs.mkdirSync(OUT, { recursive: true });
const PHASE = process.env.HERO_PHASE || '';
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const base = (o) => ({ createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), guestMode: 'list', guestEstimate: 6, guestCountSource: 'host', guests: Array.from({ length: 6 }, (_, i) => g(i, i < 3 ? 'Yes' : 'Pending')), vendors: [], budget: [], timeline: [], venue: 'The Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueCity: 'Springfield, VA', ...o });
const only = (id, task) => [{ id: `pbt-${id}-${task}`, task, leadDays: 30, week: '4 weeks out', done: false, owner: '', category: 'planning', phase: 'planning' }];
const SEEDS = {
  trip: base({ id: 'p-trip', name: 'Cancun Couples Trip', type: 'Couples Trip', date: dateIn(120), endDate: dateIn(125), venueCity: 'Cancún', venueState: '', venueCountry: 'MX', isDestination: true, foodChoices: { budget: 'Decide the budget together first' }, totalBudget: 6500 }),
  cookout: base({ id: 'p-cook', name: 'Winter Cookout', type: 'The Cookout', date: dateIn(4), totalBudget: 600 }),
  wedding: base({ id: 'p-wed', name: 'The Wedding', type: 'Wedding', date: dateIn(150), guestEstimate: 80, totalBudget: 30000 }),
  longJuneteenth: base({ id: 'p-jt', name: 'Juneteenth Cookout', type: 'Juneteenth Cookout', date: dateIn(3), totalBudget: 600, timeline: only('p-jt', 't_moment') }),
  longPassport: base({ id: 'p-pp', name: 'Passport Trip', type: 'Couples Trip', date: dateIn(40), endDate: dateIn(45), venueCity: 'Paris', venueCountry: 'FR', isDestination: true, totalBudget: 6500, timeline: only('p-pp', 't_passport_valid') }),
  longEurope: base({ id: 'p-eu', name: 'Europe Trip', type: 'Couples Trip', date: dateIn(40), endDate: dateIn(45), venueCity: 'Rome', venueCountry: 'IT', isDestination: true, totalBudget: 6500, timeline: only('p-eu', 't_europe_entry') }),
};
const VPS = [{ w: 1440, h: 900 }, { w: 1180, h: 820 }, { w: 820, h: 1180 }, { w: 390, h: 844 }];
const results = [];

const boot = async (page, ev, vp, theme) => {
  await page.setViewportSize({ width: vp.w, height: vp.h });
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript(([e, th]) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-theme', th);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [ev, theme]);
  await page.goto('./?neu=1&noanalytics=1&theme=' + theme); await settled(page); await page.waitForTimeout(1200);
  if (await page.locator('[data-neu-calm-go]').count()) await page.locator('[data-neu-calm-go]').click();
  await expect(page.locator('h2.ask').first()).toBeVisible({ timeout: 15000 }); await page.waitForTimeout(700);
};

const measure = (page) => page.evaluate(() => {
  const a = document.querySelector('h2.ask'); const zone = a.closest('.escreen') || a.closest('.hero') || a.parentElement;
  const rects = (() => { const r = document.createRange(); r.selectNodeContents(a); return [...r.getClientRects()].filter((x) => x.width > 1); })();
  const tops = []; for (const r of rects) if (!tops.some((t) => Math.abs(t - r.top) < 3)) tops.push(r.top);
  const alignOf = (el) => getComputedStyle(el).textAlign.replace('start', 'left').replace('-webkit-', '');
  const askAlign = alignOf(a);
  // h1.neu-screen-name ("Next step") is deliberately left-aligned, top-left (9c7074df7, neu-panel-top.css:57-64), so it is not part of the centered plate
  const skip = (el) => el.closest('button, a, .optlist, [role="list"], .neu-dn-line, .plan-lights, [data-plan-lights], .eyebrow-row, svg, h1.neu-screen-name');
  const leaves = []; const w = document.createTreeWalker(zone, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { const t = n.textContent.trim(); const el = n.parentElement; if (!t || el === a || a.contains(el) || skip(el) || !el.getClientRects().length) continue;
    const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); if (b.width < 2 || b.top > innerHeight * 1.5) continue;
    const fl = getComputedStyle(el); if (fl.visibility === 'hidden' || fl.display === 'none') continue;
    leaves.push({ t: t.slice(0, 48), align: alignOf(el), tag: el.tagName.toLowerCase() + '.' + String(el.className).trim().split(/\s+/)[0] }); }
  const vis = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  // the hero's key group: the selector NeuDeskNext.jsx's LIT_KEY reads (without its :not([disabled])), not every button in the zone (plan-name edit, "Other ways", "Calls to make", "Later" sit on other rows)
  const keys = [...document.querySelectorAll('.board[data-shell-view="next"] > .hero > .escreen .cta')].filter((b) => vis(b) && !b.closest('.optlist, .decopt, [role="list"]') && b.getBoundingClientRect().height > 20);
  const heroInput = [...zone.querySelectorAll('input:not([type="hidden"]), textarea, [contenteditable]:not([contenteditable="false"]), [disabled][aria-describedby], .optlist, .decopt, [role="list"]')].some(vis);   // typed input, or a choice list inside the hero (owner 12/20/2026: zero lit keys is legitimate for both)
  const kl = [...document.querySelectorAll('.board[data-shell-view="next"] > .hero > .escreen .cta')].filter(vis); const li = kl.findIndex((k) => !k.disabled && !k.classList.contains('soft'));
  const softBeforeLit = li >= 0 && kl.slice(0, li).some((k) => k.classList.contains('soft')); const onlySoft = kl.length > 0 && kl.every((k) => k.classList.contains('soft'));
  const lit = keys.filter((b) => b.classList.contains('cta') && !b.classList.contains('soft') && !b.disabled);
  const tops2 = []; for (const k of keys) { const t = Math.round(k.getBoundingClientRect().top); if (!tops2.some((x) => Math.abs(x - t) < 4)) tops2.push(t); }
  const cs = getComputedStyle(a);
  return { ask: a.textContent, lines: tops.length, fs: parseFloat(cs.fontSize), askAlign, leaves, off: leaves.filter((l) => l.align !== askAlign), heroInput, softBeforeLit, onlySoft, keys: keys.map((k) => k.textContent.trim().slice(0, 24)), lit: lit.length, keyRows: tops2.length };
});

for (const [name, ev] of Object.entries(SEEDS)) for (const theme of ['dark', 'light']) for (const vp of VPS) {
  test(`hero copy fits: ${name}, ${theme}, ${vp.w}x${vp.h}`, async ({ page }) => {
    await boot(page, ev, vp, theme);
    const m = await measure(page); results.push({ name, theme, vp: vp.w + 'x' + vp.h, ...m });
    if (process.env.HERO_SHOTS) await page.screenshot({ path: process.env.HERO_SHOTS + `/${PHASE || 'run'}-${name}-${theme}-${vp.w}.png` });
    expect.soft(m.lines, `headline "${m.ask}" wraps to ${m.lines} lines at ${m.fs}px`).toBeLessThanOrEqual(3);
    expect.soft(m.off.map((l) => `${l.t} [${l.tag}] is ${l.align}`), `the headline is ${m.askAlign}; every line under it is too`).toEqual([]);
    // owner ruling 12/20/2026: ONE lit key; zero only while the hero waits on typed input. A disabled key is not lit.
    if (!m.heroInput) expect.soft(m.keys.length, `the hero's key group is found (a selector that reads nothing must not pass)`).toBeGreaterThan(0);
    if (m.heroInput) expect.soft(m.lit, `a hero holding typed input has at most one lit key (keys: ${m.keys.join(' | ')})`).toBeLessThanOrEqual(1);
    else expect.soft(m.lit, `exactly one lit key (keys: ${m.keys.join(' | ')})`).toBe(1);
    expect.soft({ softBeforeLit: m.softBeforeLit, onlySoft: m.onlySoft }, `a soft key never precedes the lit key and is never the only key (keys: ${m.keys.join(' | ')})`).toEqual({ softBeforeLit: false, onlySoft: false });
    if (vp.w > 390) expect.soft(m.keyRows, `the keys sit in one row (${m.keys.join(' | ')})`).toBeLessThanOrEqual(1);
  });
}
test.afterAll(() => { if (PHASE) fs.writeFileSync(OUT + PHASE + '.json', JSON.stringify(results, null, 1)); });
